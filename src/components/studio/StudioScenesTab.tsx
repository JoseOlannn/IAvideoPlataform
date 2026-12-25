"use client";

import React from "react";
import type {
  BannerStyle,
  CameraMotion,
  CharacterAccessory,
  CharacterExpression,
  CharacterOutfit,
  CharacterPose,
  SceneCharacter,
  SceneEffect,
  SceneRecord,
  SceneTransition,
} from "@/types/video";
import {
  ACCESSORY_OPTIONS,
  BACKGROUND_OPTIONS,
  BANNER_STYLE_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  EFFECT_OPTIONS,
  EXPRESSION_OPTIONS,
  OUTFIT_OPTIONS,
  POSE_OPTIONS,
  TRANSITION_OPTIONS,
} from "../statusConfig";

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

type StudioScenesTabProps = {
  scenes: SceneRecord[];
  selectedSceneIndex: number;
  savingScene: boolean;
  onSelectScene: (index: number) => void;
  onPatchScene: (index: number, patch: Partial<SceneRecord>) => void;
  onPatchCharacter: (
    sceneIndex: number,
    charIndex: number,
    patch: Partial<SceneCharacter>
  ) => void;
  onSaveScene: () => void;
};

export const StudioScenesTab: React.FC<StudioScenesTabProps> = ({
  scenes,
  selectedSceneIndex,
  savingScene,
  onSelectScene,
  onPatchScene,
  onPatchCharacter,
  onSaveScene,
}) => {
  const selectedScene = scenes[selectedSceneIndex] ?? null;

  if (scenes.length === 0 || !selectedScene) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-14 text-center text-sm text-[var(--text-muted)]">
        Este proyecto aún no tiene escenas registradas en Supabase.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {scenes.map((scene, idx) => {
          const isActive = idx === selectedSceneIndex;
          return (
            <button
              key={scene.id ?? `scene-${scene.scene_order}`}
              type="button"
              onClick={() => onSelectScene(idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "border-[var(--border-strong)] bg-[var(--accent)] font-bold text-[var(--accent-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-zinc-600"
              }`}
            >
              <span>#{scene.scene_order + 1}</span>
              <span className="text-[10px] opacity-65">
                {formatMs(scene.start_ms)}
              </span>
              {scene.is_approved ? (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Banner superior
          </label>
          <input
            type="text"
            value={selectedScene.banner_text ?? ""}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                banner_text: e.target.value || null,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            placeholder="Ej. EL SECRETO QUE NADIE TE DICE"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Globo de diálogo
          </label>
          <input
            type="text"
            value={selectedScene.speech_bubble ?? ""}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                speech_bubble: e.target.value || null,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            placeholder="Opcional"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Escenario
          </label>
          <select
            value={selectedScene.background_id}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, { background_id: e.target.value })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {BACKGROUND_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Movimiento de cámara
          </label>
          <select
            value={selectedScene.camera_motion}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                camera_motion: e.target.value as CameraMotion,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {CAMERA_MOTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Inicio (ms)
          </label>
          <input
            type="number"
            min={0}
            step={100}
            value={selectedScene.start_ms}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                start_ms: Number(e.target.value),
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Fin (ms)
          </label>
          <input
            type="number"
            min={100}
            step={100}
            value={selectedScene.end_ms}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, { end_ms: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Transición
          </label>
          <select
            value={selectedScene.transition ?? "fade"}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                transition: e.target.value as SceneTransition,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {TRANSITION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Efecto visual
          </label>
          <select
            value={selectedScene.effect_id ?? "none"}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                effect_id: e.target.value as SceneEffect,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {EFFECT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Estilo de banner
          </label>
          <select
            value={selectedScene.banner_style ?? "default"}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                banner_style: e.target.value as BannerStyle,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {BANNER_STYLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Etiqueta destacada (opcional)
          </label>
          <input
            type="text"
            value={selectedScene.callout_text ?? ""}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                callout_text: e.target.value || null,
              })
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            placeholder="Ej. 1,670 KM/H"
          />
        </div>
      </div>

      {selectedScene.characters_json.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Personajes ({selectedScene.characters_json.length})
          </h3>
          {selectedScene.characters_json.map((char, charIdx) => (
            <div
              key={`${char.id}-${charIdx}`}
              className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 sm:grid-cols-4"
            >
              <div className="col-span-2 flex items-center justify-between sm:col-span-4">
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  {char.id}
                </span>
                <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={Boolean(char.speaking)}
                    onChange={(e) =>
                      onPatchCharacter(selectedSceneIndex, charIdx, {
                        speaking: e.target.checked,
                      })
                    }
                  />
                  Habla
                </label>
              </div>

              <label className="text-[11px] text-[var(--text-secondary)]">
                Emoción
                <select
                  value={char.expression}
                  onChange={(e) =>
                    onPatchCharacter(selectedSceneIndex, charIdx, {
                      expression: e.target.value as CharacterExpression,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                >
                  {EXPRESSION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[11px] text-[var(--text-secondary)]">
                Pose
                <select
                  value={char.pose}
                  onChange={(e) =>
                    onPatchCharacter(selectedSceneIndex, charIdx, {
                      pose: e.target.value as CharacterPose,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                >
                  {POSE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[11px] text-[var(--text-secondary)]">
                Outfit
                <select
                  value={char.outfit}
                  onChange={(e) =>
                    onPatchCharacter(selectedSceneIndex, charIdx, {
                      outfit: e.target.value as CharacterOutfit,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                >
                  {OUTFIT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[11px] text-[var(--text-secondary)]">
                Accesorio
                <select
                  value={char.accessory}
                  onChange={(e) =>
                    onPatchCharacter(selectedSceneIndex, charIdx, {
                      accessory: e.target.value as CharacterAccessory,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                >
                  {ACCESSORY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={selectedScene.is_approved}
            onChange={(e) =>
              onPatchScene(selectedSceneIndex, {
                is_approved: e.target.checked,
              })
            }
          />
          Escena aprobada
        </label>

        <button
          type="button"
          disabled={savingScene}
          onClick={onSaveScene}
          className="rounded-lg bg-[var(--bg-contrast)] px-4 py-2 text-xs font-bold text-[var(--bg-contrast-fg)] hover:opacity-90 disabled:opacity-50"
        >
          {savingScene
            ? "Guardando..."
            : `Guardar escena #${selectedScene.scene_order + 1}`}
        </button>
      </div>
    </div>
  );
};
