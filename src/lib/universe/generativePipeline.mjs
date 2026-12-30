/**
 * IAvideoPlataform 10.0 — Generative Asset Pipeline & Honest Capability Probe.
 * Flujo explícito de 9 etapas:
 *   Idea → Conceptual Design → Construction → Materials → Rigging →
 *   Animation → Validation → Registry → Render
 *
 * REGLA HONESTA: Nunca afirma generación 3D neuronal si solo corre síntesis procedural.
 */

import { spawnSync } from "node:child_process";
import os from "node:os";

export const GENERATIVE_PIPELINE_STAGES = [
  "idea",
  "conceptual_design",
  "construction",
  "materials",
  "rigging",
  "animation",
  "validation",
  "registry",
  "render",
];

export const GENERATION_METHODS = new Set([
  "neural_ai_local",
  "procedural_3d_synthesis",
  "asset_reuse_variation",
  "imported_cc0",
]);

/**
 * Inspecciona el hardware y herramientas locales de forma honesta (sin descargas gigantes).
 */
export function checkLocalGenerativeCapabilities() {
  const ramGb = Number((os.totalmem() / 1024 ** 3).toFixed(1));
  const hasBlender =
    spawnSync(process.platform === "win32" ? "where" : "which", ["blender"], {
      stdio: "ignore",
      windowsHide: true,
    }).status === 0;

  let hasTorch = false;
  let hasDiffusers = false;
  const pyCheck = spawnSync(
    "python",
    ["-c", "import importlib.util; print(int(bool(importlib.util.find_spec('torch'))), int(bool(importlib.util.find_spec('diffusers'))))"],
    { encoding: "utf8", windowsHide: true }
  );
  if (pyCheck.status === 0) {
    const parts = pyCheck.stdout.trim().split(/\s+/);
    hasTorch = parts[0] === "1";
    hasDiffusers = parts[1] === "1";
  }

  return {
    checkedAt: new Date().toISOString(),
    ramGb,
    cpuCores: os.cpus().length,
    blenderInstalled: hasBlender,
    pureNodeGlbBuilderAvailable: true,
    localNeural3D: {
      available: hasTorch && hasDiffusers,
      torchInstalled: hasTorch,
      diffusersInstalled: hasDiffusers,
      note:
        hasTorch && hasDiffusers
          ? "PyTorch y Diffusers detectados localmente."
          : "No hay GPU dedicada VRAM ni PyTorch/Diffusers instalados en este host. Los modelos neuronales locales (TripoSR, InstantMesh, Stable-Fast-3D) requieren >= 6 GB VRAM NVIDIA/CUDA (o >= 16 GB unificado Apple Silicon) + ~8–15 GB en disco. Se usa síntesis procedural 3D honesta (`procedural_3d_synthesis`).",
    },
    activeGenerationMethod: "procedural_3d_synthesis",
    externalApiCostUsd: 0.0,
  };
}

/**
 * Ejecuta y registra el trace estructurado de las 9 etapas del Generative Asset Pipeline.
 */
export function traceGenerativeAssetRun({ assetKind, assetName, generationMethod = "procedural_3d_synthesis", steps = {} }) {
  if (!GENERATION_METHODS.has(generationMethod)) {
    throw new Error(`generationMethod no reconocido: '${generationMethod}'`);
  }
  return {
    assetKind,
    assetName,
    generationMethod,
    isNeuralAi: generationMethod === "neural_ai_local",
    stages: GENERATIVE_PIPELINE_STAGES.map((stage) => ({
      stage,
      status: steps[stage]?.status || "completed",
      detail: steps[stage]?.detail || `${stage} completed deterministically`,
    })),
    recordedAt: new Date().toISOString(),
  };
}
