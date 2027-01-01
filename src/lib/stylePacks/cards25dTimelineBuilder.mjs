/**
 * IAvideoPlataform v11.1 — Voice-First Timeline Builder para `illustrated_25d_cards`.
 * Consume `timestamps.json` reales y genera contratos escénicos livianos
 * (equivalente limpio a la sección 9 "Tu película") usando escenarios persistidos
 * en `assets/library/worlds/`.
 */

import { generateSpanishNaturalHeadline } from "../creative/creativeDirector7.mjs";
import { selectCard25DWorldsForTopic } from "./cards25dWorldForge.mjs";

const CARD_CAM_MOTIONS = ["push_in_lento", "orbit_drift", "dolly_out", "pan_right", "pan_left", "dolly_in"];
const CARD_SHOT_TYPES = ["closeup", "medium", "wide", "over_the_shoulder"];
const CARD_TRANSITIONS = ["hard_cut", "cross_dissolve"];
const CARD_EXPRESSIONS = ["surprised", "proud", "worried", "happy", "curious", "focused", "angry", "sad", "excited"];

// Cámaras 9:16 con márgenes laterales seguros (sin personajes cortados en borde)
const CARD_SINGLE_CAM_VECTORS = [
  { fromPos: [0.22, 1.56, 4.75], toPos: [0.02, 1.52, 4.45], fromLook: [0.0, 1.24, -0.35], toLook: [0.0, 1.24, -0.35], fov: 46 },
  { fromPos: [-0.28, 1.6, 4.95], toPos: [-0.04, 1.56, 4.55], fromLook: [-0.04, 1.26, -0.28], toLook: [0.04, 1.26, -0.28], fov: 47 },
  { fromPos: [0.3, 1.62, 5.1], toPos: [0.08, 1.56, 4.6], fromLook: [0.0, 1.26, -0.25], toLook: [0.0, 1.24, -0.25], fov: 47 },
  { fromPos: [-0.24, 1.58, 4.8], toPos: [0.16, 1.55, 4.5], fromLook: [-0.05, 1.24, -0.28], toLook: [0.08, 1.24, -0.28], fov: 46 },
];

const CARD_DUO_CAM_VECTORS = [
  { fromPos: [0.18, 1.62, 5.55], toPos: [-0.05, 1.58, 5.25], fromLook: [0.0, 1.28, -0.2], toLook: [0.0, 1.28, -0.2], fov: 48 },
  { fromPos: [-0.22, 1.64, 5.75], toPos: [0.08, 1.6, 5.38], fromLook: [0.0, 1.3, -0.2], toLook: [0.0, 1.28, -0.2], fov: 49 },
  { fromPos: [0.0, 1.62, 5.8], toPos: [0.0, 1.58, 5.35], fromLook: [0.0, 1.28, -0.2], toLook: [0.0, 1.26, -0.2], fov: 49 },
];

export function buildCards25DTimeline({
  words = [],
  durationMs = 42000,
  worldAssets = {},
  topic = "",
  scriptText = "",
} = {}) {
  const totalMs = Math.max(12000, Math.round(Number(durationMs) || 42000));
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const joinedWords = norm(words.map((w) => w?.word || "").join(" "));
  const isPostitScript =
    /pegamento|spencer|escritorios|artfry|bloques/.test(joinedWords) ||
    /postit|pegamento|spencer/.test(norm(`${topic} ${scriptText}`));

  if (!isPostitScript && words.length >= 6) {
    // Modo universal para cualquier tema (con 2 cortes rápidos en [0, 3s] y <= 3.4 s por tarjeta)
    const worldKeys = Object.keys(worldAssets);
    const fallbackWorlds = selectCard25DWorldsForTopic(topic, scriptText);
    const pool = worldKeys.length > 0 ? worldKeys : fallbackWorlds;
    const isLighthouse = /faro|fresnel|niebla|lente|barco|tormenta/.test(norm(`${topic} ${scriptText}`));

    // Construir cortes alineados exactamente a startMs de palabra
    const cutWordIndices = [0];
    const targetHook1 = Math.min(1450, Math.round(totalMs * 0.07));
    const targetHook2 = Math.min(2850, Math.round(totalMs * 0.14));

    const findNearestWordIdx = (targetMs, minIdx, minMs, maxMs) => {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = minIdx; i < words.length; i += 1) {
        const ws = Number(words[i].startMs || 0);
        if (ws < minMs || ws > maxMs) continue;
        const d = Math.abs(ws - targetMs);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const h1 = findNearestWordIdx(targetHook1, 2, 950, 1750);
    if (h1 > 0) cutWordIndices.push(h1);
    const h1Ms = h1 > 0 ? Number(words[h1].startMs || 0) : 0;
    const h2 = findNearestWordIdx(targetHook2, (h1 > 0 ? h1 : 0) + 2, h1Ms + 950, 2950);
    if (h2 > (h1 > 0 ? h1 : 0)) cutWordIndices.push(h2);

    while (cutWordIndices.length < 18) {
      const lastIdx = cutWordIndices[cutWordIndices.length - 1];
      const lastMs = Number(words[lastIdx]?.startMs || 0);
      if (totalMs - lastMs <= 3450) break;
      const nextTarget = lastMs + 2850;
      const nextIdx = findNearestWordIdx(nextTarget, lastIdx + 2, lastMs + 1600, Math.min(totalMs - 1100, lastMs + 3450));
      if (nextIdx <= lastIdx) break;
      cutWordIndices.push(nextIdx);
    }

    const usedHeadlines = new Set();
    return cutWordIndices.map((wStart, idx) => {
      const start_ms = idx === 0 ? 0 : Math.round(Number(words[wStart].startMs || 0));
      const wEnd = idx === cutWordIndices.length - 1 ? words.length : cutWordIndices[idx + 1];
      const end_ms = idx === cutWordIndices.length - 1 ? totalMs : Math.round(Number(words[wEnd].startMs || totalMs));
      const slice = words.slice(wStart, wEnd);
      const narration_excerpt = slice.map((w) => w.word).join(" ") || topic;
      const worldKind = pool[idx % pool.length];
      const worldAssetId = worldAssets[worldKind]?.entry?.id || `world_cards25d_${worldKind}`;
      const bannerRaw = generateSpanishNaturalHeadline(narration_excerpt, {
        isHook: idx === 0,
        isEnding: idx === cutWordIndices.length - 1,
        topic,
        usedHeadlines,
      });
      const banner_text = String(bannerRaw || (isLighthouse ? "LUZ EN NIEBLA" : "CLAVE VISUAL")).trim();
      usedHeadlines.add(banner_text.toUpperCase().replace(/[¿?¡!.,]/g, "").trim());

      const exprA = CARD_EXPRESSIONS[idx % CARD_EXPRESSIONS.length];
      const exprB = CARD_EXPRESSIONS[(idx + 3) % CARD_EXPRESSIONS.length];
      const twoChars = idx % 2 === 1 && idx > 0;
      const camVec = twoChars
        ? CARD_DUO_CAM_VECTORS[idx % CARD_DUO_CAM_VECTORS.length]
        : CARD_SINGLE_CAM_VECTORS[idx % CARD_SINGLE_CAM_VECTORS.length];
      const chars = twoChars
        ? [
            { id: "fresnel_eng", role: "scientist", x: -0.56, z: 0.14, dir: 1, expression: exprA, pose: idx % 4 === 1 ? "point" : "stand", speaking: true },
            { id: "capitan", role: "executive", x: 0.56, z: 0.14, dir: -1, expression: exprB, pose: "stand", speaking: false },
          ]
        : [
            { id: "fresnel_eng", role: "scientist", x: idx % 4 === 0 ? -0.3 : -0.24, z: 0.16, dir: 1, expression: exprA, pose: idx === 0 ? "hold_prop" : "point", speaking: true },
          ];

      return {
        scene_order: idx + 1,
        start_ms,
        end_ms,
        render_lane: "illustrated_25d_cards",
        background_id: worldAssetId,
        camera_motion: CARD_CAM_MOTIONS[idx % CARD_CAM_MOTIONS.length],
        shot_type: CARD_SHOT_TYPES[idx % CARD_SHOT_TYPES.length],
        lighting: isLighthouse ? "dramatic" : "warm",
        transition: idx === 0 ? "hard_cut" : CARD_TRANSITIONS[idx % CARD_TRANSITIONS.length],
        banner_text,
        banner_style: idx === 0 ? "ribbon_yellow" : idx % 2 === 0 ? "ribbon_blue" : "ribbon_orange",
        sfx_cue: idx === 0 ? "reveal_hit" : idx === 2 ? "whoosh" : idx === cutWordIndices.length - 1 ? "sub_drop" : "ui_pop",
        narration_excerpt,
        is_approved: true,
        retention_meta: {
          narrativeRole:
            idx === 0
              ? "hook"
              : idx === 1
                ? "hook_escalate"
                : idx === cutWordIndices.length - 1
                  ? "payoff"
                  : idx >= cutWordIndices.length - 2
                    ? "climax"
                    : "build",
          tensionLevel: Number(
            Math.min(
              0.96,
              0.68 + (idx / Math.max(1, cutWordIndices.length - 1)) * 0.26
            ).toFixed(2)
          ),
        },
        characters_json: chars.map((c) => ({
          id: c.id,
          name: c.id,
          x: 50 + c.x * 20,
          y: 72,
          z_depth: c.z,
          speaking: c.speaking !== false,
          expression: c.expression,
          action_name:
            c.pose === "hold_prop" || c.pose === "point"
              ? "point_explain"
              : c.pose === "walk"
                ? "walk"
                : "converse",
        })),
        cards_25d_spec: {
          worldKind,
          worldAssetId,
          signLines: isLighthouse
            ? worldKind === "lighthouse_lantern_room"
              ? ["FARO 1822", "LINTERNA"]
              : worldKind === "optical_workshop_1822"
                ? ["TALLER 1822", "ÓPTICA"]
                : ["RUTA 40 KM", "NAVEGACIÓN"]
            : [banner_text.split(" ").slice(0, 2).join(" "), "HISTORIA"],
          camera: camVec,
          characters: chars,
          heroProp: isLighthouse
            ? { kind: "fresnel_lens", x: twoChars ? 0.0 : 0.42, y: twoChars ? 1.0 : 1.08, z: -0.48, scale: twoChars ? 0.88 : 1.02, introducedAtWord: "lampara" }
            : { kind: "sticky_note_pad", x: 0.46, y: 1.0, z: -0.48, scale: 1.0, introducedAtWord: "nota" },
          isHookPreview: idx === 0,
          patchHistory: [],
        },
      };
    });
  }

  const shots = [
    {
      endWord: "escritorios",
      worldKind: "lab_office_1974",
      signLines: ["LABORATORIO", "1974"],
      isHookPreview: true,
      banner_text: "ERROR DE 50 MIL M",
      sfx_cue: "reveal_hit",
      camera: { fromPos: [0.25, 1.55, 3.85], toPos: [-0.05, 1.52, 3.45], fromLook: [0.0, 1.12, -0.4], toLook: [0.0, 1.15, -0.4], fov: 44 },
      characters: [{ id: "spencer", role: "inventor", x: -0.68, z: 0.25, dir: 1, expression: "surprised", pose: "hold_prop", speaking: true }],
      heroProp: { kind: "sticky_note_pad", x: 0.52, y: 0.96, z: -0.45, scale: 1.15, introducedAtWord: "escritorios" },
    },
    {
      endWord: "mundo",
      worldKind: "lab_office_1974",
      signLines: ["LABORATORIO", "1968"],
      banner_text: "PEGAMENTO FALLIDO",
      sfx_cue: "whoosh",
      camera: { fromPos: [-0.35, 1.62, 4.45], toPos: [-0.15, 1.58, 4.05], fromLook: [-0.15, 1.25, -0.2], toLook: [0.0, 1.28, -0.2], fov: 46 },
      characters: [{ id: "spencer", role: "inventor", x: -0.42, z: 0.15, dir: 1, expression: "proud", pose: "stand", speaking: true }],
      heroProp: { kind: "glue_beaker", x: 0.65, y: 1.22, z: -0.52, scale: 1.0, introducedAtWord: "pegamento" },
    },
    {
      endWord: "suspiro",
      worldKind: "lab_office_1974",
      signLines: ["PRUEBA #01", "DÉBIL"],
      banner_text: "NO PEGABA NADA",
      sfx_cue: "ui_pop",
      camera: { fromPos: [0.35, 1.55, 3.65], toPos: [0.15, 1.5, 3.3], fromLook: [0.1, 1.18, -0.2], toLook: [0.15, 1.2, -0.2], fov: 43 },
      characters: [{ id: "spencer", role: "inventor", x: -0.55, z: 0.15, dir: 1, expression: "worried", pose: "stand", speaking: true, sweat: true }],
      heroProp: { kind: "glue_beaker", x: 0.55, y: 1.22, z: -0.52, scale: 1.08, introducedAtWord: "pegamento" },
    },
    {
      endWord: "sobre",
      worldKind: "boardroom_1977",
      signLines: ["COMITÉ", "RECHAZADO"],
      banner_text: "TRES JEFES RIEN",
      sfx_cue: "golpe_banner",
      camera: { fromPos: [-0.25, 1.68, 4.5], toPos: [0.15, 1.62, 4.1], fromLook: [0.0, 1.3, 0.0], toLook: [0.0, 1.32, 0.0], fov: 46 },
      characters: [
        { id: "boss_1", role: "executive", x: 0.68, z: 0.1, dir: -1, expression: "angry", pose: "point", speaking: true },
        { id: "spencer", role: "inventor", x: -0.72, z: 0.1, dir: 1, expression: "sad", pose: "stand", speaking: false, sweat: true },
      ],
      heroProp: { kind: "rejection_stamp", x: 0.0, y: 0.98, z: -0.55, scale: 0.95, introducedAtWord: "jefes" },
    },
    {
      endWord: "juntas",
      worldKind: "boardroom_1977",
      signLines: ["5 AÑOS", "DE BURLAS"],
      banner_text: "5 AÑOS DE NO",
      sfx_cue: "whoosh",
      camera: { fromPos: [0.3, 1.65, 4.25], toPos: [-0.1, 1.6, 3.85], fromLook: [0.0, 1.28, 0.0], toLook: [-0.05, 1.26, 0.0], fov: 45 },
      characters: [
        { id: "boss_1", role: "executive", x: 0.72, z: 0.15, dir: -1, expression: "smug", pose: "stand", speaking: false },
        { id: "spencer", role: "inventor", x: -0.58, z: 0.2, dir: 1, expression: "tired", pose: "stand", speaking: true },
      ],
      heroProp: { kind: "rejection_stamp", x: 0.05, y: 0.98, z: -0.55, scale: 1.0, introducedAtWord: "jefes" },
    },
    {
      endWord: "entero",
      worldKind: "boardroom_1977",
      signLines: ["PRESUPUESTO", "CANCELADO"],
      banner_text: "ARCHIVARON TODO",
      sfx_cue: "impact",
      camera: { fromPos: [-0.15, 1.62, 4.1], toPos: [0.0, 1.56, 3.65], fromLook: [0.0, 1.25, 0.0], toLook: [0.0, 1.22, 0.0], fov: 44 },
      characters: [
        { id: "spencer", role: "inventor", x: -0.1, z: 0.25, dir: 1, expression: "sad", pose: "stand", speaking: true },
      ],
      heroProp: { kind: "glue_beaker", x: 0.72, y: 1.2, z: -0.55, scale: 0.88, introducedAtWord: "pegamento" },
    },
    {
      endWord: "coro",
      worldKind: "church_choir_hall",
      signLines: ["DOMINGO", "49 HOJAS"],
      banner_text: "49 PÁGINAS SUELTAS",
      sfx_cue: "paper_flip",
      camera: { fromPos: [0.28, 1.64, 4.4], toPos: [-0.08, 1.56, 3.9], fromLook: [0.0, 1.22, -0.2], toLook: [0.0, 1.2, -0.2], fov: 45 },
      characters: [
        { id: "art_fry", role: "scientist", x: -0.62, z: 0.15, dir: 1, expression: "worried", pose: "hold_prop", speaking: true },
      ],
      heroProp: { kind: "choir_book", x: 0.56, y: 1.0, z: -0.5, scale: 1.15, introducedAtWord: "domingo" },
    },
    {
      endWord: "hoja",
      worldKind: "lab_office_1974",
      signLines: ["IDEA", "¡EUREKA!"],
      banner_text: "PEGAR SIN ROMPER",
      sfx_cue: "reveal_hit",
      camera: { fromPos: [-0.25, 1.58, 3.9], toPos: [0.1, 1.54, 3.45], fromLook: [0.0, 1.22, -0.2], toLook: [0.0, 1.22, -0.2], fov: 43 },
      characters: [
        { id: "art_fry", role: "scientist", x: -0.58, z: 0.2, dir: 1, expression: "happy", pose: "point", speaking: true },
        { id: "spencer", role: "inventor", x: 0.68, z: 0.2, dir: -1, expression: "surprised", pose: "stand", speaking: false },
      ],
      heroProp: { kind: "sticky_note_pad", x: 0.0, y: 0.96, z: -0.5, scale: 1.05, introducedAtWord: "resulta" },
    },
    {
      endWord: "secreta",
      worldKind: "boardroom_1977",
      signLines: ["200 BLOQUES", "BOISE"],
      banner_text: "PRUEBA DE 200 NOTAS",
      sfx_cue: "ui_pop",
      camera: { fromPos: [0.22, 1.66, 4.35], toPos: [-0.12, 1.6, 3.9], fromLook: [0.0, 1.25, -0.1], toLook: [0.0, 1.25, -0.1], fov: 45 },
      characters: [
        { id: "worker_w", role: "woman", x: -0.68, z: 0.2, dir: 1, expression: "wink", pose: "hold_prop", speaking: true },
        { id: "worker_m", role: "youngman", x: 0.68, z: 0.2, dir: -1, expression: "smirk", pose: "stand", speaking: false },
      ],
      heroProp: { kind: "sticky_note_pad", x: 0.0, y: 0.98, z: -0.45, scale: 1.1, introducedAtWord: "bloques" },
    },
    {
      endWord: "amarillas",
      worldKind: "boardroom_1977",
      signLines: ["7 DÍAS", "ÉXITO"],
      banner_text: "7 DÍAS DESPUÉS",
      sfx_cue: "whoosh",
      camera: { fromPos: [-0.28, 1.6, 4.15], toPos: [0.08, 1.56, 3.75], fromLook: [0.0, 1.25, -0.1], toLook: [0.0, 1.25, -0.1], fov: 44 },
      characters: [
        { id: "boss_1", role: "executive", x: 0.66, z: 0.15, dir: -1, expression: "surprised", pose: "stand", speaking: false },
        { id: "worker_yw", role: "youngwoman", x: -0.66, z: 0.15, dir: 1, expression: "happy", pose: "hold_prop", speaking: true },
      ],
      heroProp: { kind: "sticky_note_pad", x: 0.0, y: 1.0, z: -0.42, scale: 1.18, introducedAtWord: "bloques" },
    },
    {
      endWord: null,
      worldKind: "lab_office_1974",
      signLines: ["100 PAÍSES", "POST-IT"],
      banner_text: "EN 100 PAÍSES",
      sfx_cue: "sub_drop",
      camera: { fromPos: [0.1, 1.58, 4.35], toPos: [0.0, 1.54, 3.55], fromLook: [0.0, 1.18, -0.3], toLook: [0.0, 1.15, -0.3], fov: 44 },
      characters: [
        { id: "spencer", role: "inventor", x: -0.7, z: 0.2, dir: 1, expression: "proud", pose: "stand", speaking: true },
        { id: "art_fry", role: "scientist", x: 0.7, z: 0.2, dir: -1, expression: "happy", pose: "point", speaking: false },
      ],
      heroProp: { kind: "sticky_note_pad", x: 0.0, y: 0.98, z: -0.4, scale: 1.32, introducedAtWord: "bloques" },
    },
  ];

  const bounds = [0];
  let wCursor = 0;
  for (let i = 0; i < shots.length - 1; i += 1) {
    const target = norm(shots[i].endWord);
    let hit = -1;
    for (let w = wCursor; w < words.length; w += 1) {
      if (norm(words[w]?.word) === target) {
        hit = w;
        break;
      }
    }
    if (hit >= 0) {
      const nxt = words[hit + 1];
      const cut = nxt ? Math.round((Number(words[hit].endMs) + Number(nxt.startMs)) / 2) : Math.round(Number(words[hit].endMs) + 40);
      const prev = bounds[bounds.length - 1];
      bounds.push(Math.max(prev + 1600, Math.min(totalMs - 1600, cut)));
      wCursor = hit + 1;
    } else {
      bounds.push(Math.round(((i + 1) / shots.length) * totalMs));
    }
  }
  bounds.push(totalMs);

  return shots.map((sh, idx) => {
    const start_ms = bounds[idx];
    const end_ms = idx === shots.length - 1 ? totalMs : Math.max(start_ms + 1500, bounds[idx + 1]);
    const slice = words.filter((w) => Number(w.startMs) >= start_ms - 40 && Number(w.startMs) < end_ms - 10);
    const narration_excerpt = slice.length > 0 ? slice.map((w) => w.word).join(" ") : sh.banner_text;
    const worldAssetId = worldAssets[sh.worldKind]?.entry?.id || `world_cards25d_${sh.worldKind}`;

    return {
      scene_order: idx + 1,
      start_ms,
      end_ms,
      render_lane: "illustrated_25d_cards",
      background_id: worldAssetId,
      camera_motion: CARD_CAM_MOTIONS[idx % CARD_CAM_MOTIONS.length],
      shot_type: CARD_SHOT_TYPES[idx % CARD_SHOT_TYPES.length],
      lighting: "warm",
      transition: idx === 0 ? "hard_cut" : CARD_TRANSITIONS[idx % CARD_TRANSITIONS.length],
      banner_text: sh.banner_text,
      banner_style: "ribbon_yellow",
      sfx_cue: sh.sfx_cue,
      narration_excerpt,
      is_approved: true,
      characters_json: sh.characters.map((c) => ({
        id: c.id,
        name: c.id,
        x: 50 + c.x * 20,
        y: 72,
        z_depth: c.z,
        speaking: c.speaking !== false,
        expression: c.expression,
      })),
      cards_25d_spec: {
        worldKind: sh.worldKind,
        worldAssetId,
        signLines: sh.signLines,
        camera: sh.camera,
        characters: sh.characters,
        heroProp: sh.heroProp,
        isHookPreview: Boolean(sh.isHookPreview),
        patchHistory: [],
      },
    };
  });
}
