#!/usr/bin/env python3
"""Genera audio local (.mp3) y timestamps por palabra (timestamps.json) usando edge-tts (gratis)."""

from __future__ import annotations

import argparse
import asyncio
import inspect
import json
import re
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
        description="Genera audio.mp3 y timestamps.json con edge-tts (WordBoundary)."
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

    text = text_path.read_text(encoding="utf-8").strip()
    if not text:
        print("Error: El archivo de texto está vacío.", file=sys.stderr)
        return 1

    out_dir = PROJECT_ROOT / "public" / "proyectos" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    audio_path = out_dir / "audio.mp3"
    timestamps_path = out_dir / "timestamps.json"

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

    duration_ms = measure_duration_ms(audio_path, words)
    payload = {
        "slug": slug,
        "voice": args.voice,
        "durationMs": duration_ms,
        "wordCount": len(words),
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
        "durationMs": duration_ms,
        "wordCount": len(words),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
