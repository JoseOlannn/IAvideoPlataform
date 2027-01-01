#!/usr/bin/env python3
"""Genera audio local (.mp3), normalización loudnorm, subtitles.srt, timestamps.json y script_cues.json con edge-tts (gratis).

Soporta directivas inline en el guion (nunca se leen en voz alta):
- [PAUSA] o [PAUSA: 600ms] / [PAUSA: 0.6s]
- [BANNER: texto]
- [SFX: nombre]
- [MUSICA: ciencia|misterio|terror|aventura|tecnologia|documental|historia|motivacion|educacion|...]
- [EMOCION: curiosidad|sorpresa|suspenso|entusiasmo|tranquilidad|tristeza|urgencia|autoridad]
- [ENFASIS: frase clave]
- [AMBIENTE: espacio|ciudad|oceano|tormenta|laboratorio|hospital|bosque|subterraneo|cueva_cristal|estacion_abandonada]
- [VOZ: alias_o_id] (bloqueado por defecto para consistencia; usar --allow-multi-voice en podcast)

Nota honesta: Edge TTS gratuito NO soporta estilos emocionales SSML (mstts:express-as) en español.
Las directivas [EMOCION] y [ENFASIS] ajustan velocidad (rate), tono (pitch) y micropausas reales.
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

from audio.pronunciation import normalize_for_tts, restore_display_word

DEFAULT_VOICE = "es-MX-JorgeNeural"
DEFAULT_PAUSE_MS = 450
SAMPLE_RATE = 44100
SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
DIRECTIVE_PATTERN = re.compile(
    r"\[(PAUSA|BANNER|SFX|MUSICA|VOZ|AMBIENTE|EMOCION|ENFASIS)(?:\s*:\s*([^\]]*))?\]",
    re.IGNORECASE,
)

HONEST_EDGE_TTS_LIMITATION = (
    "Edge TTS gratuito NO soporta estilos emocionales SSML (mstts:express-as) para voces en español. "
    "La interpretación contextual se construye con selección de voz, redacción, pausas [PAUSA]/[ENFASIS] "
    "y modulación sutil de rate y pitch."
)

EMOTION_PROFILES: dict[str, dict[str, Any]] = {
    "curiosidad": {"rate_delta": 3, "pitch_delta": 2, "pre_ms": 90, "post_ms": 180},
    "sorpresa": {"rate_delta": 6, "pitch_delta": 4, "pre_ms": 140, "post_ms": 220},
    "suspenso": {"rate_delta": -8, "pitch_delta": -5, "pre_ms": 240, "post_ms": 360},
    "entusiasmo": {"rate_delta": 9, "pitch_delta": 3, "pre_ms": 40, "post_ms": 110},
    "tranquilidad": {"rate_delta": -6, "pitch_delta": -1, "pre_ms": 160, "post_ms": 280},
    "tristeza": {"rate_delta": -10, "pitch_delta": -4, "pre_ms": 220, "post_ms": 380},
    "urgencia": {"rate_delta": 11, "pitch_delta": 2, "pre_ms": 30, "post_ms": 120},
    "autoridad": {"rate_delta": -2, "pitch_delta": -3, "pre_ms": 120, "post_ms": 220},
}

EMOTION_ALIASES: dict[str, str] = {
    "curiosity": "curiosidad",
    "curioso": "curiosidad",
    "surprise": "sorpresa",
    "asombro": "sorpresa",
    "shock": "sorpresa",
    "suspense": "suspenso",
    "tension": "suspenso",
    "tensión": "suspenso",
    "misterio": "suspenso",
    "terror": "suspenso",
    "enthusiasm": "entusiasmo",
    "energia": "entusiasmo",
    "energía": "entusiasmo",
    "aventura": "entusiasmo",
    "alegria": "entusiasmo",
    "calm": "tranquilidad",
    "calma": "tranquilidad",
    "sereno": "tranquilidad",
    "sadness": "tristeza",
    "melancolia": "tristeza",
    "triste": "tristeza",
    "urgency": "urgencia",
    "urgente": "urgencia",
    "alerta": "urgencia",
    "documentary_authority": "autoridad",
    "documental": "autoridad",
    "serio": "autoridad",
    "autoridad_documental": "autoridad",
}

VOICE_ALIASES = {
    "principal": "es-MX-JorgeNeural",
    "narrador": "es-MX-JorgeNeural",
    "jorge": "es-MX-JorgeNeural",
    "mx_masc": "es-MX-JorgeNeural",
    "secundaria": "es-MX-DaliaNeural",
    "experta": "es-MX-DaliaNeural",
    "dalia": "es-MX-DaliaNeural",
    "mx_fem": "es-MX-DaliaNeural",
    "alvaro": "es-ES-AlvaroNeural",
    "es_masc": "es-ES-AlvaroNeural",
    "documental": "es-ES-AlvaroNeural",
    "elvira": "es-ES-ElviraNeural",
    "es_fem": "es-ES-ElviraNeural",
    "gonzalo": "es-CO-GonzaloNeural",
    "co_masc": "es-CO-GonzaloNeural",
    "aventura": "es-CO-GonzaloNeural",
    "salome": "es-CO-SalomeNeural",
    "co_fem": "es-CO-SalomeNeural",
    "tomas": "es-AR-TomasNeural",
    "ar_masc": "es-AR-TomasNeural",
    "elena": "es-AR-ElenaNeural",
    "ar_fem": "es-AR-ElenaNeural",
    "alonso": "es-US-AlonsoNeural",
    "us_masc": "es-US-AlonsoNeural",
    "paloma": "es-US-PalomaNeural",
    "us_fem": "es-US-PalomaNeural",
    "lorenzo": "es-CL-LorenzoNeural",
    "cl_masc": "es-CL-LorenzoNeural",
    "catalina": "es-CL-CatalinaNeural",
    "cl_fem": "es-CL-CatalinaNeural",
    "alex": "es-PE-AlexNeural",
    "pe_masc": "es-PE-AlexNeural",
    "camila": "es-PE-CamilaNeural",
    "pe_fem": "es-PE-CamilaNeural",
}

VOICE_METADATA: dict[str, dict[str, str]] = {
    "es-MX-JorgeNeural": {"gender": "male", "locale": "es-MX", "timbre": "claro_versatil"},
    "es-MX-DaliaNeural": {"gender": "female", "locale": "es-MX", "timbre": "expresiva_cercana"},
    "es-ES-AlvaroNeural": {"gender": "male", "locale": "es-ES", "timbre": "documental_sereno"},
    "es-ES-ElviraNeural": {"gender": "female", "locale": "es-ES", "timbre": "sobria_narrativa"},
    "es-CO-GonzaloNeural": {"gender": "male", "locale": "es-CO", "timbre": "energetico_dinamico"},
    "es-CO-SalomeNeural": {"gender": "female", "locale": "es-CO", "timbre": "calida_agil"},
    "es-AR-TomasNeural": {"gender": "male", "locale": "es-AR", "timbre": "grave_cinematografico"},
    "es-AR-ElenaNeural": {"gender": "female", "locale": "es-AR", "timbre": "intima_calma"},
    "es-US-AlonsoNeural": {"gender": "male", "locale": "es-US", "timbre": "noticioso_preciso"},
    "es-US-PalomaNeural": {"gender": "female", "locale": "es-US", "timbre": "clara_profesional"},
    "es-CL-LorenzoNeural": {"gender": "male", "locale": "es-CL", "timbre": "firme_juvenil"},
    "es-CL-CatalinaNeural": {"gender": "female", "locale": "es-CL", "timbre": "suave_storytelling"},
    "es-PE-AlexNeural": {"gender": "male", "locale": "es-PE", "timbre": "equilibrado_claro"},
    "es-PE-CamilaNeural": {"gender": "female", "locale": "es-PE", "timbre": "calida_didactica"},
}


def resolve_emotion(raw: str | None) -> str:
    key = (raw or "").strip().lower()
    if key in EMOTION_PROFILES:
        return key
    return EMOTION_ALIASES.get(key, "autoridad")


def parse_percent(raw: str) -> int:
    m = re.match(r"^([+-]?\d+)\s*%$", raw.strip())
    return int(m.group(1)) if m else 0


def parse_hz(raw: str) -> int:
    m = re.match(r"^([+-]?\d+)\s*hz$", raw.strip(), re.IGNORECASE)
    return int(m.group(1)) if m else 0


def format_percent(val: int) -> str:
    clamped = max(-35, min(35, int(val)))
    return f"{clamped:+d}%"


def format_hz(val: int) -> str:
    clamped = max(-18, min(18, int(val)))
    return f"{clamped:+d}Hz"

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
        elif dtype == "EMOCION":
            if dval:
                tokens.append({"kind": "emotion", "value": resolve_emotion(dval)})
        elif dtype == "ENFASIS":
            if dval:
                tokens.append({"kind": "emphasis", "text": dval})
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
    tts_text, applied_rules = normalize_for_tts(text)
    kwargs: dict[str, Any] = {
        "text": tts_text,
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
                word = restore_display_word(word, applied_rules)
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

    return merge_split_decimal_words(words)


def merge_split_decimal_words(words: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Une tokens decimales partidos por edge-tts (ej. ['1', '.', '3'] o ['1', '.3'] -> ['1.3'])."""
    out: list[dict[str, Any]] = []
    i = 0
    while i < len(words):
        cur = words[i]
        w_txt = str(cur.get("word") or "")
        # Caso ['1', '.', '3']
        if (
            i + 2 < len(words)
            and re.fullmatch(r"\d+", w_txt)
            and str(words[i + 1].get("word") or "") in (".", ",")
            and re.fullmatch(r"\d+", str(words[i + 2].get("word") or ""))
        ):
            sep = str(words[i + 1]["word"])
            out.append({
                "word": f"{w_txt}{sep}{words[i + 2]['word']}",
                "startMs": int(cur.get("startMs") or 0),
                "endMs": int(words[i + 2].get("endMs") or cur.get("endMs") or 0),
            })
            i += 3
            continue
        # Caso ['1', '.3']
        if (
            i + 1 < len(words)
            and re.fullmatch(r"\d+", w_txt)
            and re.fullmatch(r"[.,]\d+", str(words[i + 1].get("word") or ""))
        ):
            out.append({
                "word": f"{w_txt}{words[i + 1]['word']}",
                "startMs": int(cur.get("startMs") or 0),
                "endMs": int(words[i + 1].get("endMs") or cur.get("endMs") or 0),
            })
            i += 2
            continue
        # Caso ['.3'] huérfano tras dígito previo ya emitido
        if (
            out
            and re.fullmatch(r"\d+", str(out[-1].get("word") or ""))
            and re.fullmatch(r"[.,]\d+", w_txt)
        ):
            out[-1]["word"] = f"{out[-1]['word']}{w_txt}"
            out[-1]["endMs"] = int(cur.get("endMs") or out[-1]["endMs"])
            i += 1
            continue
        out.append(cur)
        i += 1
    return out


def detect_pcm_speech_bounds_samples(
    pcm_bytes: bytes,
    sample_rate: int = SAMPLE_RATE,
    rms_thresh: float = 0.014,
) -> tuple[int, int]:
    """Detecta los límites exactos (sample_inicio, sample_fin) de voz real en PCM int16 estéreo."""
    import numpy as np

    n_samples = len(pcm_bytes) // 4
    if n_samples < sample_rate // 50:
        return 0, n_samples
    arr = np.frombuffer(pcm_bytes[: n_samples * 4], dtype=np.int16).reshape(-1, 2)
    block_n = max(1, sample_rate // 100)  # 10 ms por bloque
    n_blocks = n_samples // block_n
    if n_blocks < 2:
        return 0, n_samples
    mono = arr[: n_blocks * block_n].mean(axis=1).astype(np.float32) / 32768.0
    rms = np.sqrt(np.mean(mono.reshape(n_blocks, block_n) ** 2, axis=1))
    active = np.where(rms > rms_thresh)[0]
    if len(active) == 0:
        return 0, n_samples
    return int(active[0] * block_n), int(min(n_samples, (active[-1] + 1) * block_n))


def measure_mp3_vad_bounds_ms(ffmpeg_bin: str, mp3_path: Path, rms_thresh: float = 0.016) -> tuple[int, int, int]:
    """Decodifica MP3 final a WAV PCM lineal y mide (first_speech_ms, last_speech_ms, total_ms)."""
    import io
    import numpy as np

    proc = subprocess.run(
        [ffmpeg_bin, "-v", "error", "-i", str(mp3_path), "-f", "wav", "-ac", "1", "-ar", str(SAMPLE_RATE), "pipe:1"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
        timeout=120,
    )
    if proc.returncode != 0 or not proc.stdout:
        return 0, 0, 0
    with wave.open(io.BytesIO(proc.stdout), "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    total_ms = round((len(x) / float(sr)) * 1000.0)
    win = max(1, int(sr * 0.01))
    n_blocks = len(x) // win
    if n_blocks < 2:
        return 0, total_ms, total_ms
    rms = np.sqrt(np.mean(x[: n_blocks * win].reshape(-1, win) ** 2, axis=1))
    idx = np.where(rms > rms_thresh)[0]
    if len(idx) == 0:
        return 0, total_ms, total_ms
    return int(idx[0] * 10), int((idx[-1] + 1) * 10), total_ms


def trim_pcm_and_shift_words(
    pcm_chunks: list[bytes],
    words: list[dict[str, Any]],
    max_silence_ms: int = 120,
    trim_leading: bool = True,
    trim_trailing_ms: int = 280,
) -> tuple[list[bytes], list[dict[str, Any]], int, list[tuple[int, int, int]]]:
    """v10.0 — Recorte y remapeo EXACTO por sample en PCM lineal (cero deriva acumulada).
    Devuelve (pcm_chunks_trimmed, words_remapped, trimmed_ms, kept_intervals).
    Cada tupla en kept_intervals es (orig_start_sample, orig_end_sample, new_start_sample).
    """
    if not pcm_chunks or not words:
        return pcm_chunks, words, 0, []
    try:
        import numpy as np
    except ImportError:
        return pcm_chunks, words, 0, []

    raw = b"".join(pcm_chunks)
    n_samples = len(raw) // 4
    if n_samples < SAMPLE_RATE // 10:
        return pcm_chunks, words, 0, []

    arr = np.frombuffer(raw[: n_samples * 4], dtype=np.int16).reshape(-1, 2)
    block_n = SAMPLE_RATE // 100  # 441 muestras = 10 ms
    n_blocks = n_samples // block_n
    if n_blocks < 5:
        return pcm_chunks, words, 0, []

    mono = arr[: n_blocks * block_n].mean(axis=1).astype(np.float32) / 32768.0
    rms = np.sqrt(np.mean(mono.reshape(n_blocks, block_n) ** 2, axis=1))
    active_blocks = np.where(rms > 0.012)[0]

    # 1. Límites acústicos exactos por sample
    lead_cut_s = 0
    if trim_leading and len(active_blocks) > 0:
        pad_s = int(0.012 * SAMPLE_RATE)  # 12 ms rampa de ataque segura
        lead_cut_s = max(0, int(active_blocks[0] * block_n) - pad_s)
    end_limit_s = n_samples
    if trim_trailing_ms > 0 and len(active_blocks) > 0:
        end_limit_s = min(n_samples, int((active_blocks[-1] + 1) * block_n) + int((trim_trailing_ms / 1000.0) * SAMPLE_RATE))

    # 2. Detectar silencios internos > max_silence_ms buscando la sub-corrida silenciosa contigua
    #    (evita descartar pausas de 330 ms por 1 frame de respiración en el borde, sin cortar consonantes).
    cut_intervals_s: list[tuple[int, int]] = []
    if max_silence_ms > 0:
        for i in range(1, len(words)):
            prev_end_s = int((int(words[i - 1].get("endMs", 0)) / 1000.0) * SAMPLE_RATE)
            cur_start_s = int((int(words[i].get("startMs", 0)) / 1000.0) * SAMPLE_RATE)
            gap_s = cur_start_s - prev_end_s
            in_hook = (prev_end_s / SAMPLE_RATE) < 5.0
            limit_ms = min(max_silence_ms, 130) if in_hook else max_silence_ms
            if gap_s <= int((limit_ms / 1000.0) * SAMPLE_RATE):
                continue
            speech_pad_s = int((0.042 if in_hook else 0.052) * SAMPLE_RATE)
            search_s = max(lead_cut_s, prev_end_s + speech_pad_s)
            search_e = min(end_limit_s, cur_start_s - speech_pad_s)
            if search_e - search_s < int(0.04 * SAMPLE_RATE):
                continue
            b0 = max(0, search_s // block_n)
            b1 = min(n_blocks, search_e // block_n)
            if b1 <= b0:
                continue
            # Sub-corrida contigua más larga de silencio real (rms <= 0.020) dentro del hueco
            best_len = 0
            best_range: tuple[int, int] | None = None
            run_start = -1
            for bi in range(b0, b1):
                if float(rms[bi]) <= 0.020:
                    if run_start < 0:
                        run_start = bi
                else:
                    if run_start >= 0 and (bi - run_start) > best_len:
                        best_len = bi - run_start
                        best_range = (run_start, bi)
                    run_start = -1
            if run_start >= 0 and (b1 - run_start) > best_len:
                best_len = b1 - run_start
                best_range = (run_start, b1)
            if not best_range or best_len < 4:
                continue
            # Conservar 20–30 ms de transición suave dentro del silencio para naturalidad
            keep_inner_blocks = 2 if in_hook else 4
            trim_b0 = best_range[0] + keep_inner_blocks // 2
            trim_b1 = best_range[1] - (keep_inner_blocks - keep_inner_blocks // 2)
            if trim_b1 - trim_b0 < 3:
                continue
            cs = max(lead_cut_s, trim_b0 * block_n)
            ce = min(end_limit_s, trim_b1 * block_n)
            if ce - cs >= int(0.03 * SAMPLE_RATE):
                cut_intervals_s.append((cs, ce))

    # 3. Construir tabla exacta de intervalos conservados en samples
    kept_intervals: list[tuple[int, int, int]] = []
    cursor_s = lead_cut_s
    new_cursor_s = 0
    for cs, ce in cut_intervals_s:
        if cs > cursor_s:
            kept_intervals.append((cursor_s, cs, new_cursor_s))
            new_cursor_s += (cs - cursor_s)
        cursor_s = ce
    if end_limit_s > cursor_s:
        kept_intervals.append((cursor_s, end_limit_s, new_cursor_s))
        new_cursor_s += (end_limit_s - cursor_s)

    if not kept_intervals:
        return pcm_chunks, words, 0, [(0, n_samples, 0)]

    def map_sample(orig_s: int) -> int:
        if orig_s <= kept_intervals[0][0]:
            return 0
        for ks, ke, ns in kept_intervals:
            if orig_s <= ke:
                return ns + max(0, orig_s - ks)
        last_ks, last_ke, last_ns = kept_intervals[-1]
        return last_ns + (last_ke - last_ks)

    out_parts: list[bytes] = []
    for ks, ke, _ in kept_intervals:
        seg = arr[ks:ke].copy()
        fade = min(seg.shape[0] // 2, int(0.005 * SAMPLE_RATE))
        if fade > 2:
            seg[:fade] = (seg[:fade] * np.linspace(0.0, 1.0, fade)[:, None]).astype(np.int16)
            seg[-fade:] = (seg[-fade:] * np.linspace(1.0, 0.0, fade)[:, None]).astype(np.int16)
        out_parts.append(seg.tobytes())

    remapped_words: list[dict[str, Any]] = []
    for w in words:
        nw = dict(w)
        os_idx = int(round((float(w.get("startMs", 0)) / 1000.0) * SAMPLE_RATE))
        oe_idx = int(round((float(w.get("endMs", 0)) / 1000.0) * SAMPLE_RATE))
        ns_ms = round((map_sample(os_idx) / float(SAMPLE_RATE)) * 1000.0)
        ne_ms = max(ns_ms + 25, round((map_sample(oe_idx) / float(SAMPLE_RATE)) * 1000.0))
        nw["startMs"] = int(ns_ms)
        nw["endMs"] = int(ne_ms)
        remapped_words.append(nw)

    trimmed_ms = max(0, round(((n_samples - new_cursor_s) / float(SAMPLE_RATE)) * 1000.0))
    return out_parts, remapped_words, trimmed_ms, kept_intervals


def synthesize_with_directives(
    tokens: list[dict[str, Any]],
    voice: str,
    rate: str,
    pitch: str,
    audio_path: Path,
    normalize: bool,
    allow_multi_voice: bool = False,
    max_silence_ms: int = 0,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], int, str | None, bool, dict[str, Any]]:
    """Sintetiza fragmentos hablados respetando [PAUSA], [EMOCION], [ENFASIS] y consistencia de voz."""
    has_segmented_directives = any(
        tok["kind"] in ("pause", "voice", "emotion", "emphasis") for tok in tokens
    )
    speech_tokens = [tok for tok in tokens if tok["kind"] in ("speech", "emphasis")]
    if not speech_tokens:
        raise ValueError("El guion no contiene texto hablable después de extraer las directivas.")

    cues: list[dict[str, Any]] = []
    default_music_mood: str | None = None
    total_pause_ms = 0
    base_rate_num = parse_percent(rate)
    base_pitch_num = parse_hz(pitch)
    emotions_applied: list[str] = []
    locked_voice_attempts = 0
    emphasis_count = 0
    resolved_primary_voice = resolve_voice_alias(voice, DEFAULT_VOICE)

    if not has_segmented_directives:
        joined_text = " ".join(tok["text"] for tok in speech_tokens)
        words = asyncio.run(synthesize(joined_text, resolved_primary_voice, rate, pitch, audio_path))
        ffmpeg_bin_simple = find_ffmpeg_binary()
        trimmed_ms = 0
        kept_intervals: list[tuple[int, int, int]] = []
        sync_audit: dict[str, Any] | None = None
        normalized = False
        if max_silence_ms > 0 and ffmpeg_bin_simple and words:
            tmp_simple = tempfile.mkdtemp(prefix="iavideo_tts_simple_")
            try:
                pcm, _dur = decode_mp3_to_pcm_bytes(ffmpeg_bin_simple, audio_path, tmp_simple, 0)
                pcm_parts, words, trimmed_ms, kept_intervals = trim_pcm_and_shift_words(
                    [pcm], words, max_silence_ms=max_silence_ms, trim_leading=True, trim_trailing_ms=280
                )
                normalized = write_pcm_to_mp3(ffmpeg_bin_simple, pcm_parts, audio_path, tmp_simple, normalize)
                vad_first_ms, vad_last_ms, mp3_total_ms = measure_mp3_vad_bounds_ms(ffmpeg_bin_simple, audio_path)
                encoder_delay_ms = 0
                if words and vad_last_ms > vad_first_ms:
                    encoder_delay_ms = vad_first_ms - int(words[0]["startMs"])
                    if 12 < abs(encoder_delay_ms) <= 180:
                        for w in words:
                            w["startMs"] = max(0, int(w["startMs"]) + encoder_delay_ms)
                            w["endMs"] = max(w["startMs"] + 25, int(w["endMs"]) + encoder_delay_ms)
                sync_audit = {
                    "sampleExact": True,
                    "trimmedMs": trimmed_ms,
                    "keptIntervalsCount": len(kept_intervals),
                    "encoderDelayMs": encoder_delay_ms,
                    "vadFirstSpeechMs": vad_first_ms,
                    "vadLastSpeechMs": vad_last_ms,
                    "mp3TotalMs": mp3_total_ms,
                    "startDriftMs": abs(int(words[0]["startMs"]) - vad_first_ms) if words else 0,
                    "endDriftMs": abs(int(words[-1]["endMs"]) - vad_last_ms) if words else 0,
                }
            finally:
                shutil.rmtree(tmp_simple, ignore_errors=True)
        else:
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
        perf = {
            "primaryVoice": resolved_primary_voice,
            "voiceLocked": not allow_multi_voice,
            "allowMultiVoice": allow_multi_voice,
            "metadata": VOICE_METADATA.get(resolved_primary_voice, {"gender": "unknown", "locale": "es", "timbre": "custom"}),
            "emotionsApplied": emotions_applied,
            "emphasisCount": emphasis_count,
            "lockedVoiceAttempts": locked_voice_attempts,
            "honestEdgeTtsNote": HONEST_EDGE_TTS_LIMITATION,
            **({"syncAudit": sync_audit} if sync_audit is not None else {}),
        }
        return merge_split_decimal_words(words), cues, 0, default_music_mood, normalized, perf

    ffmpeg_bin = find_ffmpeg_binary()
    if not ffmpeg_bin:
        raise RuntimeError("Se encontraron directivas segmentadas pero falta ffmpeg para unir los segmentos.")

    tmp_dir = tempfile.mkdtemp(prefix="iavideo_tts_")
    try:
        all_words: list[dict[str, Any]] = []
        pcm_chunks: list[bytes] = []
        offset_ms = 0
        seg_idx = 0
        current_voice = resolved_primary_voice
        current_rate = base_rate_num
        current_pitch = base_pitch_num
        current_emotion = "autoridad"

        def append_silence(ms: int) -> None:
            nonlocal offset_ms, total_pause_ms
            if ms <= 0:
                return
            eff_ms = min(int(ms), int(max_silence_ms)) if max_silence_ms > 0 else int(ms)
            if eff_ms <= 0:
                return
            n_frames = max(1, round((eff_ms / 1000.0) * SAMPLE_RATE))
            pcm_chunks.append(b"\x00" * (n_frames * 4))
            offset_ms += eff_ms
            total_pause_ms += eff_ms

        for tok in tokens:
            kind = tok["kind"]
            if kind == "voice":
                requested_voice = resolve_voice_alias(str(tok.get("value", "")), resolved_primary_voice)
                if allow_multi_voice or requested_voice == resolved_primary_voice:
                    current_voice = requested_voice
                    cues.append({"type": "voice", "value": current_voice, "atMs": offset_ms})
                else:
                    locked_voice_attempts += 1
                    cues.append({
                        "type": "voice_locked",
                        "value": resolved_primary_voice,
                        "ignoredRequestedVoice": requested_voice,
                        "atMs": offset_ms,
                    })
            elif kind == "emotion":
                emo = str(tok.get("value", "autoridad"))
                prof = EMOTION_PROFILES.get(emo, EMOTION_PROFILES["autoridad"])
                current_emotion = emo
                current_rate = base_rate_num + int(prof["rate_delta"])
                current_pitch = base_pitch_num + int(prof["pitch_delta"])
                if emo not in emotions_applied:
                    emotions_applied.append(emo)
                cues.append({
                    "type": "emotion",
                    "value": emo,
                    "rate": format_percent(current_rate),
                    "pitch": format_hz(current_pitch),
                    "atMs": offset_ms,
                })
                if seg_idx > 0:
                    pre_ms = int(prof["pre_ms"])
                    if max_silence_ms > 0 and offset_ms < 5000:
                        pre_ms = min(pre_ms, 65)
                    append_silence(pre_ms)
            elif kind == "emphasis":
                emphasis_count += 1
                append_silence(85)
                seg_mp3 = Path(tmp_dir) / f"seg_{seg_idx}.mp3"
                emph_rate = format_percent(current_rate - 4)
                emph_pitch = format_hz(current_pitch + 2)
                if not re.search(r"[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü]", str(tok.get("text") or "")):
                    continue
                seg_words = asyncio.run(synthesize(tok["text"], current_voice, emph_rate, emph_pitch, seg_mp3))
                pcm, seg_dur_ms = decode_mp3_to_pcm_bytes(ffmpeg_bin, seg_mp3, tmp_dir, seg_idx)
                seg_s0, seg_s1 = detect_pcm_speech_bounds_samples(pcm)
                if max_silence_ms > 0 and seg_s1 > seg_s0 and seg_words:
                    pad_s = int(0.012 * SAMPLE_RATE)
                    cs0 = max(0, seg_s0 - pad_s)
                    cs1 = min(len(pcm) // 4, seg_s1 + pad_s)
                    pcm = pcm[cs0 * 4 : cs1 * 4]
                    seg_dur_ms = round(((cs1 - cs0) / float(SAMPLE_RATE)) * 1000.0)
                    lead_shift_ms = round((cs0 / float(SAMPLE_RATE)) * 1000.0)
                    for w in seg_words:
                        w["startMs"] = max(0, int(w["startMs"]) - lead_shift_ms)
                        w["endMs"] = max(w["startMs"] + 25, min(seg_dur_ms, int(w["endMs"]) - lead_shift_ms))
                for w in seg_words:
                    all_words.append(
                        {
                            "word": w["word"],
                            "startMs": int(w["startMs"]) + offset_ms,
                            "endMs": int(w["endMs"]) + offset_ms,
                            "speaker": current_voice,
                            "emotion": current_emotion,
                            "emphasized": True,
                        }
                    )
                pcm_chunks.append(pcm)
                cues.append({"type": "emphasis", "value": tok["text"], "atMs": offset_ms})
                offset_ms += seg_dur_ms
                seg_idx += 1
                append_silence(65)
            elif kind == "speech":
                if not re.search(r"[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü]", str(tok.get("text") or "")):
                    continue
                seg_mp3 = Path(tmp_dir) / f"seg_{seg_idx}.mp3"
                seg_words = asyncio.run(
                    synthesize(
                        tok["text"],
                        current_voice,
                        format_percent(current_rate),
                        format_hz(current_pitch),
                        seg_mp3,
                    )
                )
                pcm, seg_dur_ms = decode_mp3_to_pcm_bytes(ffmpeg_bin, seg_mp3, tmp_dir, seg_idx)
                # v10.0 — Alinear cada segmento en PCM lineal antes de concatenar (evita deriva acumulada)
                if max_silence_ms > 0 and seg_words:
                    seg_s0, seg_s1 = detect_pcm_speech_bounds_samples(pcm)
                    if seg_s1 > seg_s0:
                        pad_s = int(0.012 * SAMPLE_RATE)
                        cs0 = max(0, seg_s0 - pad_s)
                        cs1 = min(len(pcm) // 4, seg_s1 + pad_s)
                        pcm = pcm[cs0 * 4 : cs1 * 4]
                        seg_dur_ms = round(((cs1 - cs0) / float(SAMPLE_RATE)) * 1000.0)
                        lead_shift_ms = round((cs0 / float(SAMPLE_RATE)) * 1000.0)
                        for w in seg_words:
                            w["startMs"] = max(0, int(w["startMs"]) - lead_shift_ms)
                            w["endMs"] = max(w["startMs"] + 25, min(seg_dur_ms, int(w["endMs"]) - lead_shift_ms))
                for w in seg_words:
                    all_words.append(
                        {
                            "word": w["word"],
                            "startMs": int(w["startMs"]) + offset_ms,
                            "endMs": int(w["endMs"]) + offset_ms,
                            "speaker": current_voice,
                            "emotion": current_emotion,
                        }
                    )
                pcm_chunks.append(pcm)
                offset_ms += seg_dur_ms
                seg_idx += 1
            elif kind == "pause":
                append_silence(int(tok["ms"]))
            else:
                if kind == "music" and default_music_mood is None:
                    default_music_mood = tok["value"]
                cues.append({"type": kind, "value": tok["value"], "atMs": offset_ms})

        kept_intervals: list[tuple[int, int, int]] = []
        trimmed_ms = 0
        if max_silence_ms > 0:
            pcm_chunks, all_words, trimmed_ms, kept_intervals = trim_pcm_and_shift_words(
                pcm_chunks, all_words, max_silence_ms=max_silence_ms, trim_leading=True, trim_trailing_ms=280
            )
        applied_norm = write_pcm_to_mp3(ffmpeg_bin, pcm_chunks, audio_path, tmp_dir, normalize)
        vad_first_ms, vad_last_ms, mp3_total_ms = measure_mp3_vad_bounds_ms(ffmpeg_bin, audio_path)
        encoder_delay_ms = 0
        if all_words and vad_last_ms > vad_first_ms:
            encoder_delay_ms = vad_first_ms - int(all_words[0]["startMs"])
            if abs(encoder_delay_ms) <= 180 and abs(encoder_delay_ms) > 12:
                for w in all_words:
                    w["startMs"] = max(0, int(w["startMs"]) + encoder_delay_ms)
                    w["endMs"] = max(w["startMs"] + 25, int(w["endMs"]) + encoder_delay_ms)
            # Re-estirar linealmente solo si existe deriva residual acumulada > 45 ms en el final
            cur_span = int(all_words[-1]["endMs"]) - int(all_words[0]["startMs"])
            vad_span = vad_last_ms - vad_first_ms
            if cur_span > 500 and vad_span > 500 and abs(int(all_words[-1]["endMs"]) - vad_last_ms) > 45:
                scale = vad_span / float(cur_span)
                if 0.88 <= scale <= 1.12:
                    t0 = int(all_words[0]["startMs"])
                    for w in all_words:
                        w["startMs"] = max(0, round(vad_first_ms + (int(w["startMs"]) - t0) * scale))
                        w["endMs"] = max(w["startMs"] + 25, round(vad_first_ms + (int(w["endMs"]) - t0) * scale))
        start_drift = abs(int(all_words[0]["startMs"]) - vad_first_ms) if all_words else 0
        end_drift = abs(int(all_words[-1]["endMs"]) - vad_last_ms) if all_words else 0
        perf = {
            "primaryVoice": resolved_primary_voice,
            "voiceLocked": not allow_multi_voice,
            "allowMultiVoice": allow_multi_voice,
            "metadata": VOICE_METADATA.get(resolved_primary_voice, {"gender": "unknown", "locale": "es", "timbre": "custom"}),
            "emotionsApplied": emotions_applied,
            "emphasisCount": emphasis_count,
            "lockedVoiceAttempts": locked_voice_attempts,
            "honestEdgeTtsNote": HONEST_EDGE_TTS_LIMITATION,
            "syncAudit": {
                "sampleExact": True,
                "trimmedMs": trimmed_ms,
                "keptIntervalsCount": len(kept_intervals),
                "encoderDelayMs": encoder_delay_ms,
                "vadFirstSpeechMs": vad_first_ms,
                "vadLastSpeechMs": vad_last_ms,
                "mp3TotalMs": mp3_total_ms,
                "startDriftMs": start_drift,
                "endDriftMs": end_drift,
            },
        }
        return all_words, cues, total_pause_ms, default_music_mood, applied_norm, perf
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
        "--allow-multi-voice",
        action="store_true",
        help="Permite cambiar de voz con [VOZ: ...] (útil en podcast; desactivado por defecto).",
    )
    parser.add_argument(
        "--max-silence-ms",
        type=int,
        default=0,
        help="Tope máximo por pausa/silencio entre frases en ms (ej. 180 para Shorts ágiles).",
    )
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

    resolved_voice = resolve_voice_alias(args.voice, DEFAULT_VOICE)
    try:
        words, cues, total_pause_ms, default_music_mood, normalized, voice_perf = synthesize_with_directives(
            tokens=tokens,
            voice=resolved_voice,
            rate=args.rate,
            pitch=args.pitch,
            audio_path=audio_path,
            normalize=not args.no_normalize,
            allow_multi_voice=bool(args.allow_multi_voice),
            max_silence_ms=max(0, int(args.max_silence_ms or 0)),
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
        "voice": resolved_voice,
        "durationMs": duration_ms,
        "wordCount": len(words),
        "normalized": normalized,
        "totalPauseMs": total_pause_ms,
        "voicePerformance": voice_perf,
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
        "voicePerformance": voice_perf,
        "cues": cues,
    }
    cues_path.write_text(
        json.dumps(cues_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    result = {
        "slug": slug,
        "voice": resolved_voice,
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
        "emotionsApplied": voice_perf["emotionsApplied"],
        "emphasisCount": voice_perf["emphasisCount"],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
