/**
 * 7.0 — Provider Abstraction Registry (7 dominios intercambiables, fallback automático a $0).
 * Distingue explícitamente entre `generationType: "procedural"` y `"ai_model"`,
 * y entre `implementationStatus: "implemented_local" | "local_service_optional" | "adapter_ready_requires_key"`.
 * No simula respuestas de APIs pagadas ni ejecuta gastos externos sin autorización.
 */

/**
 * @typedef {Object} ProviderSpec
 * @property {string} id
 * @property {"image" | "video" | "animation" | "models_3d" | "voice" | "sound" | "music" | "sfx"} domain
 * @property {string} label
 * @property {boolean} isLocalFree
 * @property {"procedural" | "ai_model"} generationType
 * @property {"implemented_local" | "local_service_optional" | "adapter_ready_requires_key"} implementationStatus
 * @property {boolean} requiresPaidKey
 * @property {number} unitCostUsd
 * @property {string} unitLabel
 * @property {string[]} requiredEnvAny
 * @property {string} commercialLicense
 */

/** @type {Record<string, ProviderSpec[]>} */
export const PROVIDER_CATALOG = {
  image: [
    { id: "procedural-local", domain: "image", label: "Procedural SVG/Canvas Local", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "image", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "comfyui-local", domain: "image", label: "ComfyUI Local Server (GPU)", isLocalFree: true, generationType: "ai_model", implementationStatus: "local_service_optional", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "image", requiredEnvAny: ["COMFYUI_BASE_URL"], commercialLicense: "GPL-3.0 / Model-Check" },
    { id: "stable-diffusion-local", domain: "image", label: "Stable Diffusion Local WebUI", isLocalFree: true, generationType: "ai_model", implementationStatus: "local_service_optional", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "image", requiredEnvAny: ["SD_LOCAL_URL"], commercialLicense: "OpenRAIL / Model-Check" },
    { id: "huggingface-inference", domain: "image", label: "Hugging Face Inference (HF Token)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.002, unitLabel: "image", requiredEnvAny: ["HF_API_TOKEN"], commercialLicense: "Model-Card-Check" },
    { id: "flux-schnell", domain: "image", label: "FLUX.1 [schnell] (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.003, unitLabel: "image", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / API" },
    { id: "gpt-image-1", domain: "image", label: "GPT Image 1 (OpenAI API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.04, unitLabel: "image", requiredEnvAny: ["OPENAI_API_KEY"], commercialLicense: "OpenAI-API-Terms" },
    { id: "ideogram-3", domain: "image", label: "Ideogram 3 (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.06, unitLabel: "image", requiredEnvAny: ["IDEOGRAM_API_KEY"], commercialLicense: "Commercial-API" },
  ],
  video: [
    { id: "remotion-3d-local", domain: "video", label: "Remotion + Three.js 3D Local", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "second", requiredEnvAny: [], commercialLicense: "MIT-Local" },
    { id: "ltx-video", domain: "video", label: "LTX-Video (API / Local GPU)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.05, unitLabel: "second", requiredEnvAny: ["FAL_KEY", "LTX_API_KEY"], commercialLicense: "Apache-2.0 / API" },
    { id: "kling", domain: "video", label: "Kling Video (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.1, unitLabel: "second", requiredEnvAny: ["KLING_API_KEY"], commercialLicense: "Commercial-API" },
    { id: "runway", domain: "video", label: "Runway Gen-4 (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.12, unitLabel: "second", requiredEnvAny: ["RUNWAY_API_KEY"], commercialLicense: "Commercial-API" },
    { id: "veo", domain: "video", label: "Google Veo (Vertex/API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.25, unitLabel: "second", requiredEnvAny: ["GOOGLE_VEO_API_KEY"], commercialLicense: "Commercial-API" },
    { id: "wan-2.1", domain: "video", label: "Wan 2.1 I2V (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.09, unitLabel: "second", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / API" },
    { id: "hailuo", domain: "video", label: "Hailuo / MiniMax H3 (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.08, unitLabel: "second", requiredEnvAny: ["MINIMAX_API_KEY"], commercialLicense: "Commercial-API" },
  ],
  animation: [
    { id: "modular-fk-local", domain: "animation", label: "ModularActor3D + IK3D + ActionEngine (20 acciones)", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "scene", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "mixamo-gltf-optional", domain: "animation", label: "Clips glTF CC0 Externos (fantasy/opt-in)", isLocalFree: true, generationType: "procedural", implementationStatus: "local_service_optional", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "clip", requiredEnvAny: [], commercialLicense: "CC0" },
  ],
  models_3d: [
    { id: "character-forge-local", domain: "models_3d", label: "AI Character Forge 7.0 + AI World Generator", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "actor", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "blender-headless-optional", domain: "models_3d", label: "Blender CLI Headless (si está instalado)", isLocalFree: true, generationType: "procedural", implementationStatus: "local_service_optional", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "asset", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "tripo-3d-api", domain: "models_3d", label: "Tripo / Meshy 3D (API futura)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.2, unitLabel: "model", requiredEnvAny: ["TRIPO_API_KEY", "MESHY_API_KEY"], commercialLicense: "Commercial-API" },
  ],
  voice: [
    { id: "edge-tts-local", domain: "voice", label: "Edge TTS Local (14 voces ES + fonética)", isLocalFree: true, generationType: "ai_model", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "1k_chars", requiredEnvAny: [], commercialLicense: "Consumer-Endpoint-Check" },
    { id: "kokoro-local", domain: "voice", label: "Kokoro-82M Local (CPU)", isLocalFree: true, generationType: "ai_model", implementationStatus: "local_service_optional", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "1k_chars", requiredEnvAny: ["KOKORO_MODEL_DIR"], commercialLicense: "Apache-2.0" },
    { id: "elevenlabs", domain: "voice", label: "ElevenLabs v4 / Flash v2.5", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.06, unitLabel: "1k_chars", requiredEnvAny: ["ELEVENLABS_API_KEY"], commercialLicense: "Commercial-Paid-Tier" },
  ],
  music: [
    { id: "music-composer-local", domain: "music", label: "Audio Composer 7.0 (6 familias + dinámica)", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "track", requiredEnvAny: [], commercialLicense: "Original-Local" },
    { id: "ace-step-music", domain: "music", label: "ACE-Step Music (API futura)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.04, unitLabel: "track", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / MIT" },
  ],
  sfx: [
    { id: "sfx-synth-local", domain: "sfx", label: "SFX Synth Estéreo 40+ Local / CC0", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "sfx", requiredEnvAny: [], commercialLicense: "CC0 / Original" },
    { id: "elevenlabs-sfx-api", domain: "sfx", label: "ElevenLabs SFX (API futura)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.02, unitLabel: "sfx", requiredEnvAny: ["ELEVENLABS_API_KEY"], commercialLicense: "Commercial-Paid-Tier" },
  ],
  sound: [
    { id: "audio-engine-cc0", domain: "sound", label: "Audio Engine 7.0 + Librería CC0 Local", isLocalFree: true, generationType: "procedural", implementationStatus: "implemented_local", requiresPaidKey: false, unitCostUsd: 0, unitLabel: "track", requiredEnvAny: [], commercialLicense: "CC0 / Original" },
    { id: "ace-step", domain: "sound", label: "ACE-Step Music (Serverless)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.04, unitLabel: "track", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Apache-2.0 / MIT" },
    { id: "elevenlabs-sfx", domain: "sound", label: "ElevenLabs SFX (API)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.02, unitLabel: "sfx", requiredEnvAny: ["ELEVENLABS_API_KEY"], commercialLicense: "Commercial-Paid-Tier" },
    { id: "mmaudio", domain: "sound", label: "MMAudio Video-to-Audio (Serverless)", isLocalFree: false, generationType: "ai_model", implementationStatus: "adapter_ready_requires_key", requiresPaidKey: true, unitCostUsd: 0.03, unitLabel: "clip", requiredEnvAny: ["FAL_KEY", "REPLICATE_API_TOKEN"], commercialLicense: "Verify-Weights" },
  ],
};

/** Devuelve una copia serializable del catálogo completo de proveedores. */
export function getProviderCatalog() {
  return PROVIDER_CATALOG;
}

/**
 * Resuelve el proveedor efectivo respetando claves de entorno, estado real de implementación y presupuesto.
 * @param {string} domain
 * @param {string} [preferredId]
 * @param {{ maxBudgetUsd?: number, env?: Record<string, string | undefined>, estimatedUnits?: number }} [options]
 */
export function resolveProvider(domain, preferredId = "", options = {}) {
  const list = PROVIDER_CATALOG[domain] || [];
  const fallback = list.find((p) => p.implementationStatus === "implemented_local") || list[0];
  const requested = list.find((p) => p.id === preferredId) || fallback;
  const maxBudget = Math.max(0, Number(options.maxBudgetUsd ?? 0));
  const units = Math.max(1, Number(options.estimatedUnits ?? 1));
  const env = options.env || process.env;

  if (requested.isLocalFree) {
    if (requested.implementationStatus === "local_service_optional" && requested.requiredEnvAny.length > 0) {
      const hasLocal = requested.requiredEnvAny.some((k) => Boolean(String(env[k] || "").trim()));
      if (!hasLocal) {
        return {
          provider: fallback,
          requestedId: requested.id,
          usedFallback: true,
          reason: `Servicio local opcional (${requested.requiredEnvAny.join(" o ")}) no configurado; usando ${fallback.id} ($0).`,
          estimatedCostUsd: 0,
        };
      }
    }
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

/** Detecta qué proveedores están realmente disponibles según el entorno actual (sin simular). */
export function detectAvailableProviders(env = process.env) {
  /** @type {Record<string, Array<{ id: string, generationType: string, implementationStatus: string, available: boolean }>>} */
  const summary = {};
  for (const [domain, list] of Object.entries(PROVIDER_CATALOG)) {
    summary[domain] = list.map((p) => ({
      id: p.id,
      generationType: p.generationType,
      implementationStatus: p.implementationStatus,
      available:
        p.implementationStatus === "implemented_local" ||
        (p.requiredEnvAny.length > 0 && p.requiredEnvAny.some((k) => Boolean(String(env[k] || "").trim()))),
    }));
  }
  return summary;
}

/** Distingue cuánto de un plan es procedural vs modelos de IA. */
export function summarizeProviderUsage(resolvedSlots = {}) {
  let proceduralCount = 0;
  let aiModelCount = 0;
  let totalEstimatedUsd = 0;
  for (const slot of Object.values(resolvedSlots)) {
    const p = slot?.provider;
    if (!p) continue;
    if (p.generationType === "ai_model") aiModelCount += 1;
    else proceduralCount += 1;
    totalEstimatedUsd += Number(slot.estimatedCostUsd || 0);
  }
  return {
    proceduralCount,
    aiModelCount,
    totalEstimatedUsd: Number(totalEstimatedUsd.toFixed(4)),
  };
}

/**
 * Estima el costo de producción de un plan según sus proveedores resueltos.
 */
export function estimateVideoCost(plan) {
  const breakdown = [];
  let totalUsd = 0;
  for (const domain of ["image", "video", "animation", "models_3d", "voice", "music", "sfx", "sound"]) {
    const slot = plan[domain];
    if (!slot?.provider) continue;
    const est = Number((Number(slot.provider.unitCostUsd || 0) * Number(slot.units || 0)).toFixed(4));
    totalUsd += est;
    breakdown.push({
      domain,
      providerId: slot.provider.id,
      generationType: slot.provider.generationType,
      implementationStatus: slot.provider.implementationStatus,
      units: Number(slot.units || 0),
      estimatedUsd: est,
    });
  }
  return {
    totalEstimatedUsd: Number(totalUsd.toFixed(4)),
    breakdown,
  };
}
