/**
 * IAvideoPlataform v11.1 — Persistencia de escenarios `illustrated_25d_cards`
 * en `assets/library/worlds/` (Reuse-First → Forge-on-Miss).
 * Costo: $0.00 · 100% local.
 */

import {
  DEFAULT_ASSET_LIBRARY_ROOT,
  incrementAssetUsage,
  saveAssetToLibrary,
  searchAssetLibrary,
} from "../assets/assetLibrary.mjs";

const WORLD_DEFS = {
  lab_office_1974: {
    id: "world_cards25d_lab_office_1974",
    name: "Laboratorio y oficina vintage 1974 (Illustrated 2.5D)",
    tags: ["laboratorio", "oficina", "1974", "post-it", "adhesivo", "cards25d"],
    era: "retro_1970s",
    palette: { bg60: "#f2d6a2", mid30: "#2f8a82", accent10: "#f6d84b" },
    signLines: ["LABORATORIO", "1974"],
  },
  boardroom_1977: {
    id: "world_cards25d_boardroom_1977",
    name: "Sala de juntas ejecutiva 1977 (Illustrated 2.5D)",
    tags: ["comite", "sala de juntas", "rechazo", "oficina", "cards25d"],
    era: "retro_1970s",
    palette: { bg60: "#8f613b", mid30: "#3d4a66", accent10: "#d0532f" },
    signLines: ["COMITÉ", "5 AÑOS"],
  },
  church_choir_hall: {
    id: "world_cards25d_church_choir_hall",
    name: "Salón del coro con atriles de madera (Illustrated 2.5D)",
    tags: ["coro", "iglesia", "domingo", "libro", "cards25d"],
    era: "retro_1970s",
    palette: { bg60: "#f2d6a2", mid30: "#8b4e29", accent10: "#f2b234" },
    signLines: ["DOMINGO", "CORO"],
  },
  lighthouse_lantern_room: {
    id: "world_cards25d_lighthouse_lantern_room",
    name: "Sala de linterna del faro costero (Illustrated 2.5D)",
    tags: ["faro", "fresnel", "linterna", "mar", "costa", "cards25d"],
    era: "maritime_1822",
    palette: { bg60: "#1b365d", mid30: "#2e5c84", accent10: "#f6c945" },
    signLines: ["FARO 1822", "LINTERNA"],
  },
  optical_workshop_1822: {
    id: "world_cards25d_optical_workshop_1822",
    name: "Taller de óptica y prismas 1822 (Illustrated 2.5D)",
    tags: ["fresnel", "optica", "lente", "anillos", "taller", "cards25d"],
    era: "maritime_1822",
    palette: { bg60: "#d8b482", mid30: "#5b4636", accent10: "#67c6d8" },
    signLines: ["TALLER 1822", "ÓPTICA"],
  },
  harbor_chartroom: {
    id: "world_cards25d_harbor_chartroom",
    name: "Sala de cartas náuticas del puerto (Illustrated 2.5D)",
    tags: ["puerto", "barco", "niebla", "tormenta", "navegacion", "cards25d"],
    era: "maritime_1822",
    palette: { bg60: "#233c4e", mid30: "#6c4730", accent10: "#e6a53a" },
    signLines: ["RUTA 40 KM", "NAVEGACIÓN"],
  },
};

export function selectCard25DWorldsForTopic(topic = "", scriptText = "") {
  const txt = `${topic} ${scriptText}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (/faro|fresnel|lente|niebla|tormenta|barco|mar\b|costa|puerto|navegacion|oceano/.test(txt)) {
    return ["lighthouse_lantern_room", "optical_workshop_1822", "harbor_chartroom"];
  }
  return ["lab_office_1974", "boardroom_1977", "church_choir_hall"];
}

export function forgeOrReuseCard25DWorld({
  worldKind = "lab_office_1974",
  projectSlug = "",
  topic = "",
  libraryRoot = DEFAULT_ASSET_LIBRARY_ROOT,
} = {}) {
  const def = WORLD_DEFS[worldKind] || WORLD_DEFS.lab_office_1974;
  const hits = searchAssetLibrary(
    { type: "world", tags: [worldKind, "cards25d"], era: def.era, style: "illustrated_25d_cards" },
    libraryRoot
  );
  const exact = hits.find((h) => h.entry.id === def.id);
  if (exact) {
    const updated = incrementAssetUsage(exact.entry.id, projectSlug, libraryRoot);
    return { action: "reused", reused: true, entry: updated };
  }
  const saved = saveAssetToLibrary(
    {
      id: def.id,
      type: "world",
      name: def.name,
      tags: def.tags,
      era: def.era,
      style: "illustrated_25d_cards",
      palette: def.palette,
      createdFromTopic: topic,
      usageCount: 1,
      colliders: [{ id: "bench", minX: -1.8, maxX: 1.8, minY: 0, maxY: 0.9, minZ: -1.2, maxZ: 0.0 }],
    },
    {
      id: def.id,
      type: "world",
      stylePack: "illustrated_25d_cards",
      worldKind,
      inkColor: "#241726",
      outlineWidth: 0.012,
      signLines: def.signLines,
      palette: def.palette,
      colliders: [{ id: "bench", minX: -1.8, maxX: 1.8, minY: 0, maxY: 0.9, minZ: -1.2, maxZ: 0.0 }],
    },
    libraryRoot
  );
  return { action: "created", reused: false, entry: saved };
}
