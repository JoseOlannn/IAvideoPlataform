"use client";

import React from "react";
import type { ProjectRecord } from "@/types/video";

type StudioAssetsTabProps = {
  project: ProjectRecord;
};

type ManifestAsset = {
  id?: string;
  kind?: string;
  source?: string;
  license?: string;
  attribution_text?: string;
  resolution?: string;
};

export const StudioAssetsTab: React.FC<StudioAssetsTabProps> = ({ project }) => {
  const manifest = project.metadata_json?.asset_manifest as
    | { assets?: ManifestAsset[]; generatedAt?: string }
    | undefined;
  const assets = Array.isArray(manifest?.assets) ? manifest.assets : [];

  return (
    <div className="flex flex-col gap-3 text-xs">
      <div>
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          Recursos Visuales y Procedencia ({assets.length})
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Registro de licencias verificadas (procedural propio, NASA-PD, Wikimedia CC0/CC-BY, edge-tts local).
        </p>
      </div>
      {assets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center text-[var(--text-muted)]">
          Sin manifiesto de assets registrado todavía. Se genera automáticamente al correr <code className="font-mono">produce_video.mjs</code>.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
          <table className="w-full min-w-[520px] text-left text-[11px]">
            <thead className="bg-[var(--bg-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-3 py-2">Asset</th>
                <th className="px-3 py-2">Tipo</th>
                <th className="px-3 py-2">Licencia</th>
                <th className="px-3 py-2">Fuente / Atribución</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
              {assets.map((a, i) => (
                <tr key={a.id || i}>
                  <td className="px-3 py-2 font-mono font-semibold">{a.id || `asset-${i + 1}`}</td>
                  <td className="px-3 py-2">{a.kind || "procedural"}</td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">
                      {a.license || "Own"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-secondary)]">
                    {a.attribution_text || a.source || "Generado localmente"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
