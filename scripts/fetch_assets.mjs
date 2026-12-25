#!/usr/bin/env node
/**
 * CLI del Intelligent Visual Asset Engine (Sección A).
 * Permite listar la caché local, registrar assets con licencia verificada
 * o descargar un recurso puntual desde una fuente gratuita autorizada (CC0 / NASA-PD / Wikimedia-CC0).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeBufferSha256,
  readAssetRegistry,
  registerAsset,
  validateAssetLicense,
} from "../src/lib/assets/registry.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const CACHE_DIR = path.join(ROOT, "public", "assets-cache");
const REGISTRY_PATH = path.join(CACHE_DIR, "registry.json");

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (!t.startsWith("--")) continue;
    const k = t.slice(2);
    const n = argv[i + 1];
    if (n === undefined || n.startsWith("--")) flags[k] = true;
    else {
      flags[k] = n;
      i += 1;
    }
  }
  return flags;
}

async function main() {
  const [cmd = "list", ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);

  if (cmd === "list") {
    const reg = readAssetRegistry(REGISTRY_PATH);
    console.log(JSON.stringify(reg, null, 2));
    return;
  }

  if (cmd === "register") {
    const entry = registerAsset(REGISTRY_PATH, {
      id: flags.id,
      kind: flags.kind || "photo",
      source: flags.source,
      license: flags.license,
      attribution_text: flags.attribution || "",
      resolution: flags.resolution || "unknown",
      categories: flags.categories ? String(flags.categories).split(",") : ["general"],
      local_path: flags.path || null,
      used_in_projects: flags.slug ? [flags.slug] : [],
    });
    console.log(JSON.stringify(entry, null, 2));
    return;
  }

  if (cmd === "download") {
    const lic = validateAssetLicense(flags.license);
    if (!lic.valid) throw new Error(lic.error);
    if (!flags.url || !flags.id || !flags.filename) {
      throw new Error("Uso: download --id <id> --url <https://...> --filename <name.jpg> --license <CC0|NASA-PD|...>");
    }
    if (!String(flags.url).startsWith("https://")) {
      throw new Error("Solo se permiten descargas por HTTPS.");
    }
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const target = path.resolve(CACHE_DIR, String(flags.filename));
    if (!target.startsWith(CACHE_DIR + path.sep)) {
      throw new Error("Nombre de archivo inválido.");
    }
    const resp = await fetch(String(flags.url));
    if (!resp.ok) throw new Error(`Descarga falló: HTTP ${resp.status}`);
    const buf = Buffer.from(await resp.arrayBuffer());
    fs.writeFileSync(target, buf);
    const entry = registerAsset(REGISTRY_PATH, {
      id: String(flags.id),
      kind: flags.kind || "photo",
      source: String(flags.url),
      license: lic.license,
      attribution_text: flags.attribution || "",
      sha256: computeBufferSha256(buf),
      resolution: flags.resolution || "unknown",
      categories: flags.categories ? String(flags.categories).split(",") : ["general"],
      local_path: `/assets-cache/${path.basename(target)}`,
      used_in_projects: flags.slug ? [flags.slug] : [],
    });
    console.log(JSON.stringify(entry, null, 2));
    return;
  }

  if (cmd === "search-nasa") {
    const query = String(flags.query || "").trim();
    if (!query) throw new Error("Uso: search-nasa --query \"black hole\" [--limit 5]");
    const limit = Math.max(1, Math.min(10, Number(flags.limit || 5)));
    const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`NASA API HTTP ${resp.status}`);
    const data = await resp.json();
    const items = (data?.collection?.items || []).slice(0, limit).map((item) => {
      const info = item.data?.[0] || {};
      const link = (item.links || []).find((l) => l.render === "image");
      return {
        id: `nasa_${info.nasa_id || Date.now()}`,
        title: info.title || query,
        license: "NASA-PD",
        attribution_text: info.center ? `NASA / ${info.center}` : "NASA (Public Domain)",
        source_url: link?.href || null,
        date_created: info.date_created || null,
      };
    });
    console.log(JSON.stringify({ source: "nasa", query, count: items.length, items }, null, 2));
    return;
  }

  if (cmd === "search-wikimedia") {
    const query = String(flags.query || "").trim();
    if (!query) throw new Error("Uso: search-wikimedia --query \"Flannan Isles lighthouse\" [--limit 5]");
    const limit = Math.max(1, Math.min(10, Number(flags.limit || 5)));
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=${limit}` +
      `&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo&iiprop=url|size|extmetadata&format=json&origin=*`;
    const resp = await fetch(url, { headers: { "User-Agent": "IAvideoPlatform/4.0 (educational)" } });
    if (!resp.ok) throw new Error(`Wikimedia API HTTP ${resp.status}`);
    const data = await resp.json();
    const pages = Object.values(data?.query?.pages || {});
    const items = pages
      .map((p) => {
        const ii = p.imageinfo?.[0];
        const em = ii?.extmetadata || {};
        const licName = em.LicenseShortName?.value || "";
        const licCheck = /cc0|public domain|cc[- ]by/i.test(licName);
        if (!ii?.url || !licCheck) return null;
        return {
          id: `wm_${p.pageid}`,
          title: p.title,
          license: /cc0/i.test(licName) ? "CC0" : /public domain/i.test(licName) ? "Public Domain" : licName,
          attribution_text: `${em.Artist?.value || "Wikimedia contributor"} (${licName})`.replace(/<[^>]+>/g, ""),
          source_url: ii.url,
          resolution: ii.width && ii.height ? `${ii.width}x${ii.height}` : "unknown",
        };
      })
      .filter(Boolean);
    console.log(JSON.stringify({ source: "wikimedia", query, count: items.length, items }, null, 2));
    return;
  }

  console.error("Uso: node scripts/fetch_assets.mjs <list|register|download|search-nasa|search-wikimedia> [opciones]");
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});

