/**
 * 6.0 — Provider Abstraction Registry (7 dominios intercambiables, fallback automático a $0).
 * No simula respuestas de APIs pagadas: si falta la credencial o el presupuesto no alcanza,
 * degrada honestamente al proveedor local gratuito.
 */

/**
 * @typedef {Object} ProviderSpec
 * @property {string} id
 * @property {"image" | "video" | "animation" | "models_3d" | "voice" | "sound" | "music" | "sfx"} domain
 * @property {string} label
 * @property {boolean} isLocalFree
 * @property {number} unitCostUsd
 * @property {string} unitLabel
 * @property {string[]} requiredEnvAny
 * @property {string} commercialLicense
 */

/** @type {Record<string, ProviderSpec[]>} */
export const PROVIDER_CATALOG = {
  image: [
    { id: "procedural-local", domain: "image", label: "Procedural SVG/Canvas Local", isLocalFree: true, unitCostUsd: 0, unitLabel: "image", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "flux-schnell", domain: "image", label: "FLUX.1 [schnell] (API)", isLocalFree: false, unitCostUsd: 0.003, unitLabel: "image", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / API" },
    { id: "gpt-image-1", domain: "image", label: "GPT Image 1 (OpenAI API)", isLocalFree: false, unitCostUsd: 0.04, unitLabel: "image", requiredEnvAny: ["OPENAI_API_KEY"], commercialLicense: "OpenAI-API-Terms" },
    { id: "ideogram-3", domain: "image", label: "Ideogram 3 (API)", isLocalFree: false, unitCostUsd: 0.06, unitLabel: "image", requiredEnvAny: ["IDEOGRAM_API_KEY"], commercialLicense: "Commercial-API" },
  ],
  video: [
    { id: "remotion-3d-local", domain: "video", label: "Remotion + Three.js 3D Local", isLocalFree: true, unitCostUsd: 0, unitLabel: "second", requiredEnvAny: [], commercialLicense: "MIT-Local" },
    { id: "wan-2.1", domain: "video", label: "Wan 2.1 I2V (API)", isLocalFree: false, unitCostUsd: 0.09, unitLabel: "second", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / API" },
    { id: "hailuo", domain: "video", label: "Hailuo / MiniMax H3 (API)", isLocalFree: false, unitCostUsd: 0.08, unitLabel: "second", requiredEnvAny: ["MINIMAX_API_KEY"], commercialLicense: "Commercial-API" },
  ],
  animation: [
    { id: "modular-fk-local", domain: "animation", label: "ModularActor3D + ActionEngine FK Local", isLocalFree: true, unitCostUsd: 0, unitLabel: "scene", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "mixamo-gltf-optional", domain: "animation", label: "Clips glTF CC0 Externos (fantasy/opt-in)", isLocalFree: true, unitCostUsd: 0, unitLabel: "clip", requiredEnvAny: [], commercialLicense: "CC0" },
  ],
  models_3d: [
    { id: "character-forge-local", domain: "models_3d", label: "AI Character Forge 6.0 (Three.js Lathe/UV)", isLocalFree: true, unitCostUsd: 0, unitLabel: "actor", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "blender-headless-optional", domain: "models_3d", label: "Blender CLI Headless (si está instalado)", isLocalFree: true, unitCostUsd: 0, unitLabel: "asset", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "tripo-3d-api", domain: "models_3d", label: "Tripo / Meshy 3D (API futura)", isLocalFree: false, unitCostUsd: 0.2, unitLabel: "model", requiredEnvAny: ["TRIPO_API_KEY", "MESHY_API_KEY"], commercialLicense: "Commercial-API" },
  ],
  voice: [
    { id: "edge-tts-local", domain: "voice", label: "Edge TTS Local (14 voces ES + fonética)", isLocalFree: true, unitCostUsd: 0, unitLabel: "1k_chars", requiredEnvAny: [], commercialLicense: "Consumer-Endpoint-Check" },
    { id: "kokoro-local", domain: "voice", label: "Kokoro-82M Local (CPU)", isLocalFree: true, unitCostUsd: 0, unitLabel: "1k_chars", requiredEnvAny: [], commercialLicense: "Apache-2.0" },
    { id: "elevenlabs", domain: "voice", label: "ElevenLabs v4 / Flash v2.5", isLocalFree: false, unitCostUsd: 0.06, unitLabel: "1k_chars", requiredEnvAny: ["ELEVENLABS_API_KEY"], commercialLicense: "Commercial-Paid-Tier" },
  ],
  music: [
    { id: "music-composer-local", domain: "music", label: "Audio Composer Modal/Genre Procedural Local", isLocalFree: true, unitCostUsd: 0, unitLabel: "track", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "ace-step-music", domain: "music", label: "ACE-Step Music (API futura)", isLocalFree: false, unitCostUsd: 0.04, unitLabel: "track", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / MIT" },
  ],
  sfx: [
    { id: "sfx-synth-local", domain: "sfx", label: "SFX Synth Estéreo 40+ Local / CC0", isLocalFree: true, unitCostUsd: 0, unitLabel: "sfx", requiredEnvAny: [], commercialLicense: "CC0 / Original" },
    { id: "elevenlabs-sfx-api", domain: "sfx", label: "ElevenLabs SFX (API futura)", isLocalFree: false, unitCostUsd: 0.02, unitLabel: "sfx", requiredEnvAny: ["ELEVENLABS_API_KEY"], commercialLicense: "Commercial-Paid-Tier" },
  ],
  sound: [
    { id: "audio-engine-cc0", domain: "sound", label: "Audio Engine 2.0 + Librería CC0 Local", isLocalFree: true, unitCostUsd: 0, unitLabel: "track", requiredEnvAny: [], commercialLicense: "CC0 / Original" },
    { id: "ace-step", domain: "sound", label: "ACE-Step Music (Serverless)", isLocalFree: false, unitCostUsd: 0.04, unitLabel: "track", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / MIT" },
    { id: "elevenlabs-sfx", domain: "sound", label: "ElevenLabs SFX (API)", isLocalFree: false, unitCostUsd: 0.02, unitLabel: "sfx", requiredEnvAny: ["ELEVENLABS_API_KEY"], commercialLicense: "Commercial-Paid-Tier" },
    { id: "mmaudio", domain: "sound", label: "MMAudio Video-to-Audio (Serverless)", isLocalFree: false, unitCostUsd: 0.03, unitLabel: "clip", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Verify-Weights" },
  ],
};

/**
 * Devuelve una copia serializable del catálogo completo de proveedores.
 */
export function getProviderCatalog() {
  return PROVIDER_CATALOG;
}

/**
 * Resuelve el proveedor efectivo respetando claves de entorno y presupuesto máximo.
 * @param {"image" | "video" | "voice" | "sound"} domain
 * @param {string} [preferredId]
 * @param {{ maxBudgetUsd?: number, env?: Record<string, string | undefined>, estimatedUnits?: number }} [options]
 */
export function resolveProvider(domain, preferredId = "", options = {}) {
  const list = PROVIDER_CATALOG[domain] || [];
  const fallback = list.find((p) => p.isLocalFree) || list[0];
  const requested = list.find((p) => p.id === preferredId) || fallback;
  const maxBudget = Math.max(0, Number(options.maxBudgetUsd ?? 0));
  const units = Math.max(1, Number(options.estimatedUnits ?? 1));
  const env = options.env || process.env;

  if (requested.isLocalFree) {
    return {
      provider: requested,
      usedFallback: false,
      reason: "local_free_selected",
      estimatedCostUsd: 0,
    };
  }

  const hasKey = requested.requiredEnvAny.some((k) => Boolean(String(env[k] || "").trim()));
  const estCost = Number((requested.unitCostUsd * units).toFixed(4));

  if (!hasKey) {
    return {
      provider: fallback,
      requestedId: requested.id,
      usedFallback: true,
      reason: `Faltan credenciales (${requested.requiredEnvAny.join(" o ")}); degradado a ${fallback.id} ($0).`,
      estimatedCostUsd: 0,
    };
  }

  if (estCost > maxBudget + 1e-9) {
    return {
      provider: fallback,
      requestedId: requested.id,
      usedFallback: true,
      reason: `Costo estimado ($${estCost}) supera maxBudgetUsd ($${maxBudget}); degradado a ${fallback.id} ($0).`,
      estimatedCostUsd: 0,
    };
  }

  return {
    provider: requested,
    usedFallback: false,
    reason: "paid_authorized_within_budget",
    estimatedCostUsd: estCost,
  };
}

/**
 * Estima el costo de producción de un plan según sus proveedores resueltos.
 * @param {{
 *   image?: { provider: ProviderSpec, units: number },
 *   video?: { provider: ProviderSpec, units: number },
 *   voice?: { provider: ProviderSpec, units: number },
 *   sound?: { provider: ProviderSpec, units: number },
 * }} plan
 */
export function estimateVideoCost(plan) {
  /** @type {Array<{ domain: string, providerId: string, units: number, estimatedUsd: number }>} */
  const breakdown = [];
  let totalUsd = 0;
  for (const domain of ["image", "video", "voice", "sound"]) {
    const slot = /** @type {Record<string, any>} */ (plan)[domain];
    if (!slot?.provider) continue;
    const est = Number((Number(slot.provider.unitCostUsd || 0) * Number(slot.units || 0)).toFixed(4));
    totalUsd += est;
    breakdown.push({
      domain,
      providerId: slot.provider.id,
      units: Number(slot.units || 0),
      estimatedUsd: est,
    });
  }
  return {
    totalEstimatedUsd: Number(totalUsd.toFixed(4)),
    breakdown,
  };
}
