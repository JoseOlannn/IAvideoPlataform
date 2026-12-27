/**
 * Multi-Format Video Command Center 6.0 — IAVideo Platform (Costo $0).
 * Separa en dimensiones ortogonales y combinables:
 *   1. contentType (13 modos + auto)
 *   2. durationSec (personalizada: 90s, 2m, 8m, 12m, 20m...)
 *   3. visualStyle (14 presets independientes + alias cinematic-3d -> 3d-animation)
 *   4. aspectRatio / distributionPreset (9:16, 16:9, 1:1, custom + 7 redes)
 *   5. language, voices, subtitleStyle, thumbnailEnabled, exportQuality
 */

export const CONTENT_TYPES = {
  short: {
    id: "short",
    label: "Video corto (Short)",
    minSec: 60,
    maxSec: 90,
    defaultSec: 75,
    defaultAspect: "9:16",
    defaultStyle: "motion-graphics",
    defaultDistribution: "youtube-shorts",
    defaultCategory: "viral",
    defaultMood: "energetic",
    wordsPerSec: 2.45,
    avgSceneSec: 2.7,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Hook",
      "Guion",
      "Storyboard",
      "Escenas",
      "Voz",
      "Animación",
      "Subtítulos",
      "Portada",
      "Render",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "director-visual",
      "subtitulos-y-banners",
      "audio-y-sonido",
      "thumbnail-art-director",
      "retention-reviewer",
      "validacion-qc",
    ],
  },
  "short-extendido": {
    id: "short-extendido",
    label: "Short extendido",
    minSec: 90,
    maxSec: 180,
    defaultSec: 120,
    defaultAspect: "9:16",
    defaultStyle: "2.5d-animation",
    defaultDistribution: "tiktok",
    defaultCategory: "science",
    defaultMood: "science_doc",
    wordsPerSec: 2.35,
    avgSceneSec: 3.1,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Hook",
      "Guion ampliado",
      "Storyboard",
      "Escenas",
      "Voz",
      "Animación",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "director-visual",
      "camara-y-transiciones",
      "subtitulos-y-banners",
      "audio-y-sonido",
      "thumbnail-art-director",
      "retention-reviewer",
      "validacion-qc",
    ],
  },
  story: {
    id: "story",
    label: "Historia animada",
    minSec: 180,
    maxSec: 300,
    defaultSec: 240,
    defaultAspect: "9:16",
    defaultStyle: "storytime-cartoon",
    defaultDistribution: "tiktok",
    defaultCategory: "history",
    defaultMood: "emotional",
    wordsPerSec: 2.25,
    avgSceneSec: 4.0,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Historia",
      "Personajes",
      "Escenarios",
      "Storyboard",
      "Actuaciones",
      "Diálogos",
      "Audio",
      "Animación",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "personajes",
      "disenador-escenas",
      "director-visual",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  "story-long": {
    id: "story-long",
    label: "Historia animada larga",
    minSec: 480,
    maxSec: 720,
    defaultSec: 600,
    defaultAspect: "9:16",
    defaultStyle: "storytime-cartoon",
    defaultDistribution: "youtube-long",
    defaultCategory: "history",
    defaultMood: "emotional",
    wordsPerSec: 2.2,
    avgSceneSec: 4.8,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Estructura por actos",
      "Personajes recurrentes",
      "Escenarios continuos",
      "Diálogos",
      "Storyboard por secuencias",
      "Audio multicapa",
      "Animación",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "personajes",
      "disenador-escenas",
      "director-visual",
      "camara-y-transiciones",
      "audio-y-sonido",
      "thumbnail-art-director",
      "retention-reviewer",
      "validacion-qc",
    ],
  },
  documentary: {
    id: "documentary",
    label: "Documental",
    minSec: 300,
    maxSec: 600,
    defaultSec: 420,
    defaultAspect: "16:9",
    defaultStyle: "realistic-documentary",
    defaultDistribution: "youtube-long",
    defaultCategory: "documentary",
    defaultMood: "science_doc",
    wordsPerSec: 2.2,
    avgSceneSec: 5.0,
    requiresSourceVerification: true,
    enableWaveformVisualizer: false,
    workflow: [
      "Investigación",
      "Fuentes",
      "Guion",
      "Storyboard",
      "B-roll y visualizaciones",
      "Gráficos",
      "Narración",
      "Música",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "director-visual",
      "disenador-escenas",
      "remotion-production",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  "documentary-long": {
    id: "documentary-long",
    label: "Documental largo",
    minSec: 600,
    maxSec: 1200,
    defaultSec: 900,
    defaultAspect: "16:9",
    defaultStyle: "3d-animation",
    defaultDistribution: "youtube-long",
    defaultCategory: "documentary",
    defaultMood: "cinematic",
    wordsPerSec: 2.15,
    avgSceneSec: 5.5,
    requiresSourceVerification: true,
    enableWaveformVisualizer: false,
    workflow: [
      "Investigación profunda",
      "Fuentes y capítulos",
      "Guion por capítulos",
      "Storyboard",
      "B-roll y mundos 3D",
      "Infografías",
      "Narración",
      "Música por actos",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "director-visual",
      "disenador-escenas",
      "remotion-production",
      "audio-y-sonido",
      "thumbnail-art-director",
      "retention-reviewer",
      "validacion-qc",
    ],
  },
  educational: {
    id: "educational",
    label: "Video educativo",
    minSec: 180,
    maxSec: 480,
    defaultSec: 300,
    defaultAspect: "16:9",
    defaultStyle: "educational-illustration",
    defaultDistribution: "youtube-long",
    defaultCategory: "educational",
    defaultMood: "science_doc",
    wordsPerSec: 2.25,
    avgSceneSec: 4.5,
    requiresSourceVerification: true,
    enableWaveformVisualizer: false,
    workflow: [
      "Objetivos",
      "Estructura didáctica",
      "Guion",
      "Diagramas",
      "Animaciones",
      "Narración",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "director-visual",
      "subtitulos-y-banners",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  explainer: {
    id: "explainer",
    label: "Video explicativo",
    minSec: 60,
    maxSec: 300,
    defaultSec: 120,
    defaultAspect: "9:16",
    defaultStyle: "motion-graphics",
    defaultDistribution: "youtube-shorts",
    defaultCategory: "educational",
    defaultMood: "science_doc",
    wordsPerSec: 2.35,
    avgSceneSec: 3.3,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Concepto clave",
      "Guion",
      "Motion graphics",
      "Diagramas",
      "Narración",
      "Subtítulos",
      "Portada",
      "Render",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "remotion-production",
      "subtitulos-y-banners",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  cinematic: {
    id: "cinematic",
    label: "Video cinematográfico",
    minSec: 60,
    maxSec: 300,
    defaultSec: 150,
    defaultAspect: "16:9",
    defaultStyle: "3d-animation",
    defaultDistribution: "youtube-long",
    defaultCategory: "science",
    defaultMood: "cinematic",
    wordsPerSec: 2.1,
    avgSceneSec: 3.8,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Dirección de fotografía",
      "Guion",
      "Storyboard",
      "Mundos 3D e iluminación",
      "Cámara dinámica",
      "Diseño sonoro",
      "Color grading",
      "Subtítulos",
      "Portada",
      "Render",
      "QC",
    ],
    skills: [
      "creative-director",
      "camara-y-transiciones",
      "remotion-production",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  mystery: {
    id: "mystery",
    label: "Misterio y terror",
    minSec: 180,
    maxSec: 600,
    defaultSec: 300,
    defaultAspect: "9:16",
    defaultStyle: "2.5d-animation",
    defaultDistribution: "tiktok",
    defaultCategory: "mystery",
    defaultMood: "suspense",
    wordsPerSec: 2.1,
    avgSceneSec: 4.2,
    requiresSourceVerification: false,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Atmósfera y enigma",
      "Guion inmersivo",
      "Escenarios oscuros",
      "Personajes",
      "Sonido ambiental",
      "Pistas y revelación",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "personajes",
      "disenador-escenas",
      "camara-y-transiciones",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  facts: {
    id: "facts",
    label: "Curiosidades",
    minSec: 60,
    maxSec: 180,
    defaultSec: 90,
    defaultAspect: "9:16",
    defaultStyle: "motion-graphics",
    defaultDistribution: "instagram-reels",
    defaultCategory: "viral",
    defaultMood: "energetic",
    wordsPerSec: 2.45,
    avgSceneSec: 2.9,
    requiresSourceVerification: true,
    enableWaveformVisualizer: false,
    workflow: [
      "Brief",
      "Verificación de datos",
      "Hook",
      "Guion ágil",
      "Visuales llamativos",
      "Voz",
      "Subtítulos dinámicos",
      "Portada",
      "Render",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "director-visual",
      "subtitulos-y-banners",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  news: {
    id: "news",
    label: "Noticias y actualidad",
    minSec: 60,
    maxSec: 300,
    defaultSec: 120,
    defaultAspect: "9:16",
    defaultStyle: "minimalist",
    defaultDistribution: "youtube-shorts",
    defaultCategory: "documentary",
    defaultMood: "science_doc",
    wordsPerSec: 2.4,
    avgSceneSec: 3.5,
    requiresSourceVerification: true,
    enableWaveformVisualizer: false,
    workflow: [
      "Fuentes verificables",
      "Fecha y separación hechos/opinión",
      "Guion informativo",
      "Assets con derechos revisados",
      "Gráficos de contexto",
      "Narración",
      "Subtítulos",
      "Portada",
      "Render",
      "QC",
    ],
    skills: [
      "creative-director",
      "guionista-viral",
      "subtitulos-y-banners",
      "audio-y-sonido",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
  podcast: {
    id: "podcast",
    label: "Podcast / Conversación",
    minSec: 60,
    maxSec: 3600,
    defaultSec: 300,
    defaultAspect: "16:9",
    defaultStyle: "minimalist",
    defaultDistribution: "youtube-long",
    defaultCategory: "educational",
    defaultMood: "ambient",
    wordsPerSec: 2.3,
    avgSceneSec: 8.0,
    requiresSourceVerification: false,
    enableWaveformVisualizer: true,
    workflow: [
      "Brief",
      "Guion conversacional multi-voz",
      "Síntesis multi-voz",
      "Visualizador de audio",
      "Gráficos de apoyo",
      "Subtítulos",
      "Portada",
      "Render por segmentos",
      "Clips destacados",
      "QC",
    ],
    skills: [
      "creative-director",
      "audio-y-sonido",
      "subtitulos-y-banners",
      "thumbnail-art-director",
      "validacion-qc",
    ],
  },
};

export const VISUAL_STYLES = {
  "storytime-cartoon": {
    id: "storytime-cartoon",
    label: "Storytime Cartoon",
    colorGrade: "warm_story",
    subtitleStyle: "viral_yellow",
    defaultEffect: "floating_particles",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "viral",
    continuityRule: "Protagonista caricaturesco fijo, contornos limpios y fondos cálidos expresivos.",
  },
  "2d-animation": {
    id: "2d-animation",
    label: "Animación 2D",
    colorGrade: "neutral",
    subtitleStyle: "editorial_clean",
    defaultEffect: "none",
    defaultTransition: "fade",
    thumbnailStyle: "educational",
    continuityRule: "Paleta plana controlada, siluetas claras y gestos amplios.",
  },
  "2.5d-animation": {
    id: "2.5d-animation",
    label: "Animación 2.5D",
    colorGrade: "cinematic_teal_orange",
    subtitleStyle: "cinematic_glow",
    defaultEffect: "atmospheric_fog",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "cinematic",
    continuityRule: "Capas con parallax, desenfoque de fondo DOF y sujeto en primer plano.",
  },
  "3d-animation": {
    id: "3d-animation",
    label: "Animación 3D / Cinemático",
    colorGrade: "science_cool",
    subtitleStyle: "cinematic_glow",
    defaultEffect: "bloom",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "3d_illustration",
    continuityRule: "Mundos sim_* proyectados en 3D con iluminación volumétrica y cámara orbital.",
  },
  "cinematic-cartoon": {
    id: "cinematic-cartoon",
    label: "Cartoon cinematográfico",
    colorGrade: "cinematic_teal_orange",
    subtitleStyle: "cinematic_glow",
    defaultEffect: "volumetric_rays",
    defaultTransition: "slide_left",
    thumbnailStyle: "cinematic",
    continuityRule: "Personajes animados bajo luz dramática de cine y alto contraste.",
  },
  "semi-realistic": {
    id: "semi-realistic",
    label: "Semi-realista",
    colorGrade: "documentary_clean",
    subtitleStyle: "editorial_clean",
    defaultEffect: "film_grain",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "realistic",
    continuityRule: "Gradación contenida, grano sutil y transiciones suaves.",
  },
  "realistic-documentary": {
    id: "realistic-documentary",
    label: "Documental realista",
    colorGrade: "documentary_clean",
    subtitleStyle: "editorial_clean",
    defaultEffect: "film_grain",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "documentary",
    continuityRule: "Estética sobria tipo documental con grano fino, B-roll verificado y tipografía limpia.",
  },
  "motion-graphics": {
    id: "motion-graphics",
    label: "Motion Graphics",
    colorGrade: "science_cool",
    subtitleStyle: "kinetic",
    defaultEffect: "grid_pulse",
    defaultTransition: "slide_left",
    thumbnailStyle: "science",
    continuityRule: "Tarjetas de datos, contadores tabular-nums, iconografía clara y ritmo energético.",
  },
  "whiteboard-animation": {
    id: "whiteboard-animation",
    label: "Pizarra / Whiteboard",
    colorGrade: "warm_story",
    subtitleStyle: "minimalist",
    defaultEffect: "none",
    defaultTransition: "fade",
    thumbnailStyle: "educational",
    continuityRule: "Marco papel crema con estética didáctica de trazo limpio y diagramas.",
  },
  "anime-inspired-original": {
    id: "anime-inspired-original",
    label: "Anime original",
    colorGrade: "cinematic_teal_orange",
    subtitleStyle: "kinetic",
    defaultEffect: "speed_lines",
    defaultTransition: "flash_white",
    thumbnailStyle: "viral",
    continuityRule: "Encuadres dinámicos, líneas de velocidad en clímax y contraste cromático expresivo.",
  },
  "comic-animation": {
    id: "comic-animation",
    label: "Cómic animado",
    colorGrade: "noir_suspense",
    subtitleStyle: "viral_yellow",
    defaultEffect: "film_grain",
    defaultTransition: "hard_cut",
    thumbnailStyle: "editorial",
    continuityRule: "Viñeta marcada, textura halftone sutil y cortes secos tipo panel de historieta.",
  },
  "educational-illustration": {
    id: "educational-illustration",
    label: "Ilustración educativa",
    colorGrade: "neutral",
    subtitleStyle: "minimalist",
    defaultEffect: "grid_pulse",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "educational",
    continuityRule: "Esquemas por etapas, paleta accesible y foco absoluto en la comprensión.",
  },
  minimalist: {
    id: "minimalist",
    label: "Minimalista",
    colorGrade: "neutral",
    subtitleStyle: "minimalist",
    defaultEffect: "none",
    defaultTransition: "fade",
    thumbnailStyle: "minimalist",
    continuityRule: "Espacio limpio, pocos elementos simultáneos y tipografía protagonista.",
  },
  "mixed-media": {
    id: "mixed-media",
    label: "Mixed Media",
    colorGrade: "documentary_clean",
    subtitleStyle: "podcast",
    defaultEffect: "film_grain",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "editorial",
    continuityRule: "Mezcla controlada de recursos gráficos, mundos 3D, personaje y fotografías libres.",
  },
  // 10 estilos de animación dibujados 100% en código ($0)
  "soft-clay-3d": {
    id: "soft-clay-3d",
    label: "Soft Clay 3D (Plastilina)",
    colorGrade: "warm_story",
    subtitleStyle: "minimalist",
    defaultEffect: "bloom",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "3d_illustration",
    continuityRule: "Iluminación mate suave tipo plastilina/claymation con sombras redondeadas y paleta pastel cálida.",
  },
  "flat-cartoon": {
    id: "flat-cartoon",
    label: "Flat Cartoon",
    colorGrade: "neutral",
    subtitleStyle: "viral_yellow",
    defaultEffect: "none",
    defaultTransition: "slide_left",
    thumbnailStyle: "viral",
    continuityRule: "Vectores limpios sin degradados sucios, colores sólidos vibrantes y contorno geométrico.",
  },
  blueprint: {
    id: "blueprint",
    label: "Blueprint (Plano técnico)",
    colorGrade: "science_cool",
    subtitleStyle: "neon_cyan",
    defaultEffect: "grid_pulse",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "science",
    continuityRule: "Estética cianotipo de ingeniería con cuadrícula milimétrica, líneas técnicas y marcas de registro.",
  },
  "riso-print": {
    id: "riso-print",
    label: "Riso Print (Risografía)",
    colorGrade: "warm_story",
    subtitleStyle: "editorial_clean",
    defaultEffect: "film_grain",
    defaultTransition: "hard_cut",
    thumbnailStyle: "editorial",
    continuityRule: "Doble pasada de tinta coral/cian con trama halftone visible y ligero desregistro artesanal.",
  },
  "pixel-16bit": {
    id: "pixel-16bit",
    label: "16-bit Pixel (Retro)",
    colorGrade: "cinematic_teal_orange",
    subtitleStyle: "kinetic",
    defaultEffect: "grid_pulse",
    defaultTransition: "hard_cut",
    thumbnailStyle: "viral",
    continuityRule: "Estética retro 16-bit con scanlines CRT suaves, rejilla de píxeles y paleta saturada.",
  },
  "ink-silhouette": {
    id: "ink-silhouette",
    label: "Ink Silhouette (Tinta)",
    colorGrade: "noir_suspense",
    subtitleStyle: "cinematic_glow",
    defaultEffect: "atmospheric_fog",
    defaultTransition: "cross_dissolve",
    thumbnailStyle: "cinematic",
    continuityRule: "Alto contraste de tinta sumi-e / sombras chinescas con textura de papel y atmósfera tensa.",
  },
  "rubber-hose": {
    id: "rubber-hose",
    label: "Rubber Hose (1930s)",
    colorGrade: "warm_story",
    subtitleStyle: "editorial_clean",
    defaultEffect: "film_grain",
    defaultTransition: "flash_white",
    thumbnailStyle: "editorial",
    continuityRule: "Animación clásica en sepia con parpadeo de proyector antiguo, viñeta circular y grano vintage.",
  },
  ascii: {
    id: "ascii",
    label: "ASCII (Terminal)",
    colorGrade: "science_cool",
    subtitleStyle: "neon_cyan",
    defaultEffect: "grid_pulse",
    defaultTransition: "hard_cut",
    thumbnailStyle: "science",
    continuityRule: "Estética de fósforo verde sobre negro con matriz tipográfica monospace y scanlines de terminal.",
  },
  "cardboard-cutout": {
    id: "cardboard-cutout",
    label: "Cardboard Cutout (Cartón)",
    colorGrade: "warm_story",
    subtitleStyle: "viral_yellow",
    defaultEffect: "floating_particles",
    defaultTransition: "slide_left",
    thumbnailStyle: "educational",
    continuityRule: "Capas con textura de cartón kraft corrugado, sombra de recorte y profundidad tipo diorama escolar.",
  },
  "low-poly-90s": {
    id: "low-poly-90s",
    label: "90s Low Poly",
    colorGrade: "cinematic_teal_orange",
    subtitleStyle: "kinetic",
    defaultEffect: "floating_particles",
    defaultTransition: "zoom_in",
    thumbnailStyle: "3d_illustration",
    continuityRule: "Malla triangular facetada tipo 3D de los 90 con colores planos vibrantes y atmósfera nostálgica.",
  },
};

const VISUAL_STYLE_ALIASES = {
  "cinematic-3d": "3d-animation",
  "3d": "3d-animation",
  "2d": "2d-animation",
  "2.5d": "2.5d-animation",
  cartoon: "storytime-cartoon",
  caricatura: "storytime-cartoon",
  comic: "comic-animation",
  anime: "anime-inspired-original",
  whiteboard: "whiteboard-animation",
  pizarra: "whiteboard-animation",
  documental: "realistic-documentary",
  minimal: "minimalist",
  soft_clay_3d: "soft-clay-3d",
  clay: "soft-clay-3d",
  plastilina: "soft-clay-3d",
  flat_cartoon: "flat-cartoon",
  flat: "flat-cartoon",
  plano: "blueprint",
  cianotipo: "blueprint",
  riso_print: "riso-print",
  risografia: "riso-print",
  pixel_16bit: "pixel-16bit",
  "16-bit": "pixel-16bit",
  pixel: "pixel-16bit",
  ink_silhouette: "ink-silhouette",
  tinta: "ink-silhouette",
  silueta: "ink-silhouette",
  rubber_hose: "rubber-hose",
  vintage: "rubber-hose",
  terminal: "ascii",
  cardboard_cutout: "cardboard-cutout",
  carton: "cardboard-cutout",
  low_poly_90s: "low-poly-90s",
  lowpoly: "low-poly-90s",
  "low-poly": "low-poly-90s",
};

export const DISTRIBUTION_PRESETS = {
  "youtube-shorts": { id: "youtube-shorts", label: "YouTube Shorts", aspectRatio: "9:16", width: 1080, height: 1920, thumbnailFormat: "1080x1920" },
  "youtube-long": { id: "youtube-long", label: "YouTube Video Largo", aspectRatio: "16:9", width: 1920, height: 1080, thumbnailFormat: "1280x720" },
  tiktok: { id: "tiktok", label: "TikTok", aspectRatio: "9:16", width: 1080, height: 1920, thumbnailFormat: "1080x1920" },
  "instagram-reels": { id: "instagram-reels", label: "Instagram Reels", aspectRatio: "9:16", width: 1080, height: 1920, thumbnailFormat: "1080x1920" },
  "instagram-post": { id: "instagram-post", label: "Instagram Publicación", aspectRatio: "1:1", width: 1080, height: 1080, thumbnailFormat: "1080x1080" },
  "facebook-reels": { id: "facebook-reels", label: "Facebook Reels", aspectRatio: "9:16", width: 1080, height: 1920, thumbnailFormat: "1080x1920" },
  "facebook-video": { id: "facebook-video", label: "Facebook Video", aspectRatio: "16:9", width: 1920, height: 1080, thumbnailFormat: "1280x720" },
};

export function normalizeVisualStyle(raw) {
  const key = String(raw || "").trim().toLowerCase();
  if (VISUAL_STYLES[key]) return key;
  if (VISUAL_STYLE_ALIASES[key]) return VISUAL_STYLE_ALIASES[key];
  return null;
}

export function normalizeContentType(raw) {
  const key = String(raw || "").trim().toLowerCase();
  if (CONTENT_TYPES[key]) return key;
  if (key === "long" || key === "historia-larga") return "story-long";
  if (key === "historia") return "story";
  if (key === "documental") return "documentary";
  if (key === "documental-largo") return "documentary-long";
  if (key === "educativo") return "educational";
  if (key === "explicativo") return "explainer";
  if (key === "misterio" || key === "terror") return "mystery";
  if (key === "curiosidades") return "facts";
  if (key === "noticias") return "news";
  if (key === "cinematografico") return "cinematic";
  if (key === "short_extendido" || key === "short-long") return "short-extendido";
  return null;
}

export function parseDurationToSeconds(raw) {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return null;
  const combo = s.match(/^(\d+)\s*m(?:in(?:utos?)?)?\s*(\d+)\s*s?$/);
  if (combo) return Number(combo[1]) * 60 + Number(combo[2]);
  const mins = s.match(/^(\d+(?:\.\d+)?)\s*(?:m|min|minutos?)$/);
  if (mins) return Math.round(Number(mins[1]) * 60);
  const secs = s.match(/^(\d+(?:\.\d+)?)\s*(?:s|seg|segundos?)$/);
  if (secs) return Math.round(Number(secs[1]));
  if (/^\d+$/.test(s)) return Number(s);
  return null;
}

export function inferContentTypeFromTopic(topic) {
  const t = String(topic || "").toLowerCase();
  if (/podcast|entrevista|conversaci[oó]n|charla/.test(t)) return "podcast";
  if (/noticia|actualidad|hoy|última hora|breaking/.test(t)) return "news";
  if (/misterio|terror|faro|hospital.*oscuro|desaparici[oó]n|enigma|fantasma/.test(t)) return "mystery";
  if (/documental|origen del|historia de |agujeros negros|cosmos|civilizaci/.test(t)) return "documentary";
  if (/c[oó]mo funciona|aprende|curso|gu[ií]a|inteligencia artificial/.test(t)) return "educational";
  if (/curiosidad|dato|sab[ií]as|top \d/.test(t)) return "facts";
  if (/historia|detective|astronauta|familia|relato|cuento/.test(t)) return "story";
  if (/explica/.test(t)) return "explainer";
  return "short";
}

export function parseNaturalRequest(promptText) {
  const text = String(promptText || "").trim();
  const lower = text.toLowerCase();

  let contentType = inferContentTypeFromTopic(lower);
  if (/historia.*larga|de (?:8|9|10|11|12) min/.test(lower) && /historia/.test(lower)) {
    contentType = "story-long";
  } else if (/documental.*largo|de (?:10|12|15|20) min/.test(lower) && /documental/.test(lower)) {
    contentType = "documentary-long";
  } else if (/short.*extendido/.test(lower)) {
    contentType = "short-extendido";
  }

  let durationSec = null;
  const durMin = lower.match(/(\d+)\s*minutos?/);
  const durSec = lower.match(/(\d+)\s*segundos?/);
  if (durMin) durationSec = Number(durMin[1]) * 60;
  else if (durSec) durationSec = Number(durSec[1]);

  let visualStyle = null;
  if (/caricatur|storytime/.test(lower)) visualStyle = "storytime-cartoon";
  else if (/c[oó]mic|viñeta/.test(lower)) visualStyle = "comic-animation";
  else if (/anime/.test(lower)) visualStyle = "anime-inspired-original";
  else if (/pizarra|whiteboard/.test(lower)) visualStyle = "whiteboard-animation";
  else if (/3d|tridimensional/.test(lower)) visualStyle = "3d-animation";
  else if (/2\.5d/.test(lower)) visualStyle = "2.5d-animation";
  else if (/2d/.test(lower)) visualStyle = "2d-animation";
  else if (/motion graphics/.test(lower)) visualStyle = "motion-graphics";
  else if (/minimal/.test(lower)) visualStyle = "minimalist";

  let aspectRatio = null;
  if (/16:9|horizontal|youtube largo/.test(lower)) aspectRatio = "16:9";
  else if (/1:1|cuadrado/.test(lower)) aspectRatio = "1:1";
  else if (/9:16|vertical|tiktok|reels|shorts/.test(lower)) aspectRatio = "9:16";

  let subtitleStyle = null;
  if (/subt[ií]tulos amarillos|amarillo/.test(lower)) subtitleStyle = "viral_yellow";
  else if (/glow|cinem[aá]tico/.test(lower)) subtitleStyle = "cinematic_glow";
  else if (/ne[oó]n|cian/.test(lower)) subtitleStyle = "neon_cyan";
  else if (/editorial/.test(lower)) subtitleStyle = "editorial_clean";
  else if (/podcast/.test(lower)) subtitleStyle = "podcast";
  else if (/minimal/.test(lower)) subtitleStyle = "minimalist";
  else if (/kinetic/.test(lower)) subtitleStyle = "kinetic";

  const multiVoice = /varias voces|di[aá]logos|dos voces|conversaci[oó]n/.test(lower);

  return {
    topic: text,
    contentType,
    durationSec,
    visualStyle,
    aspectRatio,
    subtitleStyle,
    voices: multiVoice
      ? ["es-MX-JorgeNeural", "es-MX-DaliaNeural"]
      : ["es-MX-JorgeNeural"],
  };
}

export function calculateProductionPlan({ contentType, durationSec, aspectRatio = "9:16" }) {
  const ct = CONTENT_TYPES[contentType] || CONTENT_TYPES.short;
  const safeDur = Math.max(30, Math.min(1800, Number(durationSec || ct.defaultSec)));
  const targetWords = Math.round(safeDur * ct.wordsPerSec);
  const sceneCount = Math.max(8, Math.round(safeDur / ct.avgSceneSec));
  const sequencesCount = safeDur >= 480 ? Math.ceil(safeDur / 120) : safeDur >= 180 ? 5 : 4;
  const transitionOverheadSec = Number(((sceneCount * 0.25)).toFixed(1));
  const totalFrames = Math.round(safeDur * 30);
  const usesSegmentedRender = safeDur > 95;
  const segmentCount = usesSegmentedRender ? Math.ceil(totalFrames / 1800) : 1;
  // Estimación honesta basada en mediciones reales locales (~2.5-4.5 fps en 1080p)
  const fpsThroughput = aspectRatio === "16:9" ? 2.8 : 3.4;
  const estimatedRenderMinutes = Number((totalFrames / fpsThroughput / 60).toFixed(1));

  return {
    targetDurationSec: safeDur,
    targetWords,
    narrationRate: safeDur <= 90 ? "+6%" : "+4%",
    sceneCount,
    sequencesCount,
    transitionOverheadSec,
    estimatedAssetsCount: Math.max(4, Math.min(sceneCount, Math.round(sceneCount * 0.55))),
    totalFrames,
    usesSegmentedRender,
    segmentCount,
    estimatedRenderMinutes,
    noArtificialFiller: true,
  };
}

export function slugifyTopic(topic) {
  const cleaned = String(topic || "video")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 46);
  return cleaned || "nuevo-video";
}

export function resolveVideoCommand(input = {}) {
  const natural = input.naturalPrompt ? parseNaturalRequest(input.naturalPrompt) : null;
  const topic = String(input.topic || natural?.topic || "").trim();
  if (!topic) {
    throw new Error("Debes indicar un tema o descripción para crear el video.");
  }

  const requestedType = String(input.contentType || natural?.contentType || "auto").trim().toLowerCase();
  const contentType =
    requestedType === "auto" || !requestedType
      ? inferContentTypeFromTopic(topic)
      : normalizeContentType(requestedType) || inferContentTypeFromTopic(topic);
  const ct = CONTENT_TYPES[contentType];

  const durationSec =
    parseDurationToSeconds(input.duration) ??
    natural?.durationSec ??
    ct.defaultSec;

  const visualStyle =
    normalizeVisualStyle(input.visualStyle) ||
    normalizeVisualStyle(natural?.visualStyle) ||
    ct.defaultStyle;
  const vs = VISUAL_STYLES[visualStyle];

  const distributionPreset =
    DISTRIBUTION_PRESETS[input.distribution] ? input.distribution : ct.defaultDistribution;
  const dist = DISTRIBUTION_PRESETS[distributionPreset];

  const rawAspect = String(input.aspectRatio || natural?.aspectRatio || dist.aspectRatio || ct.defaultAspect);
  const aspectRatio = ["9:16", "16:9", "1:1", "custom"].includes(rawAspect)
    ? rawAspect
    : ct.defaultAspect;
  const width =
    aspectRatio === "custom"
      ? Number(input.customWidth || 1080)
      : aspectRatio === "16:9"
        ? 1920
        : 1080;
  const height =
    aspectRatio === "custom"
      ? Number(input.customHeight || 1920)
      : aspectRatio === "16:9"
        ? 1080
        : aspectRatio === "1:1"
          ? 1080
          : 1920;

  const subtitleStyle = input.subtitleStyle || natural?.subtitleStyle || vs.subtitleStyle;
  const voices =
    Array.isArray(input.voices) && input.voices.length > 0
      ? input.voices
      : natural?.voices || ["es-MX-JorgeNeural"];
  const slug = input.slug ? slugifyTopic(input.slug) : slugifyTopic(topic);
  const plan = calculateProductionPlan({ contentType, durationSec, aspectRatio });
  const thumbnailFormat =
    aspectRatio === "16:9" ? "1280x720" : aspectRatio === "1:1" ? "1080x1080" : "1080x1920";

  const commandString =
    `/crear-video "${topic}" --type ${contentType} --duration ${durationSec}s ` +
    `--style ${visualStyle} --aspect ${aspectRatio}`;

  return {
    version: "6.0",
    slug,
    title: String(input.title || topic).slice(0, 120),
    topic,
    contentType,
    contentTypeLabel: ct.label,
    format: durationSec >= 135 ? "long" : "short",
    visualStyle,
    visualStyleLabel: vs.label,
    aspectRatio,
    resolution: { width, height, fps: 30 },
    distributionPreset,
    thumbnailFormat,
    language: String(input.language || "es-MX"),
    voices,
    subtitleStyle,
    colorGrade: vs.colorGrade,
    musicMood: ct.defaultMood,
    category: ct.defaultCategory,
    generateThumbnails: input.generateThumbnails !== false,
    exportQualityCrf: Number(input.exportQualityCrf || 24),
    requiresSourceVerification: ct.requiresSourceVerification,
    showPodcastVisualizer: ct.enableWaveformVisualizer,
    continuityRule: vs.continuityRule,
    workflow: ct.workflow,
    activatedSkills: ct.skills,
    plan,
    commandString,
    createdAt: new Date().toISOString(),
  };
}

export function appendConfigVersion(currentMeta = {}, nextConfig, reason = "update") {
  const history = Array.isArray(currentMeta.config_history)
    ? [...currentMeta.config_history]
    : [];
  const prevVersion = Number(currentMeta.video_config?.config_version || history.length || 0);
  const versioned = {
    ...nextConfig,
    config_version: prevVersion + 1,
  };
  history.push({
    version: versioned.config_version,
    at: new Date().toISOString(),
    reason,
    contentType: versioned.contentType,
    visualStyle: versioned.visualStyle,
    aspectRatio: versioned.aspectRatio,
    targetDurationSec: versioned.plan?.targetDurationSec ?? null,
  });
  return {
    ...currentMeta,
    video_config: versioned,
    config_history: history.slice(-25),
    aspect_ratio: versioned.aspectRatio === "custom" ? "9:16" : versioned.aspectRatio,
    category: versioned.category,
    subtitle_style: versioned.subtitleStyle,
    music_mood: versioned.musicMood,
  };
}
