"use client";

import React from "react";
import type { PublishingPackage } from "@/types/factory";

type StudioPackageTabProps = {
  publishingPackage: PublishingPackage | null;
  contactSheetPath: string | null;
  buildingPackage: boolean;
  copiedKey: string | null;
  onBuildPackage: () => void;
  onCopyText: (key: string, text: string) => void;
};

export const StudioPackageTab: React.FC<StudioPackageTabProps> = ({
  publishingPackage,
  contactSheetPath,
  buildingPackage,
  copiedKey,
  onBuildPackage,
  onCopyText,
}) => {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Paquete de publicación manual asistida
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Copia título, descripción y hashtags por plataforma. No sube nada sin tu autorización.
          </p>
        </div>
        <button
          type="button"
          disabled={buildingPackage}
          onClick={onBuildPackage}
          className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {buildingPackage ? "Generando..." : "Generar / Actualizar Paquete"}
        </button>
      </div>

      {!publishingPackage ? (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-12 text-center text-xs text-[var(--text-muted)]">
          Aún no se ha generado el paquete de publicación ni la miniatura. Haz clic en el botón superior para crearlos.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            {publishingPackage.thumbnailPath ? (
              <img
                src={publishingPackage.thumbnailPath}
                alt="Miniatura del video"
                className="h-28 w-auto rounded-lg border border-[var(--border-strong)] object-cover"
              />
            ) : null}
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={publishingPackage.videoPath}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 font-medium hover:border-zinc-500"
              >
                MP4 ({publishingPackage.videoPath})
              </a>
              {publishingPackage.subtitlesSrtPath ? (
                <a
                  href={publishingPackage.subtitlesSrtPath}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 font-medium hover:border-zinc-500"
                >
                  Subtítulos .SRT
                </a>
              ) : null}
            </div>
          </div>

          {contactSheetPath ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Hoja de contacto QC (9 fotogramas reales)
              </h3>
              <img
                src={contactSheetPath}
                alt="Hoja de contacto QC"
                className="w-full max-w-xl rounded-lg border border-[var(--border-subtle)]"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(["tiktok", "youtube", "instagram", "facebook"] as const).map(
              (plat) => {
                const variant = publishingPackage.platforms[plat];
                if (!variant) return null;
                const copyBody = `${variant.description}\n\n${variant.hashtags.join(" ")}`.trim();
                return (
                  <div
                    key={plat}
                    className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                        {plat}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        Formato sugerido: {variant.recommendedFormat}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {variant.title}
                    </p>
                    <p className="whitespace-pre-line text-xs text-[var(--text-secondary)]">
                      {variant.description}
                    </p>
                    <p className="text-[11px] text-sky-300">
                      {variant.hashtags.join(" ")}
                    </p>
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onCopyText(`${plat}-title`, variant.title)}
                        className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium hover:border-zinc-500"
                      >
                        {copiedKey === `${plat}-title` ? "Título copiado" : "Copiar título"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopyText(`${plat}-body`, copyBody)}
                        className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium hover:border-zinc-500"
                      >
                        {copiedKey === `${plat}-body` ? "Descripción copiada" : "Copiar descripción"}
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </>
      )}
    </div>
  );
};
