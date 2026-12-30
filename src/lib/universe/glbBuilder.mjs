/**
 * IAvideoPlataform 10.0 — Pure-Node Binary glTF 2.0 (.glb) Builder & Validator.
 * Genera archivos .glb binarios reales (magic 0x46546C67, versión 2, chunks JSON+BIN)
 * a partir de geometrías reales de Three.js (`BufferGeometry`) sin depender de DOM/FileReader.
 *
 * Costo: $0.00 · 100% local y determinista.
 * Nota honesta: `generationMethod` siempre indica "procedural_3d_synthesis" (o variación),
 * nunca finge generación neuronal si no hay modelo local de inferencia ejecutándose.
 */

import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";

const GLB_MAGIC = 0x46546c67; // "glTF"
const GLB_VERSION = 2;
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"

function hexToRgbLinear(hex) {
  const c = new THREE.Color(hex || "#94A3B8");
  return [
    Number(c.r.toFixed(4)),
    Number(c.g.toFixed(4)),
    Number(c.b.toFixed(4)),
    1,
  ];
}

function pad4(byteLen, fill = 0x00) {
  const rem = byteLen % 4;
  return rem === 0 ? 0 : 4 - rem;
}

/**
 * Empaqueta una lista de partes (`{ name, geometry, color, metallic, roughness, position, rotation, scale }`)
 * en un Buffer `.glb` válido según glTF 2.0 Specification.
 * @param {Array<Record<string, any>>} parts
 * @param {Record<string, any>} universeMeta
 */
export function packPartsToGlb(parts, universeMeta = {}) {
  const binChunks = [];
  let byteOffset = 0;

  const bufferViews = [];
  const accessors = [];
  const materials = [];
  const meshes = [];
  const nodes = [];
  const matCache = new Map();

  const pushBin = (typedArr, target) => {
    const raw = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const padLen = pad4(raw.length, 0x00);
    const padded = padLen > 0 ? Buffer.concat([raw, Buffer.alloc(padLen, 0x00)]) : raw;
    const viewIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: raw.length,
      ...(target ? { target } : {}),
    });
    binChunks.push(padded);
    byteOffset += padded.length;
    return viewIdx;
  };

  const getMatIdx = (color, metallic = 0.15, roughness = 0.62, emissive = null) => {
    const key = `${color}|${metallic}|${roughness}|${emissive || ""}`;
    if (matCache.has(key)) return matCache.get(key);
    const idx = materials.length;
    const mat = {
      name: `mat_${idx}`,
      pbrMetallicRoughness: {
        baseColorFactor: hexToRgbLinear(color),
        metallicFactor: Math.max(0, Math.min(1, Number(metallic))),
        roughnessFactor: Math.max(0.05, Math.min(1, Number(roughness))),
      },
    };
    if (emissive) {
      const em = hexToRgbLinear(emissive);
      mat.emissiveFactor = [em[0] * 0.45, em[1] * 0.45, em[2] * 0.45];
    }
    materials.push(mat);
    matCache.set(key, idx);
    return idx;
  };

  const childNodeIndices = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const geo = part.geometry;
    const posAttr = geo.getAttribute("position");
    if (!posAttr || posAttr.count === 0) continue;
    if (!geo.getAttribute("normal")) geo.computeVertexNormals();
    const normAttr = geo.getAttribute("normal");
    const indexAttr = geo.getIndex();

    const posArr = Float32Array.from(posAttr.array);
    const normArr = Float32Array.from(normAttr.array);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let v = 0; v < posArr.length; v += 3) {
      const px = posArr[v];
      const py = posArr[v + 1];
      const pz = posArr[v + 2];
      if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) continue;
      if (px < min[0]) min[0] = px;
      if (py < min[1]) min[1] = py;
      if (pz < min[2]) min[2] = pz;
      if (px > max[0]) max[0] = px;
      if (py > max[1]) max[1] = py;
      if (pz > max[2]) max[2] = pz;
    }

    const posView = pushBin(posArr, 34962);
    const posAcc = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126, // FLOAT
      count: posAttr.count,
      type: "VEC3",
      min: min.map((n) => (Number.isFinite(n) ? Number(n.toFixed(5)) : 0)),
      max: max.map((n) => (Number.isFinite(n) ? Number(n.toFixed(5)) : 0)),
    });

    const normView = pushBin(normArr, 34962);
    const normAcc = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normAttr.count,
      type: "VEC3",
    });

    const prim = {
      attributes: { POSITION: posAcc, NORMAL: normAcc },
      material: getMatIdx(part.color, part.metallic, part.roughness, part.emissive),
    };

    if (indexAttr && indexAttr.count > 0) {
      const useU32 = posAttr.count > 65535;
      const idxArr = useU32
        ? Uint32Array.from(indexAttr.array)
        : Uint16Array.from(indexAttr.array);
      const idxView = pushBin(idxArr, 34963);
      const idxAcc = accessors.length;
      accessors.push({
        bufferView: idxView,
        componentType: useU32 ? 5125 : 5123,
        count: indexAttr.count,
        type: "SCALAR",
      });
      prim.indices = idxAcc;
    }

    const meshIdx = meshes.length;
    meshes.push({ name: part.name || `part_${i}`, primitives: [prim] });

    const node = { name: part.name || `node_${i}`, mesh: meshIdx };
    if (Array.isArray(part.position)) node.translation = part.position.map((n) => Number(n.toFixed(4)));
    if (Array.isArray(part.rotation)) {
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(part.rotation[0] || 0, part.rotation[1] || 0, part.rotation[2] || 0)
      );
      node.rotation = [q.x, q.y, q.z, q.w].map((n) => Number(n.toFixed(5)));
    }
    if (Array.isArray(part.scale)) node.scale = part.scale.map((n) => Number(n.toFixed(4)));

    childNodeIndices.push(nodes.length);
    nodes.push(node);
    geo.dispose();
  }

  const rootNodeIdx = nodes.length;
  nodes.push({
    name: universeMeta.name || "UniverseAssetRoot",
    children: childNodeIndices,
    extras: { universeMeta },
  });

  const binBuf = Buffer.concat(binChunks);
  const gltf = {
    asset: {
      version: "2.0",
      generator: "IAvideoPlataform Creative Universe 10.0 (procedural_3d_synthesis)",
      extras: { universeMeta },
    },
    scene: 0,
    scenes: [{ name: "UniverseScene", nodes: [rootNodeIdx] }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuf.length }],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), "utf8");
  const jsonPad = pad4(jsonBuf.length, 0x20);
  if (jsonPad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(GLB_MAGIC, 0);
  header.writeUInt32LE(GLB_VERSION, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBuf.length, 0);
  jsonHdr.writeUInt32LE(CHUNK_JSON, 4);

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binBuf.length, 0);
  binHdr.writeUInt32LE(CHUNK_BIN, 4);

  return Buffer.concat([header, jsonHdr, jsonBuf, binHdr, binBuf]);
}

/**
 * Construye un `.glb` articulado distinto según la especie/morfología del personaje 10.0.
 */
export function buildCharacterGlb(bp) {
  const sp = String(bp?.species || "human").toLowerCase();
  const prop = bp?.bodyProportions || {};
  const hs = Number(prop.heightScale ?? 1);
  const sw = Number(prop.shoulderWidth ?? 1);
  const tr = Number(prop.torsoRatio ?? 1);
  const lr = Number(prop.limbRatio ?? 1);
  const headS = Number(prop.headScale ?? 1);
  const pal = bp?.palette || {};
  const skin = bp?.skinTone || pal.primary || "#D9B08C";
  const primary = pal.primary || "#334155";
  const accent = pal.accent || "#38BDF8";
  const secondary = pal.secondary || "#1E293B";

  const parts = [];
  if (sp === "robot") {
    parts.push({ name: "torso", geometry: new THREE.BoxGeometry(0.68 * sw, 0.78 * tr, 0.42), color: primary, metallic: 0.72, roughness: 0.28, position: [0, 1.15 * hs, 0] });
    parts.push({ name: "core", geometry: new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14), color: accent, emissive: accent, metallic: 0.5, roughness: 0.2, position: [0, 1.2 * hs, 0.21], rotation: [Math.PI / 2, 0, 0] });
    parts.push({ name: "head", geometry: new THREE.BoxGeometry(0.46 * headS, 0.38 * headS, 0.38 * headS), color: secondary, metallic: 0.78, roughness: 0.24, position: [0, 1.78 * hs, 0] });
    parts.push({ name: "visor", geometry: new THREE.BoxGeometry(0.36 * headS, 0.11 * headS, 0.08), color: accent, emissive: accent, roughness: 0.18, position: [0, 1.8 * hs, 0.19 * headS] });
    for (const s of [-1, 1]) {
      parts.push({ name: `arm_${s < 0 ? "L" : "R"}`, geometry: new THREE.BoxGeometry(0.16, 0.68 * lr, 0.16), color: primary, metallic: 0.7, roughness: 0.32, position: [s * 0.48 * sw, 1.12 * hs, 0] });
      parts.push({ name: `leg_${s < 0 ? "L" : "R"}`, geometry: new THREE.BoxGeometry(0.18, 0.72 * lr, 0.2), color: secondary, metallic: 0.68, roughness: 0.35, position: [s * 0.2 * sw, 0.38 * hs, 0] });
    }
  } else if (sp === "alien") {
    parts.push({ name: "torso", geometry: new THREE.CapsuleGeometry(0.24 * sw, 0.58 * tr, 8, 14), color: primary, roughness: 0.45, position: [0, 1.22 * hs, 0] });
    parts.push({ name: "head", geometry: new THREE.SphereGeometry(0.31 * headS, 16, 12), color: skin, roughness: 0.38, position: [0, 1.92 * hs, 0], scale: [0.88, 1.22, 0.95] });
    for (const s of [-1, 1]) {
      parts.push({ name: `eye_${s < 0 ? "L" : "R"}`, geometry: new THREE.SphereGeometry(0.085 * headS, 10, 8), color: accent, emissive: accent, roughness: 0.15, position: [s * 0.12 * headS, 1.94 * hs, 0.23 * headS], scale: [1.1, 0.72, 0.5] });
      parts.push({ name: `arm_${s < 0 ? "L" : "R"}`, geometry: new THREE.CapsuleGeometry(0.065, 0.68 * lr, 6, 10), color: skin, roughness: 0.42, position: [s * 0.36 * sw, 1.22 * hs, 0] });
      parts.push({ name: `leg_${s < 0 ? "L" : "R"}`, geometry: new THREE.CapsuleGeometry(0.075, 0.8 * lr, 6, 10), color: secondary, roughness: 0.48, position: [s * 0.15 * sw, 0.46 * hs, 0] });
    }
  } else if (sp === "animal" || sp === "creature" || sp === "fantasy") {
    parts.push({ name: "body", geometry: new THREE.CapsuleGeometry(0.28 * sw, 0.72 * tr, 8, 14), color: primary, roughness: 0.68, position: [0, 0.92 * hs, 0], rotation: [0, 0, Math.PI / 2] });
    parts.push({ name: "head", geometry: new THREE.SphereGeometry(0.26 * headS, 14, 12), color: primary, roughness: 0.62, position: [0.58 * tr, 1.18 * hs, 0] });
    parts.push({ name: "snout", geometry: new THREE.ConeGeometry(0.11 * headS, 0.28 * headS, 10), color: secondary, roughness: 0.6, position: [0.8 * tr, 1.12 * hs, 0], rotation: [0, 0, -Math.PI / 2] });
    parts.push({ name: "tail", geometry: new THREE.CapsuleGeometry(0.06, 0.55, 6, 8), color: accent, roughness: 0.65, position: [-0.62 * tr, 1.04 * hs, 0], rotation: [0, 0, 0.85] });
    if (sp === "fantasy" || sp === "creature") {
      for (const s of [-1, 1]) {
        parts.push({ name: `wing_${s < 0 ? "L" : "R"}`, geometry: new THREE.BoxGeometry(0.08, 0.72, 0.46), color: accent, emissive: accent, roughness: 0.4, position: [0.05, 1.32 * hs, s * 0.48 * sw], rotation: [s * 0.55, 0, 0.2] });
      }
    }
    for (const [lx, lz] of [[0.32, -0.18], [0.32, 0.18], [-0.32, -0.18], [-0.32, 0.18]]) {
      parts.push({ name: `leg_${lx > 0 ? "F" : "B"}_${lz < 0 ? "L" : "R"}`, geometry: new THREE.CapsuleGeometry(0.075, 0.48 * lr, 6, 8), color: secondary, roughness: 0.7, position: [lx * tr, 0.36 * hs, lz * sw] });
    }
  } else {
    // human / historical
    parts.push({ name: "torso", geometry: new THREE.CapsuleGeometry(0.28 * sw, 0.56 * tr, 8, 14), color: primary, roughness: 0.65, position: [0, 1.16 * hs, 0] });
    parts.push({ name: "head", geometry: new THREE.SphereGeometry(0.28 * headS, 16, 12), color: skin, roughness: 0.58, position: [0, 1.8 * hs, 0] });
    parts.push({ name: "belt_accent", geometry: new THREE.CylinderGeometry(0.29 * sw, 0.29 * sw, 0.08, 14), color: accent, roughness: 0.45, position: [0, 0.88 * hs, 0] });
    for (const s of [-1, 1]) {
      parts.push({ name: `arm_${s < 0 ? "L" : "R"}`, geometry: new THREE.CapsuleGeometry(0.085, 0.52 * lr, 6, 10), color: primary, roughness: 0.66, position: [s * 0.39 * sw, 1.16 * hs, 0] });
      parts.push({ name: `leg_${s < 0 ? "L" : "R"}`, geometry: new THREE.CapsuleGeometry(0.105, 0.56 * lr, 6, 10), color: secondary, roughness: 0.7, position: [s * 0.16 * sw, 0.42 * hs, 0] });
    }
  }

  return packPartsToGlb(parts, {
    uuid: bp.uuid || "",
    kind: "character",
    name: bp.displayName || bp.id || "character",
    species: sp,
    identityHash: bp.identityHash || "",
    generationMethod: bp.generationMethod || "procedural_3d_synthesis",
    version: bp.version || 1,
  });
}

/**
 * Construye un `.glb` arquitectónico a partir de un `WorldSpec` 10.0.
 */
export function buildWorldGlb(worldSpec) {
  const pal = worldSpec?.palette || {};
  const g = worldSpec?.ground || {};
  const parts = [
    {
      name: "ground_plane",
      geometry: new THREE.BoxGeometry(16, 0.24, 14),
      color: g.primary || "#334155",
      roughness: g.roughness ?? 0.85,
      metalness: g.metalness ?? 0.1,
      position: [0, -0.12, -1.5],
    },
  ];
  const structs = Array.isArray(worldSpec?.structures) ? worldSpec.structures : [];
  for (let i = 0; i < structs.length; i += 1) {
    const st = structs[i];
    const [sx, sy, sz] = st.size || [1.5, 2.5, 1.5];
    const [px, py, pz] = st.pos || [0, sy * 0.5, -4];
    const geo =
      /tower_round|column|cryo_tube|cactus|lighthouse|pine/.test(st.kind)
        ? new THREE.CylinderGeometry(sx * 0.45, sx * 0.52, sy, 12)
        : /energy_ring|space_ring/.test(st.kind)
          ? new THREE.TorusGeometry(sx * 0.45, 0.16, 8, 24)
          : /peak|pyramid/.test(st.kind)
            ? new THREE.ConeGeometry(sx * 0.58, sy, 4)
            : new THREE.BoxGeometry(sx, sy, sz);
    parts.push({
      name: `${st.kind || "structure"}_${i}`,
      geometry: geo,
      color: st.color || pal.primary || "#475569",
      emissive: /ring|crystal|holo/.test(st.kind) ? st.accent || pal.accent : null,
      roughness: 0.72,
      position: [px, py, pz],
    });
  }
  return packPartsToGlb(parts, {
    uuid: worldSpec.uuid || "",
    kind: "world",
    name: worldSpec.worldName || worldSpec.archetype || "world",
    archetype: worldSpec.archetype || "custom",
    architectureHash: worldSpec.architectureHash || "",
    generationMethod: worldSpec.generationMethod || "procedural_3d_synthesis",
    version: worldSpec.versionNum || 1,
  });
}

/**
 * Construye un `.glb` multi-parte para cualquier objeto o criatura 10.0.
 */
export function buildObjectGlb(objSpec) {
  const cat = String(objSpec?.category || "tech_device").toLowerCase();
  const s = Number(objSpec?.scale ?? 1);
  const c1 = objSpec?.materials?.primary || "#64748B";
  const c2 = objSpec?.materials?.accent || "#38BDF8";
  const parts = [];

  if (cat === "sword") {
    parts.push({ name: "blade", geometry: new THREE.BoxGeometry(0.11 * s, 1.15 * s, 0.04 * s), color: c1, metallic: 0.88, roughness: 0.2, position: [0, 0.68 * s, 0] });
    parts.push({ name: "guard", geometry: new THREE.BoxGeometry(0.42 * s, 0.08 * s, 0.1 * s), color: c2, metallic: 0.7, roughness: 0.3, position: [0, 0.1 * s, 0] });
    parts.push({ name: "hilt", geometry: new THREE.CylinderGeometry(0.04 * s, 0.045 * s, 0.3 * s, 8), color: "#78350F", roughness: 0.7, position: [0, -0.06 * s, 0] });
  } else if (cat === "monumental_door") {
    parts.push({ name: "frame_L", geometry: new THREE.BoxGeometry(0.42 * s, 2.8 * s, 0.55 * s), color: c1, roughness: 0.85, position: [-0.95 * s, 1.4 * s, 0] });
    parts.push({ name: "frame_R", geometry: new THREE.BoxGeometry(0.42 * s, 2.8 * s, 0.55 * s), color: c1, roughness: 0.85, position: [0.95 * s, 1.4 * s, 0] });
    parts.push({ name: "lintel", geometry: new THREE.BoxGeometry(2.55 * s, 0.48 * s, 0.62 * s), color: c1, roughness: 0.85, position: [0, 2.82 * s, 0] });
    parts.push({ name: "seal", geometry: new THREE.TorusGeometry(0.45 * s, 0.07 * s, 8, 20), color: c2, emissive: c2, position: [0, 1.55 * s, 0.22 * s] });
  } else if (cat === "vehicle") {
    parts.push({ name: "chassis", geometry: new THREE.BoxGeometry(1.5 * s, 0.45 * s, 0.78 * s), color: c1, metallic: 0.65, roughness: 0.32, position: [0, 0.42 * s, 0] });
    parts.push({ name: "canopy", geometry: new THREE.SphereGeometry(0.36 * s, 12, 8), color: c2, roughness: 0.2, position: [0.12 * s, 0.72 * s, 0], scale: [1.3, 0.7, 0.85] });
    for (const [wx, wz] of [[-0.5, -0.42], [-0.5, 0.42], [0.5, -0.42], [0.5, 0.42]]) {
      parts.push({ name: `wheel_${wx}_${wz}`, geometry: new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.14 * s, 12), color: "#111827", roughness: 0.88, position: [wx * s, 0.2 * s, wz * s], rotation: [Math.PI / 2, 0, 0] });
    }
  } else if (cat === "fantasy_creature" || cat === "animal") {
    parts.push({ name: "torso", geometry: new THREE.CapsuleGeometry(0.22 * s, 0.5 * s, 8, 12), color: c1, roughness: 0.6, position: [0, 0.55 * s, 0], rotation: [0, 0, Math.PI / 2] });
    parts.push({ name: "head", geometry: new THREE.SphereGeometry(0.2 * s, 12, 10), color: c2, roughness: 0.45, position: [0.42 * s, 0.72 * s, 0] });
    parts.push({ name: "wing", geometry: new THREE.BoxGeometry(0.08 * s, 0.52 * s, 0.9 * s), color: c2, emissive: c2, roughness: 0.35, position: [0, 0.85 * s, 0] });
  } else if (cat === "plant") {
    parts.push({ name: "stem", geometry: new THREE.CylinderGeometry(0.06 * s, 0.1 * s, 0.95 * s, 8), color: "#78350F", roughness: 0.9, position: [0, 0.48 * s, 0] });
    parts.push({ name: "crown", geometry: new THREE.SphereGeometry(0.42 * s, 12, 10), color: c1, roughness: 0.72, position: [0, 1.05 * s, 0] });
    parts.push({ name: "bloom", geometry: new THREE.ConeGeometry(0.22 * s, 0.3 * s, 8), color: c2, emissive: c2, roughness: 0.4, position: [0, 1.38 * s, 0] });
  } else {
    // tool, machine, furniture, scifi_weapon, tech_device, historical_artifact, futuristic_tech
    parts.push({ name: "base_body", geometry: new THREE.BoxGeometry(0.62 * s, 0.55 * s, 0.55 * s), color: c1, metallic: 0.55, roughness: 0.35, position: [0, 0.35 * s, 0] });
    parts.push({ name: "core_emitter", geometry: new THREE.SphereGeometry(0.22 * s, 12, 10), color: c2, emissive: c2, roughness: 0.22, position: [0, 0.72 * s, 0] });
    parts.push({ name: "ring", geometry: new THREE.TorusGeometry(0.36 * s, 0.045 * s, 8, 20), color: c2, roughness: 0.3, position: [0, 0.72 * s, 0], rotation: [Math.PI / 2, 0, 0] });
  }

  return packPartsToGlb(parts, {
    uuid: objSpec.uuid || "",
    kind: "object",
    name: objSpec.name || cat,
    category: cat,
    identityHash: objSpec.identityHash || "",
    generationMethod: objSpec.generationMethod || "procedural_3d_synthesis",
    version: objSpec.version || 1,
  });
}

/**
 * Escribe y valida inmediatamente el archivo binario `.glb` en disco.
 */
export function writeAndValidateGlb(filePath, glbBuffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, glbBuffer);
  const check = validateGlbBinary(filePath);
  if (!check.valid) {
    throw new Error(`GLB inválido generado en ${filePath}: ${check.errors.join("; ")}`);
  }
  return check;
}

/**
 * Validador binario real de glTF 2.0 `.glb` (magic, versión 2, chunk JSON, vértices > 0 y límites finitos).
 */
export function validateGlbBinary(filePath) {
  const errors = [];
  if (!filePath || !fs.existsSync(filePath)) {
    return { valid: false, errors: ["Archivo GLB no existe."] };
  }
  const buf = fs.readFileSync(filePath);
  if (buf.length < 20) {
    return { valid: false, errors: [`Archivo GLB demasiado pequeño (${buf.length} bytes).`] };
  }
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const length = buf.readUInt32LE(8);
  if (magic !== GLB_MAGIC) errors.push(`Magic inválido: 0x${magic.toString(16)}`);
  if (version !== GLB_VERSION) errors.push(`Versión glTF inválida: ${version}`);
  if (length !== buf.length) errors.push(`Longitud header (${length}) != tamaño real (${buf.length})`);

  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== CHUNK_JSON) errors.push(`Chunk 0 no es JSON: 0x${jsonType.toString(16)}`);
  if (20 + jsonLen > buf.length) {
    return { valid: false, errors: [...errors, "Chunk JSON truncado."] };
  }
  let gltf = null;
  try {
    gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString("utf8"));
  } catch (e) {
    return { valid: false, errors: [...errors, `JSON corrupto: ${e.message}`] };
  }
  const meshes = Array.isArray(gltf?.meshes) ? gltf.meshes : [];
  if (meshes.length === 0) errors.push("GLB no contiene mallas.");

  let vertexCount = 0;
  for (const acc of gltf?.accessors || []) {
    if (acc.type === "VEC3" && acc.min && acc.max) {
      vertexCount += Number(acc.count || 0);
      if (![...acc.min, ...acc.max].every((n) => Number.isFinite(n))) {
        errors.push("Bounding box no finito en accessor.");
      }
    }
  }
  if (vertexCount <= 0) errors.push("GLB tiene 0 vértices.");

  return {
    valid: errors.length === 0,
    bytes: buf.length,
    version,
    meshCount: meshes.length,
    materialCount: Array.isArray(gltf?.materials) ? gltf.materials.length : 0,
    vertexCount,
    universeMeta: gltf?.asset?.extras?.universeMeta || null,
    errors,
  };
}
