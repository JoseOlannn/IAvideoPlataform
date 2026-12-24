#!/usr/bin/env python3
"""Genera audio local (.mp3), normalización loudnorm, subtitles.srt y timestamps.json con edge-tts (gratis)."""

from __future__ import annotations

import argparse
import asyncio
import inspect
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

import edge_tts

DEFAULT_VOICE = "es-MX-JorgeNeural"
SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
PROJECT_ROOT = Path(__file__).resolve().parent.parent


def validate_slug(slug: str) -> str:
    if not SLUG_PATTERN.match(slug):
        raise ValueError(
            f"Slug inválido '{slug}'. Usa solo minúsculas, números, guiones (-) o guiones bajos (_)."
        )
    return slug


def find_ffmpeg_binary() -> str | None:
    """Prioriza ffmpeg empaquetado por Remotion; fallback al PATH del sistema."""
    remotion_dir = PROJECT_ROOT / "node_modules" / "@remotion"
    if remotion_dir.is_dir():
        for candidate in remotion_dir.glob("compositor-*/ffmpeg*"):
            if candidate.is_file() and candidate.name.lower() in ("ffmpeg", "ffmpeg.exe"):
                return str(candidate)
    return shutil.which("ffmpeg")


def normalize_audio_loudness(audio_path: Path) -> bool:
    """Normaliza sonoridad a -16 LUFS usando ffmpeg loudnorm."""
    ffmpeg = find_ffmpeg_binary()
    if not ffmpeg:
        return False

    tmp_path = audio_path.with_suffix(".norm.mp3")
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(audio_path),
        "-af",
        "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar",
        "44100",
        "-b:a",
        "192k",
        str(tmp_path),
    ]
    try:
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=False,
            timeout=120,
        )
        if proc.returncode == 0 and tmp_path.exists() and tmp_path.stat().st_size > 0:
            os.replace(tmp_path, audio_path)
            return True
    except Exception:
        pass
    finally:
        if tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
    return False


def format_srt_time(ms: int) -> str:
    safe_ms = max(0, int(ms))
    hours = safe_ms // 3_600_000
    rem = safe_ms % 3_600_000
    minutes = rem // 60_000
    rem %= 60_000
    seconds = rem // 1000
    millis = rem % 1000
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def write_srt(words: list[dict[str, Any]], srt_path: Path, max_words: int = 4) -> None:
    lines: list[str] = []
    cue_index = 1
    chunk: list[dict[str, Any]] = []

    def flush() -> None:
        nonlocal cue_index, chunk
        if not chunk:
            return
        start_ms = int(chunk[0]["startMs"])
        end_ms = max(start_ms + 200, int(chunk[-1]["endMs"]))
        text = " ".join(str(w["word"]).strip() for w in chunk if str(w["word"]).strip())
        if text:
            lines.append(str(cue_index))
            lines.append(f"{format_srt_time(start_ms)} --> {format_srt_time(end_ms)}")
            lines.append(text)
            lines.append("")
            cue_index += 1
        chunk = []

    for word in words:
        if chunk:
            gap = int(word["startMs"]) - int(chunk[-1]["endMs"])
            if len(chunk) >= max_words or gap > 550:
                flush()
        chunk.append(word)
    flush()

    srt_path.write_text("\n".join(lines), encoding="utf-8")


def measure_duration_ms(audio_path: Path, words: list[dict[str, Any]]) -> int:
    try:
        from mutagen.mp3 import MP3

        info = MP3(str(audio_path)).info
        if info and getattr(info, "length", None):
            return max(1, round(info.length * 1000))
    except Exception:
        pass

    if words:
        return max(1, int(words[-1]["endMs"]) + 300)
    return 1000


async def synthesize(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    audio_path: Path,
) -> list[dict[str, Any]]:
    kwargs: dict[str, Any] = {
        "text": text,
        "voice": voice,
        "rate": rate,
        "pitch": pitch,
    }
    init_params = inspect.signature(edge_tts.Communicate.__init__).parameters
    if "boundary" in init_params:
        kwargs["boundary"] = "WordBoundary"

    communicate = edge_tts.Communicate(**kwargs)
    words: list[dict[str, Any]] = []

    with audio_path.open("wb") as audio_file:
        async for chunk in communicate.stream():
            chunk_type = chunk.get("type")
            if chunk_type == "audio":
                data = chunk.get("data")
                if data:
                    audio_file.write(data)
            elif chunk_type == "WordBoundary":
                word = str(chunk.get("text", "")).strip()
                if not word:
                    continue
                offset = chunk.get("offset", 0)
                duration = chunk.get("duration", 0)
                start_ms = round(offset / 10_000)
                end_ms = max(start_ms + 1, round((offset + duration) / 10_000))
                words.append(
                    {
                        "word": word,
                        "startMs": start_ms,
                        "endMs": end_ms,
                    }
                )

    return words


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Genera audio.mp3 (normalizado), subtitles.srt y timestamps.json con edge-tts."
    )
    parser.add_argument("--slug", required=True, help="Identificador único del proyecto (slug).")
    parser.add_argument(
        "--text-file",
        required=True,
        help="Ruta al archivo de texto UTF-8 con el guion a locutar.",
    )
    parser.add_argument(
        "--voice",
        default=DEFAULT_VOICE,
        help=f"Voz neural de edge-tts (por defecto: {DEFAULT_VOICE}).",
    )
    parser.add_argument("--rate", default="+0%", help="Velocidad de lectura (ej. +5%%, -5%%).")
    parser.add_argument("--pitch", default="+0Hz", help="Tono de voz (ej. +2Hz, -2Hz).")
    parser.add_argument(
        "--no-normalize",
        action="store_true",
        help="Desactiva la normalización de sonoridad (-16 LUFS) con ffmpeg.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        slug = validate_slug(args.slug)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    text_path = Path(args.text_file).resolve()
    if not text_path.is_file():
        print(f"Error: No se encontró el archivo de texto: {text_path}", file=sys.stderr)
        return 1

    text = text_path.read_text(encoding="utf-8-sig").strip()
    if not text:
        print("Error: El archivo de texto está vacío.", file=sys.stderr)
        return 1

    out_dir = PROJECT_ROOT / "public" / "proyectos" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    audio_path = out_dir / "audio.mp3"
    timestamps_path = out_dir / "timestamps.json"
    srt_path = out_dir / "subtitles.srt"

    try:
        words = asyncio.run(
            synthesize(
                text=text,
                voice=args.voice,
                rate=args.rate,
                pitch=args.pitch,
                audio_path=audio_path,
            )
        )
    except Exception as exc:
        print(f"Error al generar audio con edge-tts: {exc}", file=sys.stderr)
        return 1

    if not audio_path.exists() or audio_path.stat().st_size == 0:
        print("Error: audio.mp3 no se generó o quedó vacío.", file=sys.stderr)
        return 1

    normalized = False
    if not args.no_normalize:
        normalized = normalize_audio_loudness(audio_path)

    write_srt(words, srt_path)
    duration_ms = measure_duration_ms(audio_path, words)
    payload = {
        "slug": slug,
        "voice": args.voice,
        "durationMs": duration_ms,
        "wordCount": len(words),
        "normalized": normalized,
        "words": words,
    }
    timestamps_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    result = {
        "slug": slug,
        "voice": args.voice,
        "audioPath": f"/proyectos/{slug}/audio.mp3",
        "captionsPath": f"/proyectos/{slug}/timestamps.json",
        "srtPath": f"/proyectos/{slug}/subtitles.srt",
        "normalized": normalized,
        "durationMs": duration_ms,
        "wordCount": len(words),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
