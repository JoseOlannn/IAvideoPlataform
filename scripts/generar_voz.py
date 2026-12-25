#!/usr/bin/env python3
"""Genera audio local (.mp3), normalización loudnorm, subtitles.srt, timestamps.json y script_cues.json con edge-tts (gratis).

Soporta directivas inline en el guion (nunca se leen en voz alta):
- [PAUSA] o [PAUSA: 600ms] / [PAUSA: 0.6s]
- [BANNER: texto]
- [SFX: nombre]
- [MUSICA: tension|calma|epica|curiosidad|...]
"""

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
import tempfile
import wave
from pathlib import Path
from typing import Any

import edge_tts

DEFAULT_VOICE = "es-MX-JorgeNeural"
DEFAULT_PAUSE_MS = 450
SAMPLE_RATE = 44100
SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
DIRECTIVE_PATTERN = re.compile(
    r"\[(PAUSA|BANNER|SFX|MUSICA|VOZ|AMBIENTE)(?:\s*:\s*([^\]]*))?\]",
    re.IGNORECASE,
)

VOICE_ALIASES = {
    "principal": "es-MX-JorgeNeural",
    "narrador": "es-MX-JorgeNeural",
    "jorge": "es-MX-JorgeNeural",
    "secundaria": "es-MX-DaliaNeural",
    "experta": "es-MX-DaliaNeural",
    "dalia": "es-MX-DaliaNeural",
}

def resolve_voice_alias(raw: str | None, fallback: str) -> str:
    if not raw or not raw.strip():
        return fallback
    key = raw.strip().lower()
    if key in VOICE_ALIASES:
        return VOICE_ALIASES[key]
    return raw.strip()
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
        str(SAMPLE_RATE),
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


def parse_pause_ms(raw: str | None) -> int:
    if not raw or not raw.strip():
        return DEFAULT_PAUSE_MS
    val = raw.strip().lower()
    m_ms = re.match(r"^(\d+(?:\.\d+)?)\s*ms$", val)
    if m_ms:
        return max(100, min(4000, round(float(m_ms.group(1)))))
    m_s = re.match(r"^(\d+(?:\.\d+)?)\s*s$", val)
    if m_s:
        return max(100, min(4000, round(float(m_s.group(1)) * 1000)))
    m_num = re.match(r"^(\d+(?:\.\d+)?)$", val)
    if m_num:
        n = float(m_num.group(1))
        return max(100, min(4000, round(n if n >= 20 else n * 1000)))
    return DEFAULT_PAUSE_MS


def parse_script_directives(raw_text: str) -> list[dict[str, Any]]:
    """Convierte el guion en una secuencia ordenada de tokens hablados y directivas."""
    tokens: list[dict[str, Any]] = []
    pos = 0
    for match in DIRECTIVE_PATTERN.finditer(raw_text):
        spoken = raw_text[pos : match.start()]
        spoken_clean = re.sub(r"\s+", " ", spoken).strip()
        if spoken_clean:
            tokens.append({"kind": "speech", "text": spoken_clean})

        dtype = match.group(1).upper()
        dval = (match.group(2) or "").strip()
        if dtype == "PAUSA":
            tokens.append({"kind": "pause", "ms": parse_pause_ms(dval)})
        elif dtype == "BANNER":
            if dval:
                tokens.append({"kind": "banner", "value": dval})
        elif dtype == "SFX":
            if dval:
                tokens.append({"kind": "sfx", "value": dval.lower()})
        elif dtype == "MUSICA":
            if dval:
                tokens.append({"kind": "music", "value": dval.lower()})
        elif dtype == "VOZ":
            if dval:
                tokens.append({"kind": "voice", "value": dval})
        elif dtype == "AMBIENTE":
            if dval:
                tokens.append({"kind": "ambient", "value": dval.lower()})
        pos = match.end()

    tail = re.sub(r"\s+", " ", raw_text[pos:]).strip()
    if tail:
        tokens.append({"kind": "speech", "text": tail})

    # Compactar silencios consecutivos sumando duración
    compacted: list[dict[str, Any]] = []
    for tok in tokens:
        if tok["kind"] == "pause" and compacted and compacted[-1]["kind"] == "pause":
            compacted[-1]["ms"] = min(4000, compacted[-1]["ms"] + tok["ms"])
        else:
            compacted.append(tok)
    return compacted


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


def decode_mp3_to_pcm_bytes(ffmpeg_bin: str, mp3_path: Path, tmp_dir: str, idx: int) -> tuple[bytes, int]:
    wav_path = Path(tmp_dir) / f"seg_{idx}.wav"
    cmd = [
        ffmpeg_bin,
        "-y",
        "-v",
        "error",
        "-i",
        str(mp3_path),
        "-ac",
        "2",
        "-ar",
        str(SAMPLE_RATE),
        "-c:a",
        "pcm_s16le",
        str(wav_path),
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=120)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg decode chunk falló: {res.stderr.decode('utf-8', errors='replace')}")
    with wave.open(str(wav_path), "rb") as wf:
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
    dur_ms = round((n_frames / float(SAMPLE_RATE)) * 1000)
    return raw, dur_ms


def write_pcm_to_mp3(
    ffmpeg_bin: str,
    pcm_chunks: list[bytes],
    output_mp3: Path,
    tmp_dir: str,
    normalize: bool,
) -> bool:
    merged_wav = Path(tmp_dir) / "merged.wav"
    with wave.open(str(merged_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        for chunk in pcm_chunks:
            wf.writeframes(chunk)

    cmd = [ffmpeg_bin, "-y", "-v", "error", "-i", str(merged_wav)]
    if normalize:
        cmd.extend(["-af", "loudnorm=I=-16:TP=-1.5:LRA=11"])
    cmd.extend(["-ar", str(SAMPLE_RATE), "-b:a", "192k", str(output_mp3)])
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=180)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg encode final falló: {res.stderr.decode('utf-8', errors='replace')}")
    return normalize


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


def synthesize_with_directives(
    tokens: list[dict[str, Any]],
    voice: str,
    rate: str,
    pitch: str,
    audio_path: Path,
    normalize: bool,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], int, str | None, bool]:
    """Sintetiza fragmentos hablados e inserta silencios exactos vía WAV intermedio."""
    has_pauses = any(tok["kind"] in ("pause", "voice") for tok in tokens)
    speech_tokens = [tok for tok in tokens if tok["kind"] == "speech"]
    if not speech_tokens:
        raise ValueError("El guion no contiene texto hablable después de extraer las directivas.")

    cues: list[dict[str, Any]] = []
    default_music_mood: str | None = None
    total_pause_ms = 0

    if not has_pauses:
        # Un solo bloque hablado (sin cortes de silencio): más rápido y 100% compatible
        joined_text = " ".join(tok["text"] for tok in speech_tokens)
        words = asyncio.run(synthesize(joined_text, voice, rate, pitch, audio_path))
        normalized = normalize_audio_loudness(audio_path) if normalize else False
        total_words = len(words)
        consumed_words = 0
        for tok in tokens:
            if tok["kind"] == "speech":
                consumed_words += len(tok["text"].split())
            else:
                if tok["kind"] == "music" and default_music_mood is None:
                    default_music_mood = tok["value"]
                est_idx = min(max(0, total_words - 1), consumed_words)
                at_ms = int(words[est_idx]["startMs"]) if words else 0
                cues.append({"type": tok["kind"], "value": tok["value"], "atMs": at_ms})
        return words, cues, 0, default_music_mood, normalized

    ffmpeg_bin = find_ffmpeg_binary()
    if not ffmpeg_bin:
        raise RuntimeError("Se encontró [PAUSA] en el guion pero falta ffmpeg para unir los segmentos.")

    tmp_dir = tempfile.mkdtemp(prefix="iavideo_tts_")
    try:
        all_words: list[dict[str, Any]] = []
        pcm_chunks: list[bytes] = []
        offset_ms = 0
        seg_idx = 0
        current_voice = voice

        for tok in tokens:
            kind = tok["kind"]
            if kind == "voice":
                current_voice = resolve_voice_alias(str(tok.get("value", "")), voice)
                cues.append({"type": "voice", "value": current_voice, "atMs": offset_ms})
            elif kind == "speech":
                seg_mp3 = Path(tmp_dir) / f"seg_{seg_idx}.mp3"
                seg_words = asyncio.run(synthesize(tok["text"], current_voice, rate, pitch, seg_mp3))
                pcm, seg_dur_ms = decode_mp3_to_pcm_bytes(ffmpeg_bin, seg_mp3, tmp_dir, seg_idx)
                for w in seg_words:
                    all_words.append(
                        {
                            "word": w["word"],
                            "startMs": int(w["startMs"]) + offset_ms,
                            "endMs": int(w["endMs"]) + offset_ms,
                            "speaker": current_voice,
                        }
                    )
                pcm_chunks.append(pcm)
                offset_ms += seg_dur_ms
                seg_idx += 1
            elif kind == "pause":
                pause_ms = int(tok["ms"])
                n_frames = max(1, round((pause_ms / 1000.0) * SAMPLE_RATE))
                pcm_chunks.append(b"\x00" * (n_frames * 4))  # stereo 16-bit
                offset_ms += pause_ms
                total_pause_ms += pause_ms
            else:
                if kind == "music" and default_music_mood is None:
                    default_music_mood = tok["value"]
                cues.append({"type": kind, "value": tok["value"], "atMs": offset_ms})

        applied_norm = write_pcm_to_mp3(ffmpeg_bin, pcm_chunks, audio_path, tmp_dir, normalize)
        return all_words, cues, total_pause_ms, default_music_mood, applied_norm
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Genera audio.mp3 (normalizado), subtitles.srt, timestamps.json y script_cues.json con edge-tts."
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

    raw_text = text_path.read_text(encoding="utf-8-sig").strip()
    if not raw_text:
        print("Error: El archivo de texto está vacío.", file=sys.stderr)
        return 1

    out_dir = PROJECT_ROOT / "public" / "proyectos" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    audio_path = out_dir / "audio.mp3"
    timestamps_path = out_dir / "timestamps.json"
    srt_path = out_dir / "subtitles.srt"
    cues_path = out_dir / "script_cues.json"

    tokens = parse_script_directives(raw_text)

    try:
        words, cues, total_pause_ms, default_music_mood, normalized = synthesize_with_directives(
            tokens=tokens,
            voice=args.voice,
            rate=args.rate,
            pitch=args.pitch,
            audio_path=audio_path,
            normalize=not args.no_normalize,
        )
    except Exception as exc:
        print(f"Error al generar audio con edge-tts: {exc}", file=sys.stderr)
        return 1

    if not audio_path.exists() or audio_path.stat().st_size == 0:
        print("Error: audio.mp3 no se generó o quedó vacío.", file=sys.stderr)
        return 1

    write_srt(words, srt_path)
    duration_ms = measure_duration_ms(audio_path, words)
    payload = {
        "slug": slug,
        "voice": args.voice,
        "durationMs": duration_ms,
        "wordCount": len(words),
        "normalized": normalized,
        "totalPauseMs": total_pause_ms,
        "words": words,
    }
    timestamps_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    cues_payload = {
        "slug": slug,
        "defaultMusicMood": default_music_mood,
        "pausesMs": total_pause_ms,
        "cues": cues,
    }
    cues_path.write_text(
        json.dumps(cues_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    result = {
        "slug": slug,
        "voice": args.voice,
        "audioPath": f"/proyectos/{slug}/audio.mp3",
        "captionsPath": f"/proyectos/{slug}/timestamps.json",
        "srtPath": f"/proyectos/{slug}/subtitles.srt",
        "cuesPath": f"/proyectos/{slug}/script_cues.json",
        "defaultMusicMood": default_music_mood,
        "cuesCount": len(cues),
        "totalPauseMs": total_pause_ms,
        "normalized": normalized,
        "durationMs": duration_ms,
        "wordCount": len(words),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
