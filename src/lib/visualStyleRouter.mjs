/**
 * IAvideoPlataform v10.1 — Dual-Lane Visual Style Router ($0.00 local).
 * Decide automáticamente el motor visual óptimo para cada producción:
 *   - Carril A (`"illustrated_25d"`): 2.5D Illustrated Cinema & Parallax Engine
 *     (fantasía, emocional, suspenso, misterio, terror, drama, biografías, cuentos, criaturas).
 *   - Carril B (`"clean_3d"`): 3D Motion Graphics & Clean Diorama Engine
 *     (ciencia, explicativos, tecnología, física, curiosidades, mapas/rutas, dioramas arquitectónicos).
 */

const ILLUSTRATED_GENRES = new Set([
  "fantasia",
  "fantasy",
  "emocional",
  "emotional",
  "suspenso",
  "misterio",
  "mystery",
  "terror",
  "horror",
  "drama",
  "biografia",
  "cuento",
  "aventura",
  "narrative",
]);

const CLEAN_3D_GENRES = new Set([
  "ciencia",
  "science",
  "educacion",
  "educación",
  "educativo",
  "tecnologia",
  "tecnología",
  "fisica",
  "física",
  "curiosidades",
  "curiosidad",
]);

/**
 * Resuelve el carril de renderizado para cualquier tema/proyecto.
 * @param {{
 *   genre?: string,
 *   topic?: string,
 *   scriptText?: string,
 *   renderLane?: string,
 *   renderEngine?: string,
 *   motion3dStyle?: string,
 *   allowMotion3dAuto?: boolean,
 *   formatMode?: string,
 *   stylePack?: string,
 *   visualStyle?: string,
 *   assetLibraryMode?: boolean,
 * }} [params]
 * @returns {"illustrated_25d" | "clean_3d" | "progressive_3d" | "illustrated_25d_cards" | "motion_3d_studio"}
 */
export function resolveVisualLane({
  genre = "",
  topic = "",
  scriptText = "",
  renderLane = "",
  renderEngine = "",
  motion3dStyle = "",
  allowMotion3dAuto = false,
  formatMode = "",
  stylePack = "",
  visualStyle = "",
  assetLibraryMode = false,
} = {}) {
  const explicit = String(renderLane || "").toLowerCase().trim();
  const eng = String(renderEngine || "").toLowerCase().trim();
  const m3d = String(motion3dStyle || "").trim();
  const sp = String(stylePack || "").toLowerCase().trim();
  const fmt = String(formatMode || "").toUpperCase().trim();
  if (eng === "motion_3d_studio" || explicit === "motion_3d_studio" || Boolean(m3d)) {
    return "motion_3d_studio";
  }
  if (explicit === "illustrated_25d_cards" || sp === "illustrated_25d_cards") {
    return "illustrated_25d_cards";
  }
  if (explicit === "progressive_3d" || fmt === "PROGRESSIVE_TRANSFORMATION") {
    return "progressive_3d";
  }
  if (explicit === "illustrated_25d" || explicit === "2.5d" || explicit === "carril_a") {
    return "illustrated_25d";
  }
  if (explicit === "clean_3d" || explicit === "3d" || explicit === "carril_b") {
    return "clean_3d";
  }

  // Dioramas arquitectónicos explícitos (ej. Tenochtitlán con UniversalBlueprint3D) usan Carril B
  if (assetLibraryMode) {
    return "clean_3d";
  }

  const g = String(genre || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  const vs = String(visualStyle || "").toLowerCase().trim();
  if (vs === "illustrated_25d" || vs === "comic_illustrated" || vs === "2.5d_illustrated") {
    return "illustrated_25d";
  }
  if (vs === "motion_graphics" || vs === "science_simulation") {
    return "clean_3d";
  }

  const combined = `${topic || ""} ${scriptText || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Temas puramente explicativos/científicos/aéreos siempre van al Carril B 3D limpio
  if (
    allowMotion3dAuto &&
    /\b(?:vista explotada|despiece|por dentro|reloj mecanico|boceto a 3d|en corte|maqueta nocturna|circuito nocturno|datos en rascacielos|lata con etiqueta)\b/.test(combined)
  ) {
    return "motion_3d_studio";
  }
  if (/\b(?:avion|aviones|mercator|geodesic|ruta aerea|microchip|chip|silicio|gato.*pie|gravedad|tokamak|fusion|sol artificial)\b/.test(combined)) {
    return "clean_3d";
  }

  // Historias con relojero, templo místico, sello turquesa o criatura alada van al Carril A 2.5D
  if (/\b(?:relojero|reloj antiguo|engranaje.*bronce|sello.*turquesa|ciudad perdida|criatura alada|santuario oculto|dragon de cristal|biblioteca flotante|cartero jubilado|faro abandonado)\b/.test(combined)) {
    return "illustrated_25d";
  }

  if (ILLUSTRATED_GENRES.has(g)) return "illustrated_25d";
  if (CLEAN_3D_GENRES.has(g)) return "clean_3d";
  return "clean_3d";
}
