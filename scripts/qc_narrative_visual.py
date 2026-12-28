#!/usr/bin/env python3
"""QC Estricto Narrativo-Visual (Hito 4).

Detecta:
- Clon frontal repetido (mismo personaje solo mirando a cámara en >45% de escenas).
- Falta de variedad de personajes, planos (shot_type) y escenarios.
- Composiciones consecutivas duplicadas.
- Falta de acciones narrativas reales o props 3D animados.
- Mutación injustificada de vestuario/apariencia por character.id.
- Objetos 3D flotando (y > 0.05 sin flying=true).
- En píxeles del MP4: similitud del recorte central entre escenas (detecta "mismo muñeco pegado al centro"),
  diversidad de histogramas RGB y colisiones dHash.

Salida: public/proyectos/<slug>/narrative_visual_qc.json
Exit code: 0 si PASS, 2 si FAIL.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from qc_video import compute_dhash64, extract_frame_rgb, find_remotion_binary, hamming_distance_hex

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def probe_duration(ffprobe_bin: str, mp4_path: Path) -> float:
    cmd = [
        ffprobe_bin, "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(mp4_path),
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=30)
    try:
        return float(proc.stdout.decode("utf-8", errors="replace").strip())
    except Exception:
        return 0.0


def is_front_facing_single_clone(scene: dict[str, Any]) -> bool:
    chars = scene.get("characters_json")
    if not isinstance(chars, list) or len(chars) != 1:
        return False
    c = chars[0]
    if not isinstance(c, dict):
        return False
    facing = abs(float(c.get("facing_deg", 0) or 0))
    x = float(c.get("x", 50) if c.get("x") is not None else 50)
    action = str(c.get("action_name") or "")
    centered = 40.0 <= x <= 60.0
    frontal = facing <= 18.0
    passive = (not action) or action in ("idle", "react_shock")
    return centered and frontal and passive and scene.get("shot_type") != "prop_focus"


def audit_scenes_json(scenes: list[dict[str, Any]]) -> tuple[dict[str, Any], list[str], int]:
    defects: list[str] = []
    total = len(scenes)
    if total == 0:
        return {"sceneCount": 0}, ["scenes.json vacío"], 0

    bgs: dict[str, int] = {}
    shots: set[str] = set()
    render_modes: set[str] = set()
    distinct_chars: set[str] = set()
    char_sigs: dict[str, str] = {}
    front_clones = 0
    actions_covered = 0
    costume_mutations = 0
    floating_props = 0
    consecutive_dups = 0
    narration_aligned = 0
    prev_key = ""

    for i, sc in enumerate(scenes):
        bg = str(sc.get("background_id") or "")
        if bg:
            bgs[bg] = bgs.get(bg, 0) + 1
        shot = str(sc.get("shot_type") or "")
        if shot:
            shots.add(shot)
        rm = str(sc.get("render_mode") or "")
        if rm:
            render_modes.add(rm)
        if str(sc.get("narration_excerpt") or "").strip():
            narration_aligned += 1

        if is_front_facing_single_clone(sc):
            front_clones += 1

        s_actions = sc.get("scene_actions") or []
        chars = sc.get("characters_json") or []
        i_props = sc.get("interactive_props_3d") or []
        has_act = (
            any(isinstance(a, dict) and a.get("action") and a.get("action") != "idle" for a in s_actions)
            or any(isinstance(c, dict) and c.get("action_name") and c.get("action_name") != "idle" for c in chars)
            or any(isinstance(p, dict) and p.get("animate") and p.get("animate") != "none" for p in i_props)
            or shot == "prop_focus"
        )
        if has_act:
            actions_covered += 1

        for p in i_props:
            if isinstance(p, dict) and isinstance(p.get("y"), (int, float)) and float(p["y"]) > 0.05 and not p.get("flying"):
                floating_props += 1

        sorted_ids = ",".join(sorted(str(c.get("id") or "") for c in chars if isinstance(c, dict)))
        for c in chars:
            if not isinstance(c, dict) or not c.get("id"):
                continue
            cid = str(c["id"])
            distinct_chars.add(cid)
            if c.get("allow_costume_change"):
                continue
            sig = f"{c.get('outfit','')}|{c.get('hair_style','')}|{c.get('skin_tone','')}|{c.get('gender','')}"
            if cid in char_sigs and char_sigs[cid] != sig:
                costume_mutations += 1
            elif cid not in char_sigs:
                char_sigs[cid] = sig

        comp_key = f"{bg}|{shot}|{sorted_ids}"
        if i > 0 and comp_key == prev_key:
            consecutive_dups += 1
        prev_key = comp_key

    clone_ratio = round(front_clones / total, 3)
    action_ratio = round(actions_covered / total, 3)
    bg_max_share = round(max(bgs.values(), default=0) / total, 3)
    narration_ratio = round(narration_aligned / total, 3)

    if clone_ratio > 0.45:
        defects.append(
            f"Clon frontal excesivo: {round(clone_ratio * 100)}% de escenas repiten un solo personaje mirando a cámara (máx 45%)."
        )
    if total >= 6 and len(shots) < 3:
        defects.append(f"Poca variedad de planos: {len(shots)} (mínimo 3).")
    if total >= 6 and len(bgs) < 3:
        defects.append(f"Poca variedad de escenarios: {len(bgs)} (mínimo 3).")
    if consecutive_dups > 0:
        defects.append(f"{consecutive_dups} composición(es) consecutiva(s) duplicada(s).")
    if action_ratio < 0.85:
        defects.append(
            f"Cobertura de acciones narrativas insuficiente: {round(action_ratio * 100)}% (mínimo 85%)."
        )
    if costume_mutations > 0:
        defects.append(f"{costume_mutations} mutación(es) de vestuario/apariencia injustificada(s).")
    if floating_props > 0:
        defects.append(f"{floating_props} objeto(s) 3D flotando sin flying=true.")

    score = 100
    score -= max(0, int((clone_ratio - 0.15) * 80))
    score -= consecutive_dups * 12
    score -= costume_mutations * 16
    score -= floating_props * 14
    if total >= 6 and len(shots) < 3:
        score -= 18
    if total >= 6 and len(bgs) < 3:
        score -= 18
    if action_ratio < 0.85:
        score -= int((0.85 - action_ratio) * 55)
    if len(distinct_chars) < 2 and total >= 6:
        score -= 14
        defects.append(f"Solo {len(distinct_chars)} personaje visual en todo el video (mínimo recomendado: 2+).")

    score = max(0, min(100, score))
    metrics = {
        "sceneCount": total,
        "frontFacingCloneRatio": clone_ratio,
        "distinctVisualCharacters": len(distinct_chars),
        "shotTypeVariety": len(shots),
        "uniqueBackgrounds": len(bgs),
        "backgroundMaxShare": bg_max_share,
        "renderModesCount": len(render_modes),
        "consecutiveDuplicateCompositions": consecutive_dups,
        "actionCoverageRatio": action_ratio,
        "costumeConsistency": costume_mutations == 0,
        "costumeMutations": costume_mutations,
        "floatingObjectsCount": floating_props,
        "narrationAlignmentRatio": narration_ratio,
    }
    return metrics, defects, score


def audit_mp4_pixels(ffmpeg_bin: str, mp4_path: Path, duration_sec: float) -> dict[str, Any]:
    tmp_dir = tempfile.mkdtemp(prefix="iav_nv_qc_")
    frames: list[Image.Image] = []
    try:
        samples = 9
        for i in range(samples):
            ts = max(0.08, min(max(0.15, duration_sec - 0.1), (i + 0.5) / samples * duration_sec))
            img = extract_frame_rgb(ffmpeg_bin, mp4_path, ts, Path(tmp_dir) / f"f_{i}.png")
            if img is not None:
                frames.append(img.resize((270, 480)))
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

    if len(frames) < 3:
        return {"framesAnalyzed": len(frames), "error": "Muy pocos frames."}

    # 1. Similitud estructural del recorte central entre pares consecutivos/no consecutivos
    center_sims: list[float] = []
    hist_dists: list[float] = []
    hashes: list[str] = []
    for img in frames:
        hashes.append(compute_dhash64(img))

    arrays = [np.asarray(im, dtype=np.float32) for im in frames]
    h, w, _ = arrays[0].shape
    cy0, cy1 = int(h * 0.25), int(h * 0.72)
    cx0, cx1 = int(w * 0.22), int(w * 0.78)
    for i in range(len(arrays)):
        for j in range(i + 1, len(arrays)):
            c_diff = float(np.mean(np.abs(arrays[i][cy0:cy1, cx0:cx1] - arrays[j][cy0:cy1, cx0:cx1])))
            center_sims.append(max(0.0, 1.0 - c_diff / 128.0))
            h1, _ = np.histogram(arrays[i].reshape(-1, 3), bins=16, range=(0, 256), density=True)
            h2, _ = np.histogram(arrays[j].reshape(-1, 3), bins=16, range=(0, 256), density=True)
            hist_dists.append(float(np.sum(np.abs(h1 - h2)) * 0.5))

    phash_dups = 0
    for i in range(len(hashes)):
        for j in range(i + 1, len(hashes)):
            if hamming_distance_hex(hashes[i], hashes[j]) <= 4:
                phash_dups += 1

    return {
        "framesAnalyzed": len(frames),
        "avgCenterCropSimilarity": round(float(np.mean(center_sims)), 3),
        "avgColorHistogramDiversity": round(float(np.mean(hist_dists)), 3),
        "pHashDuplicatePairs": phash_dups,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="QC Estricto Narrativo-Visual")
    parser.add_argument("--slug", required=True)
    parser.add_argument("--skip-mp4", action="store_true")
    args = parser.parse_args()

    proj_dir = PROJECT_ROOT / "public" / "proyectos" / args.slug
    scenes_path = proj_dir / "scenes.json"
    mp4_path = proj_dir / "final.mp4"
    out_path = proj_dir / "narrative_visual_qc.json"

    if not scenes_path.is_file():
        print(f"Falta {scenes_path}", file=sys.stderr)
        sys.exit(2)

    scenes = json.loads(scenes_path.read_text(encoding="utf-8"))
    scene_metrics, defects, scene_score = audit_scenes_json(scenes)

    pixel_metrics: dict[str, Any] = {}
    pixel_penalty = 0
    if not args.skip_mp4 and mp4_path.is_file():
        ffmpeg_bin = find_remotion_binary("ffmpeg")
        ffprobe_bin = find_remotion_binary("ffprobe")
        dur = probe_duration(ffprobe_bin, mp4_path)
        pixel_metrics = audit_mp4_pixels(ffmpeg_bin, mp4_path, dur)
        if pixel_metrics.get("avgCenterCropSimilarity", 0) > 0.80:
            pixel_penalty += 15
            defects.append(
                f"Alta similitud en recorte central ({pixel_metrics['avgCenterCropSimilarity']:.2f}): composición demasiado repetitiva."
            )
        if pixel_metrics.get("pHashDuplicatePairs", 0) >= 3:
            pixel_penalty += 12
            defects.append(
                f"{pixel_metrics['pHashDuplicatePairs']} pares de frames visualmente duplicados (dHash)."
            )

    final_score = max(0, min(100, scene_score - pixel_penalty))
    passed = len(defects) == 0 and final_score >= 70
    report = {
        "version": "narrative-visual-qc-v6",
        "slug": args.slug,
        "passed": passed,
        "score": final_score,
        "metrics": scene_metrics,
        "pixels": pixel_metrics,
        "blockingDefects": defects,
    }
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if passed else 2)


if __name__ == "__main__":
    main()
