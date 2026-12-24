#!/usr/bin/env python3
"""Control de calidad audiovisual real (QC) + hoja de contacto 3x3 con ffprobe/ffmpeg/PIL."""

from __future__ import annotations

import argparse
import array
import datetime
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import wave
from fractions import Fraction
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

PROJECT_ROOT = Path(__file__).resolve().parent.parent

FORMAT_DIMS: dict[str, tuple[int, int]] = {
    "9:16": (1080, 1920),
    "16:9": (1920, 1080),
    "1:1": (1080, 1080),
}


def find_remotion_binary(base_name: str) -> str | None:
    remotion_dir = PROJECT_ROOT / "node_modules" / "@remotion"
    if remotion_dir.is_dir():
        for candidate in remotion_dir.glob(f"compositor-*/{base_name}*"):
            if candidate.is_file() and candidate.name.lower() in (
                base_name,
                f"{base_name}.exe",
            ):
                return str(candidate)
    return shutil.which(base_name)


def parse_fps(raw_fps: str | None) -> float | None:
    if not raw_fps:
        return None
    try:
        return float(Fraction(raw_fps))
    except Exception:
        return None


def measure_audio_levels(ffmpeg_bin: str, video_path: Path) -> tuple[float | None, float | None]:
    cmd = [ffmpeg_bin, "-i", str(video_path), "-af", "volumedetect", "-f", "null", "-"]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=90)
    output = proc.stderr.decode("utf-8", errors="replace")
    mean_match = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", output)
    max_match = re.search(r"max_volume:\s*([-\d.]+)\s*dB", output)
    if mean_match and max_match:
        return float(mean_match.group(1)), float(max_match.group(1))

    tmp_wav_path = ""
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_wav_path = tmp.name
        wav_cmd = [
            ffmpeg_bin, "-y", "-v", "error", "-i", str(video_path),
            "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", tmp_wav_path,
        ]
        wav_proc = subprocess.run(wav_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=90)
        if wav_proc.returncode != 0 or not os.path.exists(tmp_wav_path):
            return None, None
        with wave.open(tmp_wav_path, "rb") as wf:
            raw = wf.readframes(wf.getnframes())
    except Exception:
        return None, None
    finally:
        if tmp_wav_path and os.path.exists(tmp_wav_path):
            try:
                os.unlink(tmp_wav_path)
            except OSError:
                pass

    if len(raw) < 2:
        return None, None
    usable = len(raw) - (len(raw) % 2)
    samples = array.array("h")
    samples.frombytes(raw[:usable])
    if len(samples) == 0:
        return None, None
    arr = np.frombuffer(samples, dtype=np.int16).astype(np.float64)
    peak = float(np.max(np.abs(arr)))
    rms = float(np.sqrt(np.mean(arr * arr)))
    max_db = round(20.0 * math.log10(peak / 32768.0), 1) if peak > 0 else -96.0
    mean_db = round(20.0 * math.log10(rms / 32768.0), 1) if rms > 0 else -96.0
    return mean_db, max_db


def sample_frames_and_build_contact_sheet(
    ffmpeg_bin: str,
    video_path: Path,
    duration_sec: float,
    contact_sheet_path: Path,
) -> tuple[bool, bool, float, float]:
    """Extrae 9 frames reales, verifica ausencia de frames negros y variación visual, y arma contact_sheet.png."""
    frames: list[tuple[float, Image.Image]] = []
    tmp_dir = tempfile.mkdtemp(prefix="iavideo_qc_")
    try:
        count = 9
        for i in range(count):
            frac = (i + 0.5) / count
            ts = max(0.05, min(max(0.1, duration_sec - 0.1), duration_sec * frac))
            out_png = Path(tmp_dir) / f"f_{i}.png"
            cmd = [
                ffmpeg_bin, "-y", "-v", "error", "-ss", f"{ts:.3f}",
                "-i", str(video_path), "-frames:v", "1", str(out_png),
            ]
            subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=30)
            if out_png.is_file() and out_png.stat().st_size > 0:
                img = Image.open(out_png).convert("RGB")
                frames.append((ts, img))

        if len(frames) < 3:
            return False, False, 0.0, 0.0

        min_luma = 255.0
        diffs: list[float] = []
        prev_arr: np.ndarray | None = None
        for _, img in frames:
            small = img.resize((180, 320))
            arr = np.asarray(small, dtype=np.float32)
            luma = float(np.mean(arr))
            min_luma = min(min_luma, luma)
            if prev_arr is not None:
                diffs.append(float(np.mean(np.abs(arr - prev_arr))))
            prev_arr = arr

        avg_diff = float(np.mean(diffs)) if diffs else 0.0
        no_black = min_luma >= 8.0
        has_variation = avg_diff >= 4.0

        # Armar hoja de contacto 3x3
        first_w, first_h = frames[0][1].size
        tile_w = 320
        tile_h = max(180, round(tile_w * (first_h / max(1, first_w))))
        cols, rows = 3, 3
        sheet = Image.new("RGB", (cols * tile_w, rows * tile_h), (15, 23, 42))
        draw = ImageDraw.Draw(sheet)

        for idx, (ts, img) in enumerate(frames[:9]):
            r = idx // cols
            c = idx % cols
            thumb = img.resize((tile_w, tile_h))
            x0, y0 = c * tile_w, r * tile_h
            sheet.paste(thumb, (x0, y0))
            mm = int(ts // 60)
            ss = int(ts % 60)
            label = f"{mm:02d}:{ss:02d}"
            draw.rectangle([x0 + 8, y0 + 8, x0 + 78, y0 + 34], fill=(15, 23, 42))
            draw.text((x0 + 16, y0 + 14), label, fill=(250, 204, 21))

        sheet.save(contact_sheet_path)
        return no_black, has_variation, round(min_luma, 1), round(avg_diff, 1)
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Ejecuta QC audiovisual real con ffprobe/ffmpeg/PIL.")
    parser.add_argument("--slug", required=True, help="Slug del proyecto.")
    parser.add_argument(
        "--aspect-ratio",
        default="9:16",
        choices=["9:16", "16:9", "1:1"],
        help="Formato esperado del video.",
    )
    parser.add_argument("--video-path", help="Ruta alternativa al MP4 (opcional).")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    project_dir = PROJECT_ROOT / "public" / "proyectos" / args.slug
    video_path = Path(args.video_path).resolve() if args.video_path else (project_dir / "final.mp4")
    timestamps_path = project_dir / "timestamps.json"
    audio_source_path = project_dir / "audio.mp3"
    audio_report_path = project_dir / "audio_report.json"
    contact_sheet_path = project_dir / "contact_sheet.png"
    report_path = project_dir / "qc_report.json"

    checks: list[dict[str, Any]] = []
    expected_w, expected_h = FORMAT_DIMS[args.aspect_ratio]

    exists_ok = video_path.is_file() and video_path.stat().st_size > 0
    checks.append(
        {
            "name": "file_exists_non_empty",
            "passed": exists_ok,
            "detail": f"{video_path.stat().st_size} bytes" if exists_ok else f"No encontrado: {video_path}",
        }
    )

    ffprobe_meta: dict[str, Any] = {
        "codec": None,
        "width": None,
        "height": None,
        "fps": None,
        "durationSec": None,
        "audioCodec": None,
        "meanVolumeDb": None,
        "maxVolumeDb": None,
    }
    visual_meta: dict[str, Any] = {
        "contactSheetPath": None,
        "minFrameLuma": None,
        "avgFrameDiff": None,
    }

    if exists_ok:
        ffprobe_bin = find_remotion_binary("ffprobe")
        ffmpeg_bin = find_remotion_binary("ffmpeg")
        if not ffprobe_bin:
            checks.append({"name": "ffprobe_available", "passed": False, "detail": "ffprobe no encontrado"})
        else:
            probe_cmd = [
                ffprobe_bin, "-v", "quiet", "-print_format", "json",
                "-show_format", "-show_streams", str(video_path),
            ]
            proc = subprocess.run(probe_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=60)
            if proc.returncode != 0:
                checks.append(
                    {
                        "name": "ffprobe_valid_container",
                        "passed": False,
                        "detail": proc.stderr.decode("utf-8", errors="replace").strip() or "ffprobe falló",
                    }
                )
            else:
                data = json.loads(proc.stdout.decode("utf-8", errors="replace"))
                streams = data.get("streams", [])
                fmt = data.get("format", {})
                v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
                a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

                duration_sec = float(fmt["duration"]) if fmt.get("duration") else None
                ffprobe_meta["durationSec"] = round(duration_sec, 3) if duration_sec is not None else None

                if v_stream:
                    codec = v_stream.get("codec_name")
                    width = int(v_stream.get("width", 0))
                    height = int(v_stream.get("height", 0))
                    fps = parse_fps(v_stream.get("r_frame_rate") or v_stream.get("avg_frame_rate"))
                    ffprobe_meta.update(
                        {"codec": codec, "width": width, "height": height, "fps": round(fps, 2) if fps is not None else None}
                    )
                    checks.append({"name": "video_stream_present", "passed": codec in ("h264", "avc1"), "detail": f"codec={codec}"})
                    checks.append(
                        {"name": "dimensions_match", "passed": width == expected_w and height == expected_h, "detail": f"{width}x{height} (esperado {expected_w}x{expected_h})"}
                    )
                    checks.append(
                        {"name": "fps_match", "passed": fps is not None and abs(fps - 30.0) <= 0.15, "detail": f"{ffprobe_meta['fps']} fps (esperado 30)"}
                    )
                else:
                    checks.append({"name": "video_stream_present", "passed": False, "detail": "Sin stream de video"})

                if audio_source_path.is_file():
                    checks.append(
                        {"name": "audio_stream_present", "passed": a_stream is not None, "detail": f"codec={a_stream.get('codec_name')}" if a_stream else "Falta stream de audio"}
                    )
                if a_stream:
                    ffprobe_meta["audioCodec"] = a_stream.get("codec_name")
                    if ffmpeg_bin:
                        mean_db, max_db = measure_audio_levels(ffmpeg_bin, video_path)
                        ffprobe_meta["meanVolumeDb"] = mean_db
                        ffprobe_meta["maxVolumeDb"] = max_db
                        levels_ok = (
                            mean_db is not None and max_db is not None and mean_db > -60.0 and max_db <= 0.5
                        )
                        checks.append({"name": "audio_levels_healthy", "passed": levels_ok, "detail": f"mean={mean_db} dB, max={max_db} dB"})

                if audio_report_path.is_file():
                    a_rep = json.loads(audio_report_path.read_text(encoding="utf-8"))
                    checks.append(
                        {
                            "name": "audio_mix_verified",
                            "passed": bool(a_rep.get("passed")),
                            "detail": f"mood={a_rep.get('musicMood')}, music={a_rep.get('musicRmsDb')} dB, sfx={a_rep.get('sfxCount')}",
                        }
                    )

                if ffmpeg_bin and duration_sec and duration_sec > 0.5:
                    no_black, has_var, min_luma, avg_diff = sample_frames_and_build_contact_sheet(
                        ffmpeg_bin, video_path, duration_sec, contact_sheet_path
                    )
                    visual_meta["minFrameLuma"] = min_luma
                    visual_meta["avgFrameDiff"] = avg_diff
                    if contact_sheet_path.is_file():
                        visual_meta["contactSheetPath"] = f"/proyectos/{args.slug}/contact_sheet.png"
                    checks.append({"name": "no_black_frames", "passed": no_black, "detail": f"min_luma={min_luma}"})
                    checks.append({"name": "visual_variation", "passed": has_var, "detail": f"avg_frame_diff={avg_diff}"})

                if timestamps_path.is_file():
                    ts_data = json.loads(timestamps_path.read_text(encoding="utf-8"))
                    expected_sec = float(ts_data.get("durationMs", 0)) / 1000.0
                    if duration_sec is not None and expected_sec > 0:
                        diff = abs(duration_sec - expected_sec)
                        checks.append(
                            {"name": "duration_aligned", "passed": diff <= 2.5, "detail": f"video={duration_sec:.2f}s, audio={expected_sec:.2f}s (diff={diff:.2f}s)"}
                        )
                    words = ts_data.get("words", [])
                    monotonic = True
                    prev_start = -1
                    for w in words:
                        s = int(w.get("startMs", -1))
                        e = int(w.get("endMs", -1))
                        if s < 0 or e <= s or s < prev_start:
                            monotonic = False
                            break
                        prev_start = s
                    checks.append({"name": "subtitles_monotonic", "passed": monotonic and len(words) > 0, "detail": f"{len(words)} palabras validadas"})

    passed = len(checks) > 0 and all(c["passed"] for c in checks)
    report = {
        "slug": args.slug,
        "videoPath": f"/proyectos/{args.slug}/{video_path.name}",
        "aspectRatio": args.aspect_ratio,
        "checkedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "passed": passed,
        "ffprobe": ffprobe_meta,
        "visual": visual_meta,
        "checks": checks,
    }

    project_dir.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if passed else 2


if __name__ == "__main__":
    raise SystemExit(main())
