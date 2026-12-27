#!/usr/bin/env python3
"""QC especializado de animación (Motor Audiovisual 5.0 — Hito 6).

Analiza movimiento real por regiones (3x3), frames congelados, saltos bruscos,
cinemática IK/lip-sync/continuidad (via animationQc.mjs) y genera evidencia
visual comparativa Antes/Después (`before_after_comparison.png`).
"""

from __future__ import annotations

import argparse
import json
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

from qc_video import find_remotion_binary, extract_frame_rgb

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


def analyze_regional_motion(ffmpeg_bin: str, mp4_path: Path, duration_sec: float) -> dict[str, Any]:
    """Mide movimiento real por regiones en una cuadrícula 3x3 sobre 12 muestras."""
    tmp_dir = tempfile.mkdtemp(prefix="iav_anim_qc_")
    frames: list[np.ndarray] = []
    try:
        samples = 12
        for i in range(samples):
            ts = max(0.05, min(max(0.1, duration_sec - 0.1), (i + 0.5) / samples * duration_sec))
            img = extract_frame_rgb(ffmpeg_bin, mp4_path, ts, Path(tmp_dir) / f"r_{i}.png")
            if img is not None:
                frames.append(np.asarray(img.resize((180, 320)), dtype=np.float32))
    finally:
        import shutil
        shutil.rmtree(tmp_dir, ignore_errors=True)

    if len(frames) < 4:
        return {"error": "Muy pocos frames extraídos", "frozenSegments": samples}

    h, w, _ = frames[0].shape
    grid_motion = np.zeros((3, 3), dtype=np.float64)
    seq_diffs: list[float] = []
    frozen_segments = 0
    sharp_jumps = 0

    for i in range(1, len(frames)):
        diff_map = np.mean(np.abs(frames[i] - frames[i - 1]), axis=2)
        mean_diff = float(np.mean(diff_map))
        seq_diffs.append(mean_diff)
        if mean_diff < 1.5:
            frozen_segments += 1
        if mean_diff > 78.0:
            sharp_jumps += 1
        for gy in range(3):
            for gx in range(3):
                y0, y1 = gy * (h // 3), (gy + 1) * (h // 3)
                x0, x1 = gx * (w // 3), (gx + 1) * (w // 3)
                grid_motion[gy, gx] += float(np.mean(diff_map[y0:y1, x0:x1]))

    grid_motion /= max(1, len(frames) - 1)
    top_bg_motion = float(np.mean(grid_motion[0, :]))
    center_subject_motion = float(grid_motion[1, 1])
    lower_action_motion = float(np.mean(grid_motion[2, :]))
    # Ratio > 1 indica que el sujeto/acción central se mueve más que el fondo superior
    subject_vs_bg_ratio = center_subject_motion / max(0.5, top_bg_motion)

    return {
        "samples": len(frames),
        "avgFrameDiff": round(float(np.mean(seq_diffs)), 2),
        "minFrameDiff": round(float(np.min(seq_diffs)), 2),
        "maxFrameDiff": round(float(np.max(seq_diffs)), 2),
        "frozenSegments": frozen_segments,
        "sharpJumpCount": sharp_jumps,
        "regionMotion": {
            "topBackground": round(top_bg_motion, 2),
            "centerSubject": round(center_subject_motion, 2),
            "lowerAction": round(lower_action_motion, 2),
            "subjectVsBgRatio": round(subject_vs_bg_ratio, 2),
        },
    }


def make_contact_sheet_12(ffmpeg_bin: str, mp4_path: Path, duration_sec: float, out_path: Path) -> bool:
    tmp_dir = tempfile.mkdtemp(prefix="iav_cs5_")
    try:
        tiles: list[tuple[float, Image.Image]] = []
        for i in range(12):
            ts = max(0.05, min(max(0.1, duration_sec - 0.1), (i + 0.5) / 12 * duration_sec))
            img = extract_frame_rgb(ffmpeg_bin, mp4_path, ts, Path(tmp_dir) / f"c_{i}.png")
            if img is not None:
                tiles.append((ts, img.resize((270, 480))))
        if not tiles:
            return False
        sheet = Image.new("RGB", (270 * 4, 480 * 3), (10, 15, 28))
        draw = ImageDraw.Draw(sheet)
        for idx, (ts, tile) in enumerate(tiles):
            x = (idx % 4) * 270
            y = (idx // 4) * 480
            sheet.paste(tile, (x, y))
            draw.rectangle([x + 6, y + 6, x + 78, y + 28], fill=(15, 23, 42))
            draw.text((x + 12, y + 11), f"{ts:04.1f}s", fill=(250, 204, 21))
        sheet.save(out_path)
        return True
    finally:
        import shutil
        shutil.rmtree(tmp_dir, ignore_errors=True)


def make_before_after_comparison(
    ffmpeg_bin: str,
    baseline_mp4: Path,
    v5_mp4: Path,
    duration_sec: float,
    out_path: Path,
) -> bool:
    tmp_dir = tempfile.mkdtemp(prefix="iav_cmp_")
    try:
        fracs = [0.14, 0.36, 0.58, 0.80]
        tw, th = 270, 480
        header_h = 40
        canvas = Image.new("RGB", (tw * 4, (th * 2) + header_h + 10), (11, 18, 32))
        draw = ImageDraw.Draw(canvas)
        draw.text((16, 12), "FILA SUPERIOR: ANTES (v4 Baseline)  |  FILA INFERIOR: DESPUES (v5 Living Engine)", fill=(250, 204, 21))
        for i, frac in enumerate(fracs):
            ts = max(0.2, min(max(0.3, duration_sec - 0.2), duration_sec * frac))
            img_old = extract_frame_rgb(ffmpeg_bin, baseline_mp4, ts, Path(tmp_dir) / f"old_{i}.png")
            img_new = extract_frame_rgb(ffmpeg_bin, v5_mp4, ts, Path(tmp_dir) / f"new_{i}.png")
            x = i * tw
            if img_old is not None:
                canvas.paste(img_old.resize((tw, th)), (x, header_h))
                draw.rectangle([x + 6, header_h + 6, x + 132, header_h + 28], fill=(127, 29, 29))
                draw.text((x + 12, header_h + 11), f"ANTES {ts:04.1f}s", fill=(255, 255, 255))
            if img_new is not None:
                y2 = header_h + th + 10
                canvas.paste(img_new.resize((tw, th)), (x, y2))
                draw.rectangle([x + 6, y2 + 6, x + 146, y2 + 28], fill=(6, 95, 70))
                draw.text((x + 12, y2 + 11), f"v5.0  {ts:04.1f}s", fill=(250, 204, 21))
        canvas.save(out_path)
        return True
    finally:
        import shutil
        shutil.rmtree(tmp_dir, ignore_errors=True)


def run_node_kinematic_qc(slug_dir: Path) -> dict[str, Any]:
    scenes_path = slug_dir / "scenes.json"
    ts_path = slug_dir / "timestamps.json"
    script = (
        "import fs from 'node:fs';"
        "import { runAnimationQc } from './src/lib/validation/animationQc.mjs';"
        f"const scenes = JSON.parse(fs.readFileSync({json.dumps(str(scenes_path))}, 'utf8'));"
        f"const ts = fs.existsSync({json.dumps(str(ts_path))}) ? JSON.parse(fs.readFileSync({json.dumps(str(ts_path))}, 'utf8')) : {{ words: [] }};"
        "const report = runAnimationQc({ scenes, captions: ts.words || [] });"
        "console.log(JSON.stringify(report));"
    )
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=str(PROJECT_ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
        timeout=60,
    )
    if proc.returncode != 0:
        return {"passed": False, "error": proc.stderr.decode("utf-8", errors="replace")[:400]}
    return json.loads(proc.stdout.decode("utf-8", errors="replace"))


def main() -> int:
    parser = argparse.ArgumentParser(description="QC especializado de animación Motor 5.0")
    parser.add_argument("--slug", required=True)
    parser.add_argument("--compare-baseline", default=None)
    args = parser.parse_args()

    slug_dir = PROJECT_ROOT / "public" / "proyectos" / args.slug
    mp4_path = slug_dir / "final.mp4"
    if not mp4_path.is_file():
        print(json.dumps({"passed": False, "error": f"No existe {mp4_path}"}))
        return 2

    ffmpeg_bin = find_remotion_binary("ffmpeg")
    ffprobe_bin = find_remotion_binary("ffprobe")
    if not ffmpeg_bin or not ffprobe_bin:
        print(json.dumps({"passed": False, "error": "No se encontró ffmpeg/ffprobe"}))
        return 2

    duration_sec = probe_duration(ffprobe_bin, mp4_path)
    regional = analyze_regional_motion(ffmpeg_bin, mp4_path, duration_sec)
    kinematic = run_node_kinematic_qc(slug_dir)

    cs_out = slug_dir / "contact_sheet_v5.png"
    make_contact_sheet_12(ffmpeg_bin, mp4_path, duration_sec, cs_out)

    comparison = None
    if args.compare_baseline:
        base_path = Path(args.compare_baseline)
        if not base_path.is_absolute():
            base_path = PROJECT_ROOT / base_path
        if base_path.is_file():
            base_dur = probe_duration(ffprobe_bin, base_path)
            base_regional = analyze_regional_motion(ffmpeg_bin, base_path, base_dur)
            cmp_img = slug_dir / "before_after_comparison.png"
            make_before_after_comparison(ffmpeg_bin, base_path, mp4_path, min(base_dur, duration_sec), cmp_img)
            comparison = {
                "baselineMp4": str(base_path),
                "v5Mp4": str(mp4_path),
                "comparisonImage": str(cmp_img),
                "baselineMotion": base_regional,
                "v5Motion": regional,
                "deltaAvgFrameDiff": round(regional.get("avgFrameDiff", 0) - base_regional.get("avgFrameDiff", 0), 2),
                "deltaCenterSubjectMotion": round(
                    regional.get("regionMotion", {}).get("centerSubject", 0)
                    - base_regional.get("regionMotion", {}).get("centerSubject", 0),
                    2,
                ),
            }
            (slug_dir / "qc_comparison.json").write_text(json.dumps(comparison, indent=2), encoding="utf-8")

    report = {
        "slug": args.slug,
        "durationSec": round(duration_sec, 2),
        "passed": bool(kinematic.get("passed", False)) and regional.get("frozenSegments", 99) == 0,
        "kinematicQc": kinematic,
        "regionalMotion": regional,
        "contactSheetV5": str(cs_out),
        "comparison": comparison,
    }
    (slug_dir / "animation_qc_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["passed"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
