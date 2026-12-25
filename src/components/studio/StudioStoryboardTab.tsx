"use client";

import React from "react";
import type { SceneRecord } from "@/types/video";

type StudioStoryboardTabProps = {
  scenes: SceneRecord[];
  onSelectScene: (index: number) => void;
};

export const StudioStoryboardTab: React.FC<StudioStoryboardTabProps> = ({
  scenes,
  onSelectScene,
}) => {
  const ordered = [...scenes].sort((a, b) => a.scene_order - b.scene_order);

  return (
    <div className="flex flex-col gap-3 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          Storyboard y Continuidad ({ordered.length} planos)
        </h2>
        <span className="text-[11px] text-[var(--text-muted)]">Clic para editar escena</span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {ordered.map((sc, idx) => {
          const dur = ((sc.end_ms - sc.start_ms) / 1000).toFixed(1);
          const chars = Array.isArray(sc.characters_json) ? sc.characters_json.length : 0;
          return (
            <button
              key={sc.id || idx}
              type="button"
              onClick={() => onSelectScene(idx)}
              className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left transition-colors hover:border-[var(--accent)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-[var(--accent)]">
                  #{sc.scene_order + 1} · {(sc.start_ms / 1000).toFixed(1)}s–{(sc.end_ms / 1000).toFixed(1)}s ({dur}s)
                </span>
                <span className="rounded bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px]">
                  {sc.shot_type || "medium"}
                </span>
              </div>
              <div className="font-semibold text-[var(--text-primary)]">{sc.background_id}</div>
              {sc.narrative_goal ? (
                <p className="line-clamp-2 text-[11px] text-[var(--text-secondary)]">{sc.narrative_goal}</p>
              ) : null}
              <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] text-[var(--text-muted)]">
                <span>Cám: {sc.camera_motion}</span>
                <span>· Tr: {sc.transition || "fade"}</span>
                <span>· Pers: {chars}</span>
                {sc.banner_text ? <span>· Banner: &quot;{sc.banner_text}&quot;</span> : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
