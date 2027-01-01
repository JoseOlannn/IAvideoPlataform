#!/usr/bin/env python3
"""Control de calidad audiovisual real de 7 ejes (0-100) + hoja de contacto 3x3."""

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


def clamp_score(value: float) -> int:
    return max(0, min(100, int(round(value))))


def canonical_project_family(slug: str) -> str:
    """Agrupa revisiones del mismo proyecto (ej. foo-v2-bar / foo-v3-bar / foo-bar -> foo-bar)."""
    s = str(slug or "").strip().lower()
    s = re.sub(r"[-_](?:v|r)\d+(?=[-_]|$)", "", s)
    s = re.sub(r"[-_]{2,}", "-", s).strip("-_")
    return s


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


def extract_frame_rgb(ffmpeg_bin: str, video_path: Path, ts: float, out_png: Path) -> Image.Image | None:
    cmd = [
        ffmpeg_bin, "-y", "-v", "error", "-ss", f"{ts:.3f}",
        "-i", str(video_path), "-frames:v", "1", str(out_png),
    ]
    subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=30)
    if out_png.is_file() and out_png.stat().st_size > 0:
        return Image.open(out_png).convert("RGB")
    return None


def detect_subtitle_pixels(img: Image.Image) -> bool:
    """Detecta texto de alto contraste (amarillo viral, cian neón, rojo kinético o blanco) en la banda segura inferior."""
    arr = np.asarray(img, dtype=np.uint8)
    h, w, _ = arr.shape
    y0 = int(h * 0.64)
    y1 = int(h * 0.94)
    x0 = int(w * 0.08)
    x1 = int(w * 0.92)
    band = arr[y0:y1, x0:x1]
    if band.size == 0:
        return False
    r = band[:, :, 0].astype(np.int16)
    g = band[:, :, 1].astype(np.int16)
    b = band[:, :, 2].astype(np.int16)
    # Píxeles amarillo viral (#FACC15), cian neón (#22D3EE / #06B6D4), rojo kinético (#EF4444) o blanco puro
    yellow_mask = (r > 205) & (g > 175) & (b < 140)
    cyan_mask = (r < 115) & (g > 170) & (b > 200)
    kinetic_red_mask = (r > 195) & (g < 90) & (b < 90)
    white_mask = (r > 235) & (g > 235) & (b > 235)
    # Contorno negro / sombra oscura / fondo azul profundo (p. ej. estilo blueprint)
    dark_mask = (r < 48) & (g < 52) & (b < 72)
    bright_ratio = float(np.mean(yellow_mask | cyan_mask | kinetic_red_mask | white_mask))
    dark_ratio = float(np.mean(dark_mask))
    return (
        (bright_ratio >= 0.008 and dark_ratio >= 0.02)
        or float(np.mean(yellow_mask)) >= 0.006
        or float(np.mean(cyan_mask)) >= 0.005
    )


def compute_dhash64(img: Image.Image) -> str:
    """Hash perceptual dHash de 64 bits (hex 16 chars) para detectar escenas/videos visualmente repetidos."""
    gray = img.convert("L").resize((9, 8))
    arr = np.asarray(gray, dtype=np.int16)
    bits = (arr[:, 1:] > arr[:, :-1]).flatten()
    val = 0
    for b in bits:
        val = (val << 1) | int(bool(b))
    return f"{val:016x}"


def hamming_distance_hex(h1: str, h2: str) -> int:
    try:
        return (int(h1, 16) ^ int(h2, 16)).bit_count()
    except Exception:
        return 64


def detect_zoom_only_pair(a0: np.ndarray, a1: np.ndarray) -> tuple[float, float]:
    """Compara energía de movimiento en región central (actor/objeto) vs borde exterior (fondo).
    Un zoom/paneo uniforme sobre imagen fija produce borde >= centro (ratio <= ~1.05).
    """
    h, w, _ = a0.shape
    diff = np.mean(np.abs(a1 - a0), axis=2)
    cy0, cy1 = int(h * 0.25), int(h * 0.72)
    cx0, cx1 = int(w * 0.22), int(w * 0.78)
    center = float(np.mean(diff[cy0:cy1, cx0:cx1]))
    border_mask = np.ones((h, w), dtype=bool)
    border_mask[cy0:cy1, cx0:cx1] = False
    border = float(np.mean(diff[border_mask]))
    return center, border


def analyze_visual_quality(
    ffmpeg_bin: str,
    video_path: Path,
    duration_sec: float,
    contact_sheet_path: Path,
    slug: str = "",
) -> dict[str, Any]:
    frames: list[tuple[float, Image.Image]] = []
    tmp_dir = tempfile.mkdtemp(prefix="iavideo_qc_")
    try:
        count = 9
        for i in range(count):
            frac = (i + 0.5) / count
            ts = max(0.05, min(max(0.1, duration_sec - 0.12), duration_sec * frac))
            img = extract_frame_rgb(ffmpeg_bin, video_path, ts, Path(tmp_dir) / f"f_{i}.png")
            if img is not None:
                frames.append((ts, img))

        if len(frames) < 3:
            return {
                "noBlack": False,
                "hasVariation": False,
                "minLuma": 0.0,
                "avgDiff": 0.0,
                "frozenPairsCount": 6,
                "minMotionDiff": 0.0,
                "repeatedFramePairs": 0,
                "uniqueVisualRatio": 0.0,
                "subtitleVisibleRatio": 0.0,
                "pHashDuplicates": 0,
                "interVideoHashCollision": False,
                "sceneDhashes": [],
                "realAnimationScore": 0,
                "zoomOnlySuspected": True,
                "contactSheetCreated": False,
            }

        min_luma = 255.0
        small_arrays: list[np.ndarray] = []
        frame_hashes: list[str] = []
        sub_hits = 0
        for _, img in frames:
            small = img.resize((180, 320))
            arr = np.asarray(small, dtype=np.float32)
            min_luma = min(min_luma, float(np.mean(arr)))
            small_arrays.append(arr)
            frame_hashes.append(compute_dhash64(small))
            if detect_subtitle_pixels(small):
                sub_hits += 1

        # Diferencias secuenciales y escenas repetidas (pares muy similares + dHash)
        seq_diffs: list[float] = []
        for i in range(1, len(small_arrays)):
            seq_diffs.append(float(np.mean(np.abs(small_arrays[i] - small_arrays[i - 1]))))
        avg_diff = float(np.mean(seq_diffs)) if seq_diffs else 0.0

        repeated_pairs = 0
        phash_duplicates = 0
        total_pairs = 0
        for i in range(len(small_arrays)):
            for j in range(i + 1, len(small_arrays)):
                total_pairs += 1
                pair_diff = float(np.mean(np.abs(small_arrays[i] - small_arrays[j])))
                if pair_diff < 8.5:
                    repeated_pairs += 1
                if hamming_distance_hex(frame_hashes[i], frame_hashes[j]) <= 6:
                    phash_duplicates += 1
        unique_ratio = 1.0 - (repeated_pairs / max(1, total_pairs))

        # Comparación inter-video contra memoria local de dHashes
        inter_collision = False
        collision_slugs: list[str] = []
        same_family_matches: list[str] = []
        if slug:
            mem_path = PROJECT_ROOT / "public" / "proyectos" / "_visual_phash_memory.json"
            mem_data: dict[str, list[str]] = {}
            if mem_path.is_file():
                try:
                    mem_data = json.loads(mem_path.read_text(encoding="utf-8"))
                except Exception:
                    mem_data = {}
            my_family = canonical_project_family(slug)
            for other_slug, other_hashes in mem_data.items():
                if other_slug == slug or not isinstance(other_hashes, list):
                    continue
                hits = sum(
                    1
                    for h in frame_hashes
                    if any(hamming_distance_hex(h, oh) <= 5 for oh in other_hashes)
                )
                if hits >= 4:
                    if canonical_project_family(other_slug) == my_family:
                        same_family_matches.append(other_slug)
                    else:
                        inter_collision = True
                        collision_slugs.append(other_slug)
            mem_data[slug] = frame_hashes
            try:
                mem_path.write_text(json.dumps(mem_data, ensure_ascii=False, indent=2), encoding="utf-8")
            except Exception:
                pass

        # Detección real de frames congelados y de "solo zoom" (6 pares separados 0.5s)
        frozen_pairs = 0
        motion_diffs: list[float] = []
        subject_bg_ratios: list[float] = []
        if duration_sec >= 2.0:
            pair_count = 6
            for p in range(pair_count):
                t0 = max(0.1, min(duration_sec - 0.7, duration_sec * ((p + 0.5) / pair_count)))
                t1 = min(duration_sec - 0.08, t0 + 0.5)
                img0 = extract_frame_rgb(ffmpeg_bin, video_path, t0, Path(tmp_dir) / f"m_{p}_a.png")
                img1 = extract_frame_rgb(ffmpeg_bin, video_path, t1, Path(tmp_dir) / f"m_{p}_b.png")
                if img0 is not None and img1 is not None:
                    a0 = np.asarray(img0.resize((180, 320)), dtype=np.float32)
                    a1 = np.asarray(img1.resize((180, 320)), dtype=np.float32)
                    d = float(np.mean(np.abs(a1 - a0)))
                    motion_diffs.append(d)
                    if d < 1.2:
                        frozen_pairs += 1
                    c_mot, b_mot = detect_zoom_only_pair(a0, a1)
                    subject_bg_ratios.append(c_mot / max(0.5, b_mot))
        min_motion_diff = float(np.min(motion_diffs)) if motion_diffs else 0.0
        avg_subject_bg = float(np.mean(subject_bg_ratios)) if subject_bg_ratios else 0.0
        zoom_only_suspected = bool(
            frozen_pairs >= 2 or (avg_subject_bg < 0.85 and min_motion_diff < 2.2)
        )
        real_anim_score = round(
            max(0.0, min(100.0, 55.0 + min(30.0, avg_subject_bg * 18.0) + min(15.0, min_motion_diff * 2.5) - frozen_pairs * 14.0)),
            1,
        )

        # Hoja de contacto 3x3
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
        return {
            "noBlack": min_luma >= 8.0,
            "hasVariation": avg_diff >= 4.0,
            "minLuma": round(min_luma, 1),
            "avgDiff": round(avg_diff, 1),
            "frozenPairsCount": frozen_pairs,
            "minMotionDiff": round(min_motion_diff, 2),
            "repeatedFramePairs": repeated_pairs,
            "uniqueVisualRatio": round(unique_ratio, 3),
            "subtitleVisibleRatio": round(sub_hits / max(1, len(frames)), 3),
            "pHashDuplicates": phash_duplicates,
            "interVideoHashCollision": inter_collision,
            "interVideoCollisionSlugs": collision_slugs,
            "sameFamilyRevisionMatches": same_family_matches,
            "sceneDhashes": frame_hashes,
            "subjectVsBgMotionRatio": round(avg_subject_bg, 2),
            "realAnimationScore": real_anim_score,
            "zoomOnlySuspected": zoom_only_suspected,
            "contactSheetCreated": contact_sheet_path.is_file(),
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def evaluate_scenes_narrative_editing(
    scenes_path: Path,
    duration_sec: float | None,
    profile: str = "short",
) -> tuple[int, int, dict[str, Any], list[str]]:
    max_long_ms = 8200 if profile == "documentary" else 7000 if profile == "story" else 4200
    defects: list[str] = []
    if not scenes_path.is_file():
        return 50, 50, {"sceneCount": 0}, ["No se encontró scenes.json para evaluar narrativa y edición."]

    try:
        scenes = json.loads(scenes_path.read_text(encoding="utf-8"))
    except Exception:
        return 40, 40, {"sceneCount": 0}, ["scenes.json corrupto o ilegible."]

    if not isinstance(scenes, list) or len(scenes) == 0:
        return 20, 20, {"sceneCount": 0}, ["El proyecto no tiene escenas."]

    ordered = sorted(scenes, key=lambda s: int(s.get("scene_order", 0)))
    bgs = {str(s.get("background_id", "")) for s in ordered if s.get("background_id")}
    shots = {str(s.get("shot_type", "")) for s in ordered if s.get("shot_type")}
    transitions = {str(s.get("transition", "")) for s in ordered if s.get("transition")}
    cameras = {str(s.get("camera_motion", "")) for s in ordered if s.get("camera_motion")}
    is_progressive_locked = all(
        s.get("render_lane") == "progressive_3d" and isinstance(s.get("progressive_spec"), dict)
        for s in ordered
    )
    progressive_states = {
        (
            str(s.get("background_id", "")),
            int(s["progressive_spec"].get("stageIndex", -1)),
            bool(s["progressive_spec"].get("splitCompareBaseline", False)),
        )
        for s in ordered
        if is_progressive_locked
    }

    gaps = 0
    long_scenes = 0
    static_cams = 0
    for i, sc in enumerate(ordered):
        st = int(sc.get("start_ms", 0))
        en = int(sc.get("end_ms", 0))
        dur = en - st
        if i > 0 and st != int(ordered[i - 1].get("end_ms", 0)):
            gaps += 1
        if dur > max_long_ms:
            long_scenes += 1
        if sc.get("camera_motion") == "static":
            static_cams += 1

    # Narrativa
    nar = 100
    nar -= gaps * 18
    if is_progressive_locked and len(progressive_states) >= 6:
        pass  # Carril de transformación progresiva con cámara bloqueada por diseño (>=6 etapas reales)
    elif len(bgs) < 3:
        nar -= 22
        defects.append(f"Poca variedad de locaciones ({len(bgs)} fondos distintos).")
    if not (is_progressive_locked and len(progressive_states) >= 6) and len(shots) < 2:
        nar -= 15
        defects.append("Falta variedad de planos (medium / closeup / extreme_closeup).")
    if len(ordered) < 6 and (duration_sec or 0) >= 25:
        nar -= 20
        defects.append(f"Muy pocas escenas ({len(ordered)}) para la duración.")

    # Edición
    edt = 100
    edt -= long_scenes * 10
    if long_scenes > 0:
        defects.append(f"{long_scenes} escena(s) superan {(max_long_ms / 1000):.1f} s sin corte (perfil {profile}).")
    static_ratio = static_cams / max(1, len(ordered))
    if not (is_progressive_locked and len(progressive_states) >= 6) and static_ratio > 0.25:
        edt -= 20
        defects.append(f"Demasiadas cámaras estáticas ({round(static_ratio * 100)}%).")
    if len(transitions) < 2:
        edt -= 12
        defects.append("Solo un tipo de transición en todo el video.")
    if not (is_progressive_locked and len(progressive_states) >= 6) and len(cameras) < 3:
        edt -= 12
        defects.append("Poca variedad de movimientos de cámara.")

    return clamp_score(nar), clamp_score(edt), {
        "sceneCount": len(ordered),
        "uniqueBackgrounds": len(bgs),
        "uniqueProgressiveStates": len(progressive_states) if is_progressive_locked else 0,
        "uniqueShots": len(shots),
        "uniqueTransitions": len(transitions),
        "uniqueCameras": len(cameras),
        "temporalGaps": gaps,
        "longScenes": long_scenes,
    }, defects


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Ejecuta QC audiovisual real de 7 ejes.")
    parser.add_argument("--slug", required=True, help="Slug del proyecto.")
    parser.add_argument(
        "--aspect-ratio",
        default="9:16",
        choices=["9:16", "16:9", "1:1"],
        help="Formato esperado del video.",
    )
    parser.add_argument(
        "--profile",
        default="short",
        choices=["short", "story", "documentary"],
        help="Perfil adaptativo de edición para evaluar ritmo.",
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
    scenes_path = project_dir / "scenes.json"
    thumbnail_path = project_dir / "thumbnail.png"
    contact_sheet_path = project_dir / "contact_sheet.png"
    report_path = project_dir / "qc_report.json"

    checks: list[dict[str, Any]] = []
    defects: list[str] = []
    expected_w, expected_h = FORMAT_DIMS[args.aspect_ratio]

    exists_ok = video_path.is_file() and video_path.stat().st_size > 0
    checks.append(
        {
            "name": "file_exists_non_empty",
            "passed": exists_ok,
            "detail": f"{video_path.stat().st_size} bytes" if exists_ok else f"No encontrado: {video_path}",
        }
    )
    if not exists_ok:
        defects.append(f"Archivo MP4 inexistente o vacío: {video_path.name}")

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
        "frozenPairsCount": None,
        "minMotionDiff": None,
        "repeatedFramePairs": None,
        "uniqueVisualRatio": None,
        "subtitleVisibleRatio": None,
    }

    tech_score = 0
    visual_score = 0
    audio_score = 0
    subtitles_score = 0

    duration_sec: float | None = None
    word_count = 0
    audio_rep: dict[str, Any] | None = None
    if audio_report_path.is_file():
        try:
            audio_rep = json.loads(audio_report_path.read_text(encoding="utf-8"))
        except Exception:
            audio_rep = None

    if exists_ok:
        ffprobe_bin = find_remotion_binary("ffprobe")
        ffmpeg_bin = find_remotion_binary("ffmpeg")
        if not ffprobe_bin:
            checks.append({"name": "ffprobe_available", "passed": False, "detail": "ffprobe no encontrado"})
            defects.append("ffprobe no disponible.")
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
                defects.append("Contenedor MP4 inválido.")
            else:
                tech_score = 100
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
                    codec_ok = codec in ("h264", "avc1")
                    dims_ok = width == expected_w and height == expected_h
                    fps_ok = fps is not None and abs(fps - 30.0) <= 0.15
                    checks.append({"name": "video_stream_present", "passed": codec_ok, "detail": f"codec={codec}"})
                    checks.append({"name": "dimensions_match", "passed": dims_ok, "detail": f"{width}x{height} (esperado {expected_w}x{expected_h})"})
                    checks.append({"name": "fps_match", "passed": fps_ok, "detail": f"{ffprobe_meta['fps']} fps (esperado 30)"})
                    if not codec_ok:
                        tech_score -= 30
                        defects.append(f"Códec de video inesperado: {codec}.")
                    if not dims_ok:
                        tech_score -= 35
                        defects.append(f"Resolución incorrecta: {width}x{height}.")
                    if not fps_ok:
                        tech_score -= 20
                        defects.append(f"FPS fuera de rango: {ffprobe_meta['fps']}.")
                else:
                    tech_score = 0
                    checks.append({"name": "video_stream_present", "passed": False, "detail": "Sin stream de video"})
                    defects.append("Sin pista de video.")

                # Audio
                has_audio_stream = a_stream is not None
                if audio_source_path.is_file():
                    checks.append(
                        {"name": "audio_stream_present", "passed": has_audio_stream, "detail": f"codec={a_stream.get('codec_name')}" if a_stream else "Falta stream de audio"}
                    )
                if has_audio_stream:
                    audio_score = 100
                    ffprobe_meta["audioCodec"] = a_stream.get("codec_name")
                    if ffmpeg_bin:
                        mean_db, max_db = measure_audio_levels(ffmpeg_bin, video_path)
                        ffprobe_meta["meanVolumeDb"] = mean_db
                        ffprobe_meta["maxVolumeDb"] = max_db
                        levels_ok = (
                            mean_db is not None and max_db is not None and mean_db > -60.0 and max_db <= 0.5
                        )
                        checks.append({"name": "audio_levels_healthy", "passed": levels_ok, "detail": f"mean={mean_db} dB, max={max_db} dB"})
                        if not levels_ok:
                            audio_score -= 40
                            defects.append(f"Niveles de audio fuera de rango (mean={mean_db} dB, max={max_db} dB).")
                        elif mean_db is not None and mean_db < -28.0:
                            audio_score -= 12
                            defects.append(f"Audio un poco bajo (mean={mean_db} dB).")
                else:
                    audio_score = 0
                    defects.append("El MP4 no contiene pista de audio.")

                if audio_rep is not None:
                    mix_ok = bool(audio_rep.get("passed"))
                    music_ok = bool(audio_rep.get("hasMusic", audio_rep.get("musicMood") != "none" and float(audio_rep.get("musicRmsDb", -96)) > -55.0))
                    sfx_cnt = int(audio_rep.get("sfxCount", 0))
                    max_gap = float(audio_rep.get("maxSilenceGapSec", 0.0))
                    checks.append(
                        {
                            "name": "audio_mix_verified",
                            "passed": mix_ok,
                            "detail": f"mood={audio_rep.get('musicMood')}, music={audio_rep.get('musicRmsDb')} dB, sfx={sfx_cnt}, gap={max_gap}s",
                        }
                    )
                    if not mix_ok:
                        audio_score -= 25
                        defects.append("La mezcla de audio no pasó audio_engine.py.")
                    if audio_rep.get("musicMood") != "none" and not music_ok:
                        audio_score -= 15
                        defects.append("Música de fondo inaudible o ausente.")
                    if sfx_cnt < 3:
                        audio_score -= 12
                        defects.append(f"Pocos SFX sincronizados ({sfx_cnt}).")
                    if max_gap > 2.5:
                        audio_score -= 12
                        defects.append(f"Silencio prolongado en narración ({max_gap}s).")
                else:
                    audio_score = max(0, audio_score - 15)
                    defects.append("Falta audio_report.json (no se verificaron capas de música y SFX).")

                # Inspección visual real
                if ffmpeg_bin and duration_sec and duration_sec > 0.5:
                    vis = analyze_visual_quality(ffmpeg_bin, video_path, duration_sec, contact_sheet_path, slug=args.slug)
                    visual_meta.update(
                        {
                            "minFrameLuma": vis["minLuma"],
                            "avgFrameDiff": vis["avgDiff"],
                            "frozenPairsCount": vis["frozenPairsCount"],
                            "minMotionDiff": vis["minMotionDiff"],
                            "repeatedFramePairs": vis["repeatedFramePairs"],
                            "uniqueVisualRatio": vis["uniqueVisualRatio"],
                            "subtitleVisibleRatio": vis["subtitleVisibleRatio"],
                            "pHashDuplicates": vis["pHashDuplicates"],
                            "interVideoHashCollision": vis["interVideoHashCollision"],
                            "interVideoCollisionSlugs": vis.get("interVideoCollisionSlugs", []),
                            "sameFamilyRevisionMatches": vis.get("sameFamilyRevisionMatches", []),
                            "subjectVsBgMotionRatio": vis["subjectVsBgMotionRatio"],
                            "realAnimationScore": vis["realAnimationScore"],
                            "zoomOnlySuspected": vis["zoomOnlySuspected"],
                            "contactSheetPath": f"/proyectos/{args.slug}/contact_sheet.png" if vis["contactSheetCreated"] else None,
                        }
                    )
                    checks.append({"name": "no_black_frames", "passed": vis["noBlack"], "detail": f"min_luma={vis['minLuma']}"})
                    checks.append({"name": "visual_variation", "passed": vis["hasVariation"], "detail": f"avg_frame_diff={vis['avgDiff']}"})
                    no_frozen = vis["frozenPairsCount"] <= 1
                    checks.append({"name": "no_frozen_segments", "passed": no_frozen, "detail": f"frozen_pairs={vis['frozenPairsCount']}/6, min_motion={vis['minMotionDiff']}"})
                    checks.append({"name": "real_animation_not_zoom_only", "passed": not vis["zoomOnlySuspected"], "detail": f"score={vis['realAnimationScore']}, ratio={vis['subjectVsBgMotionRatio']}"})
                    checks.append({"name": "no_inter_video_phash_collision", "passed": not vis["interVideoHashCollision"], "detail": f"intra_dups={vis['pHashDuplicates']}, coll={vis.get('interVideoCollisionSlugs', [])}, same_family={vis.get('sameFamilyRevisionMatches', [])}"})

                    visual_score = 100
                    if not vis["noBlack"]:
                        tech_score -= 25
                        visual_score -= 35
                        defects.append(f"Fotogramas casi negros detectados (min_luma={vis['minLuma']}).")
                    if not vis["hasVariation"]:
                        visual_score -= 35
                        defects.append(f"Baja variación visual entre escenas (avg_diff={vis['avgDiff']}).")
                    if vis["frozenPairsCount"] > 0:
                        visual_score -= vis["frozenPairsCount"] * 12
                        defects.append(f"{vis['frozenPairsCount']} tramo(s) con imagen casi congelada.")
                    if vis["uniqueVisualRatio"] < 0.72:
                        visual_score -= 18
                        defects.append(f"Demasiados encuadres repetidos (unicidad={round(vis['uniqueVisualRatio'] * 100)}%).")

                # Subtítulos (regla dura: 0 palabras = FAIL)
                if timestamps_path.is_file():
                    ts_data = json.loads(timestamps_path.read_text(encoding="utf-8"))
                    expected_sec = float(ts_data.get("durationMs", 0)) / 1000.0
                    if duration_sec is not None and expected_sec > 0:
                        diff = abs(duration_sec - expected_sec)
                        dur_ok = diff <= 2.5
                        checks.append(
                            {"name": "duration_aligned", "passed": dur_ok, "detail": f"video={duration_sec:.2f}s, audio={expected_sec:.2f}s (diff={diff:.2f}s)"}
                        )
                        if not dur_ok:
                            tech_score -= 15
                            defects.append(f"Desfase duración video/audio: {diff:.2f}s.")
                    words = ts_data.get("words", [])
                    word_count = len(words)
                    monotonic = True
                    prev_start = -1
                    for w in words:
                        s = int(w.get("startMs", -1))
                        e = int(w.get("endMs", -1))
                        if s < 0 or e <= s or s < prev_start:
                            monotonic = False
                            break
                        prev_start = s
                    subs_ok = monotonic and word_count > 0
                    checks.append({"name": "subtitles_non_empty", "passed": word_count > 0, "detail": f"{word_count} palabras"})
                    checks.append({"name": "subtitles_monotonic", "passed": subs_ok, "detail": f"{word_count} palabras validadas"})
                    if word_count == 0:
                        subtitles_score = 0
                        defects.append("CRÍTICO: 0 palabras en timestamps.json (subtítulos ausentes).")
                    else:
                        subtitles_score = 100
                        if not monotonic:
                            subtitles_score -= 35
                            defects.append("Timestamps de subtítulos no monotónicos.")
                        vis_sub = visual_meta.get("subtitleVisibleRatio")
                        if isinstance(vis_sub, (int, float)):
                            sub_vis_ok = vis_sub >= 0.44
                            checks.append({"name": "subtitles_visible_pixels", "passed": sub_vis_ok, "detail": f"visibles en {round(vis_sub * 100)}% de muestras"})
                            if not sub_vis_ok:
                                subtitles_score -= 30
                                defects.append(f"Subtítulos poco visibles en el MP4 ({round(vis_sub * 100)}% de frames).")
                else:
                    subtitles_score = 0
                    checks.append({"name": "subtitles_non_empty", "passed": False, "detail": "timestamps.json no encontrado"})
                    defects.append("CRÍTICO: falta timestamps.json (sin subtítulos sincronizados).")

    narrative_score, editing_score, scene_stats, scene_defects = evaluate_scenes_narrative_editing(
        scenes_path, duration_sec, args.profile
    )
    defects.extend(scene_defects)

    # Preparación para redes sociales
    social_score = 100
    if args.aspect_ratio != "9:16":
        social_score -= 10
    if duration_sec is None or duration_sec < 15:
        social_score -= 35
        defects.append("Duración demasiado corta para retención en redes.")
    elif args.profile == "short" and duration_sec > 180:
        social_score -= 10
    elif duration_sec > 900:
        social_score -= 10
    if not thumbnail_path.is_file():
        social_score -= 12
        defects.append("Falta miniatura thumbnail.png.")
    if word_count == 0:
        social_score -= 35
    if visual_score < 70:
        social_score -= 18
    if audio_score < 70:
        social_score -= 18

    scores = {
        "technical": clamp_score(tech_score),
        "visual": clamp_score(visual_score),
        "audio": clamp_score(audio_score),
        "narrative": clamp_score(narrative_score),
        "subtitles": clamp_score(subtitles_score),
        "editing": clamp_score(editing_score),
        "social_readiness": clamp_score(social_score),
    }

    overall_score = clamp_score(
        scores["technical"] * 0.16
        + scores["visual"] * 0.20
        + scores["audio"] * 0.16
        + scores["narrative"] * 0.14
        + scores["subtitles"] * 0.14
        + scores["editing"] * 0.10
        + scores["social_readiness"] * 0.10
    )

    hard_checks_passed = len(checks) > 0 and all(c["passed"] for c in checks)
    axes_passed = (
        scores["technical"] >= 80
        and scores["visual"] >= 70
        and scores["audio"] >= 70
        and scores["subtitles"] >= 70
        and scores["editing"] >= 65
    )
    passed = hard_checks_passed and axes_passed

    # 12 dimensiones profesionales 4.0 (manteniendo compatibilidad con `scores` 7 ejes)
    thumb_exists = thumbnail_path.is_file() and thumbnail_path.stat().st_size > 1000
    visual_meta["thumbnailExists"] = thumb_exists
    thumb_score = 100 if thumb_exists else 40
    thumbs_manifest = project_dir / "thumbnails" / "thumbnails.json"
    if thumbs_manifest.is_file():
        try:
            tm = json.loads(thumbs_manifest.read_text(encoding="utf-8"))
            if len(tm.get("variants", [])) >= 3:
                thumb_score = 100
        except Exception:
            pass

    ret_score = 85
    ret_path = project_dir / "retention_report.json"
    if ret_path.is_file():
        try:
            rr = json.loads(ret_path.read_text(encoding="utf-8"))
            ret_score = clamp_score(float(rr.get("estimatedScore", 85)))
        except Exception:
            ret_score = 75

    integrity_ok = any(c["name"] == "file_exists_non_empty" and c["passed"] for c in checks) and any(
        c["name"] == "video_stream_present" and c["passed"] for c in checks
    )
    res_fps_ok = any(c["name"] == "dimensions_match" and c["passed"] for c in checks) and any(
        c["name"] == "fps_match" and c["passed"] for c in checks
    )
    sync_ok = any(c["name"] == "duration_aligned" and c["passed"] for c in checks)
    motion_score = clamp_score(
        100 - (int(visual_meta.get("frozenPairsCount") or 0) * 22)
    )
    min_luma_val = visual_meta.get("minFrameLuma")
    comp_score = clamp_score(
        100 if float(min_luma_val if min_luma_val is not None else 60) >= 12 else 55
    )
    cont_score = clamp_score(
        100 - (int(scene_stats.get("temporalGaps") or 0) * 20)
    )

    dimensions12 = {
        "integrity": 100 if integrity_ok else 0,
        "resolution_fps": 100 if res_fps_ok else 35,
        "audio": clamp_score(audio_score),
        "subtitles": clamp_score(subtitles_score),
        "sync": 100 if sync_ok else 50,
        "motion": motion_score,
        "composition": comp_score,
        "visual_consistency": clamp_score(visual_score),
        "rhythm": clamp_score(editing_score),
        "continuity": cont_score,
        "thumbnail": thumb_score,
        "retention_estimate": ret_score,
    }

    report = {
        "slug": args.slug,
        "videoPath": f"/proyectos/{args.slug}/{video_path.name}",
        "aspectRatio": args.aspect_ratio,
        "checkedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "passed": passed,
        "overallScore": overall_score,
        "scores": scores,
        "dimensions12": dimensions12,
        "retentionIsEstimate": True,
        "defects": defects,
        "sceneStats": scene_stats,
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
