#!/usr/bin/env python3
"""Control de calidad audiovisual real (QC) con ffprobe/ffmpeg sobre un MP4 renderizado."""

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
    # 1. Intentar filtro volumedetect (si el ffmpeg instalado lo incluye)
    cmd = [ffmpeg_bin, "-i", str(video_path), "-af", "volumedetect", "-f", "null", "-"]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=90)
    output = proc.stderr.decode("utf-8", errors="replace")
    mean_match = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", output)
    max_match = re.search(r"max_volume:\s*([-\d.]+)\s*dB", output)
    if mean_match and max_match:
        return float(mean_match.group(1)), float(max_match.group(1))

    # 2. Fallback exacto vía WAV mono 16-bit (ffmpeg reducido de Remotion incluye muxer wav)
    tmp_wav_path = ""
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_wav_path = tmp.name

        wav_cmd = [
            ffmpeg_bin,
            "-y",
            "-v",
            "error",
            "-i",
            str(video_path),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "pcm_s16le",
            tmp_wav_path,
        ]
        wav_proc = subprocess.run(
            wav_cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=False,
            timeout=90,
        )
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

    peak = 0
    sum_sq = 0.0
    for s in samples:
        abs_s = -s if s < 0 else s
        if abs_s > peak:
            peak = abs_s
        sum_sq += float(s) * float(s)
    rms = math.sqrt(sum_sq / len(samples))
    max_db = round(20.0 * math.log10(peak / 32768.0), 1) if peak > 0 else -96.0
    mean_db = round(20.0 * math.log10(rms / 32768.0), 1) if rms > 0 else -96.0
    return mean_db, max_db


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Ejecuta QC real con ffprobe y ffmpeg.")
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

    if exists_ok:
        ffprobe_bin = find_remotion_binary("ffprobe")
        ffmpeg_bin = find_remotion_binary("ffmpeg")
        if not ffprobe_bin:
            checks.append({"name": "ffprobe_available", "passed": False, "detail": "ffprobe no encontrado"})
        else:
            probe_cmd = [
                ffprobe_bin,
                "-v",
                "quiet",
                "-print_format",
                "json",
                "-show_format",
                "-show_streams",
                str(video_path),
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
                        {
                            "codec": codec,
                            "width": width,
                            "height": height,
                            "fps": round(fps, 2) if fps is not None else None,
                        }
                    )
                    checks.append(
                        {
                            "name": "video_stream_present",
                            "passed": codec in ("h264", "avc1"),
                            "detail": f"codec={codec}",
                        }
                    )
                    checks.append(
                        {
                            "name": "dimensions_match",
                            "passed": width == expected_w and height == expected_h,
                            "detail": f"{width}x{height} (esperado {expected_w}x{expected_h})",
                        }
                    )
                    checks.append(
                        {
                            "name": "fps_match",
                            "passed": fps is not None and abs(fps - 30.0) <= 0.15,
                            "detail": f"{ffprobe_meta['fps']} fps (esperado 30)",
                        }
                    )
                else:
                    checks.append({"name": "video_stream_present", "passed": False, "detail": "Sin stream de video"})

                if audio_source_path.is_file():
                    checks.append(
                        {
                            "name": "audio_stream_present",
                            "passed": a_stream is not None,
                            "detail": f"codec={a_stream.get('codec_name')}" if a_stream else "Falta stream de audio",
                        }
                    )
                if a_stream:
                    ffprobe_meta["audioCodec"] = a_stream.get("codec_name")
                    if ffmpeg_bin:
                        mean_db, max_db = measure_audio_levels(ffmpeg_bin, video_path)
                        ffprobe_meta["meanVolumeDb"] = mean_db
                        ffprobe_meta["maxVolumeDb"] = max_db
                        levels_ok = (
                            mean_db is not None
                            and max_db is not None
                            and mean_db > -60.0
                            and max_db <= 0.5
                        )
                        checks.append(
                            {
                                "name": "audio_levels_healthy",
                                "passed": levels_ok,
                                "detail": f"mean={mean_db} dB, max={max_db} dB",
                            }
                        )

                if timestamps_path.is_file():
                    ts_data = json.loads(timestamps_path.read_text(encoding="utf-8"))
                    expected_sec = float(ts_data.get("durationMs", 0)) / 1000.0
                    if duration_sec is not None and expected_sec > 0:
                        diff = abs(duration_sec - expected_sec)
                        checks.append(
                            {
                                "name": "duration_aligned",
                                "passed": diff <= 2.5,
                                "detail": f"video={duration_sec:.2f}s, audio={expected_sec:.2f}s (diff={diff:.2f}s)",
                            }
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
                    checks.append(
                        {
                            "name": "subtitles_monotonic",
                            "passed": monotonic and len(words) > 0,
                            "detail": f"{len(words)} palabras validadas",
                        }
                    )

    passed = len(checks) > 0 and all(c["passed"] for c in checks)
    report = {
        "slug": args.slug,
        "videoPath": f"/proyectos/{args.slug}/{video_path.name}",
        "aspectRatio": args.aspect_ratio,
        "checkedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "passed": passed,
        "ffprobe": ffprobe_meta,
        "checks": checks,
    }

    project_dir.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if passed else 2


if __name__ == "__main__":
    raise SystemExit(main())
