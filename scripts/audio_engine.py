#!/usr/bin/env python3
"""
Motor de Audio Profesional ($0, 100% local) para IAvideo Studio 3.0.
- Decodifica narración (audio.mp3) con ffmpeg.
- Soporta moods en inglés y español (tension, calma, epica, curiosidad).
- Soporta transiciones de mood si [MUSICA: ...] cambia a mitad del guion (script_cues.json).
- Sintetiza 12 SFX estéreo + alias ES/EN (whoosh, impact, riser, heartbeat/latido,
  ecg_beep/monitor_ecg, door/puerta, ui_pop, wind_gust/viento, frenazo, alarma,
  notificacion, golpe_banner).
- Inyecta automáticamente SFX de script_cues.json, escenas, cortes y golpe_banner.
- Aplica sidechain ducking guiado por la envolvente de voz, fades, limitador soft-knee y loudnorm (-16 LUFS).
- Genera public/proyectos/<slug>/audio_mix.mp3 y audio_report.json.
"""

from __future__ import annotations

import argparse
import datetime
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
from typing import Any

import numpy as np

SAMPLE_RATE = 44100
PROJECT_ROOT = Path(__file__).resolve().parent.parent

MOOD_ALIASES: dict[str, str] = {
    "none": "none",
    "ninguna": "none",
    "sin_musica": "none",
    "science_doc": "science_doc",
    "curiosidad": "science_doc",
    "cinematic": "cinematic",
    "epica": "cinematic",
    "épica": "cinematic",
    "suspense": "suspense",
    "tension": "suspense",
    "tensión": "suspense",
    "emotional": "emotional",
    "emocional": "emotional",
    "energetic": "energetic",
    "energetica": "energetic",
    "energética": "energetic",
    "ambient": "ambient",
    "calma": "ambient",
}

SFX_ALIASES: dict[str, str] = {
    "whoosh": "whoosh",
    "transicion": "whoosh",
    "impact": "impact",
    "impacto": "impact",
    "riser": "riser",
    "heartbeat": "heartbeat",
    "latido": "heartbeat",
    "ecg_beep": "ecg_beep",
    "monitor_ecg": "ecg_beep",
    "monitor": "ecg_beep",
    "door": "door",
    "puerta": "door",
    "wind_gust": "wind_gust",
    "viento": "wind_gust",
    "ui_pop": "ui_pop",
    "pop": "ui_pop",
    "frenazo": "frenazo",
    "alarma": "alarma",
    "notificacion": "notificacion",
    "notificación": "notificacion",
    "golpe_banner": "golpe_banner",
    "banner_hit": "golpe_banner",
    "sub_drop": "sub_drop",
    "subdrop": "sub_drop",
    "rumble": "rumble",
    "retumbo": "rumble",
    "terremoto": "rumble",
    "electric_zap": "electric_zap",
    "relampago": "electric_zap",
    "relámpago": "electric_zap",
    "rayo": "electric_zap",
    "energia": "electric_zap",
    "energía": "electric_zap",
    "footsteps": "footsteps",
    "pasos": "footsteps",
    "paper_flip": "paper_flip",
    "papel": "paper_flip",
    "keyboard": "keyboard",
    "teclado": "keyboard",
    "water_splash": "water_splash",
    "agua": "water_splash",
    "thunder": "thunder",
    "trueno": "thunder",
    "clock_tick": "clock_tick",
    "reloj": "clock_tick",
}

AMBIENT_ALIASES: dict[str, str] = {
    "none": "none",
    "ninguno": "none",
    "espacio": "espacio",
    "space": "espacio",
    "ciudad": "ciudad",
    "city": "ciudad",
    "oceano": "oceano",
    "ocean": "oceano",
    "tormenta": "tormenta",
    "storm": "tormenta",
    "laboratorio": "laboratorio",
    "lab": "laboratorio",
    "hospital": "hospital",
    "bosque": "bosque",
    "forest": "bosque",
}


def build_ambient_bed(n_samples: int, ambient_name: str) -> np.ndarray:
    kind = AMBIENT_ALIASES.get((ambient_name or "none").strip().lower(), "none")
    if kind == "none" or n_samples <= 0:
        return np.zeros((n_samples, 2), dtype=np.float32)

    rng = np.random.default_rng(77)
    t = np.arange(n_samples, dtype=np.float32) / SAMPLE_RATE
    if kind == "espacio":
        drone = np.sin(2.0 * np.pi * 48.0 * t) * 0.3 + np.sin(2.0 * np.pi * 72.5 * t) * 0.2
        shimmer = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 220) * 0.4
        left = (drone + shimmer) * 0.45
        right = (drone + np.roll(shimmer, 400)) * 0.45
        return np.stack([left, right], axis=1)
    if kind == "tormenta":
        rain = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 18) * 0.32
        wind = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 120) * (0.4 + 0.3 * np.sin(2.0 * np.pi * 0.12 * t))
        return np.stack([rain + wind, np.roll(rain, 220) + wind * 0.9], axis=1)
    if kind == "oceano":
        swell = 0.35 + 0.35 * np.sin(2.0 * np.pi * 0.11 * t)
        surf = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 55) * swell * 0.55
        return np.stack([surf, np.roll(surf, 600)], axis=1)
    if kind == "bosque":
        breeze = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 90) * 0.28
        chirp_env = np.maximum(0.0, np.sin(2.0 * np.pi * 0.35 * t)) ** 24
        chirp = np.sin(2.0 * np.pi * (2400 + 300 * np.sin(2.0 * np.pi * 12 * t)) * t) * chirp_env * 0.08
        return np.stack([breeze + chirp, breeze + np.roll(chirp, 1500)], axis=1)
    if kind in ("laboratorio", "hospital"):
        hum = (np.sin(2.0 * np.pi * 60.0 * t) * 0.18 + np.sin(2.0 * np.pi * 120.0 * t) * 0.08)
        air = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 140) * 0.22
        return np.stack([hum + air, hum + np.roll(air, 300)], axis=1)
    # ciudad
    rumble = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 160) * 0.55
    return np.stack([rumble, np.roll(rumble, 260)], axis=1)


def normalize_mood(raw: str | None) -> str:
    if not raw:
        return "science_doc"
    key = raw.strip().lower()
    return MOOD_ALIASES.get(key, "science_doc")


def normalize_sfx(raw: str | None) -> str:
    if not raw:
        return "whoosh"
    key = raw.strip().lower()
    return SFX_ALIASES.get(key, "whoosh")


def find_ffmpeg_binary() -> str | None:
    remotion_dir = PROJECT_ROOT / "node_modules" / "@remotion"
    if remotion_dir.is_dir():
        for candidate in remotion_dir.glob("compositor-*/ffmpeg*"):
            if candidate.is_file() and candidate.name.lower() in ("ffmpeg", "ffmpeg.exe"):
                return str(candidate)
    return shutil.which("ffmpeg")


def decode_to_stereo_float(ffmpeg_bin: str, input_path: Path) -> np.ndarray:
    tmp_wav = ""
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_wav = tmp.name
        cmd = [
            ffmpeg_bin, "-y", "-v", "error", "-i", str(input_path),
            "-ac", "2", "-ar", str(SAMPLE_RATE), "-c:a", "pcm_s16le", tmp_wav,
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=120)
        if res.returncode != 0:
            raise RuntimeError(f"ffmpeg decode falló: {res.stderr.decode('utf-8', errors='replace')}")
        with wave.open(tmp_wav, "rb") as wf:
            raw = wf.readframes(wf.getnframes())
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        return data.reshape((-1, 2))
    finally:
        if tmp_wav and os.path.exists(tmp_wav):
            try:
                os.unlink(tmp_wav)
            except OSError:
                pass


def encode_stereo_mp3(ffmpeg_bin: str, stereo: np.ndarray, output_path: Path) -> None:
    clipped = np.clip(stereo, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    tmp_wav = ""
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_wav = tmp.name
        with wave.open(tmp_wav, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SAMPLE_RATE)
            wf.writeframes(pcm.tobytes())
        cmd = [
            ffmpeg_bin, "-y", "-v", "error", "-i", tmp_wav,
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar", str(SAMPLE_RATE), "-b:a", "192k", str(output_path),
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=180)
        if res.returncode != 0:
            raise RuntimeError(f"ffmpeg encode falló: {res.stderr.decode('utf-8', errors='replace')}")
    finally:
        if tmp_wav and os.path.exists(tmp_wav):
            try:
                os.unlink(tmp_wav)
            except OSError:
                pass


def rms_db(signal: np.ndarray) -> float:
    rms = float(np.sqrt(np.mean(signal.astype(np.float64) ** 2))) if signal.size else 0.0
    return round(20.0 * math.log10(rms), 1) if rms > 1e-6 else -96.0


def peak_db(signal: np.ndarray) -> float:
    pk = float(np.max(np.abs(signal))) if signal.size else 0.0
    return round(20.0 * math.log10(pk), 1) if pk > 1e-6 else -96.0


def smooth_moving_avg(x: np.ndarray, window: int) -> np.ndarray:
    if window <= 1:
        return x
    kernel = np.ones(window, dtype=np.float32) / float(window)
    return np.convolve(x, kernel, mode="same")


def synth_music_bed(n_samples: int, mood: str) -> np.ndarray:
    canonical = normalize_mood(mood)
    if canonical == "none" or n_samples <= 0:
        return np.zeros((n_samples, 2), dtype=np.float32)

    t = np.arange(n_samples, dtype=np.float32) / float(SAMPLE_RATE)

    progressions: dict[str, list[tuple[float, ...]]] = {
        "science_doc": [(110.0, 164.81, 220.0, 261.63), (87.31, 130.81, 174.61, 220.0), (130.81, 196.0, 246.94, 329.63), (98.0, 146.83, 196.0, 246.94)],
        "cinematic": [(98.0, 146.83, 196.0, 293.66), (73.42, 110.0, 146.83, 220.0), (82.41, 123.47, 164.81, 246.94), (110.0, 164.81, 220.0, 329.63)],
        "suspense": [(65.41, 98.0, 155.56, 196.0), (61.74, 92.5, 146.83, 185.0), (65.41, 103.83, 155.56, 207.65), (58.27, 87.31, 138.59, 174.61)],
        "emotional": [(130.81, 164.81, 196.0, 246.94), (110.0, 130.81, 164.81, 220.0), (87.31, 130.81, 174.61, 220.0), (98.0, 146.83, 196.0, 246.94)],
        "energetic": [(146.83, 220.0, 261.63, 329.63), (116.54, 174.61, 220.0, 293.66), (130.81, 196.0, 246.94, 329.63), (110.0, 164.81, 220.0, 261.63)],
        "ambient": [(110.0, 164.81, 246.94), (98.0, 146.83, 220.0), (87.31, 130.81, 196.0), (98.0, 146.83, 246.94)],
    }
    chords = progressions.get(canonical, progressions["science_doc"])
    bar_sec = 4.0 if canonical != "energetic" else 2.5
    pulse_hz = 2.0 if canonical == "energetic" else (1.0 if canonical == "science_doc" else 0.5)
    arp_hz = 4.0 if canonical == "energetic" else (2.0 if canonical in ("science_doc", "cinematic") else 1.0)

    left = np.zeros(n_samples, dtype=np.float32)
    right = np.zeros(n_samples, dtype=np.float32)

    bar_samples = int(bar_sec * SAMPLE_RATE)
    num_bars = math.ceil(n_samples / float(bar_samples))

    for bar_idx in range(num_bars):
        start = bar_idx * bar_samples
        end = min(n_samples, start + bar_samples)
        length = end - start
        if length <= 0:
            continue
        bt = np.arange(length, dtype=np.float32) / float(SAMPLE_RATE)
        env = np.sin(np.pi * np.clip(bt / max(0.01, bar_sec), 0.0, 1.0)) ** 0.35
        chord = chords[bar_idx % len(chords)]

        pad_l = np.zeros(length, dtype=np.float32)
        pad_r = np.zeros(length, dtype=np.float32)
        for idx, freq in enumerate(chord):
            mid_f = freq * 2.0 if freq < 180.0 else freq
            detune = 0.45 + idx * 0.2
            pad_l += np.sin(2.0 * np.pi * (mid_f - detune) * bt) * (0.28 / len(chord))
            pad_r += np.sin(2.0 * np.pi * (mid_f + detune) * bt) * (0.28 / len(chord))
            pad_l += np.sin(2.0 * np.pi * mid_f * 2.0 * bt) * (0.12 / len(chord))
            pad_r += np.sin(2.0 * np.pi * mid_f * 2.0 * bt) * (0.12 / len(chord))

        arp_freqs = [f * 2.0 if f < 200.0 else f for f in chord]
        step_idx = (bt * arp_hz).astype(np.int32)
        step_phase = (bt * arp_hz) % 1.0
        step_env = np.exp(-step_phase * (5.2 if canonical == "energetic" else 3.8)) * (1.0 - np.exp(-step_phase * 45.0))
        arp_wave = np.zeros(length, dtype=np.float32)
        for note_i, af in enumerate(arp_freqs):
            mask = (step_idx % len(arp_freqs)) == note_i
            arp_wave = np.where(mask, np.sin(2.0 * np.pi * af * bt) + 0.25 * np.sin(2.0 * np.pi * af * 2.0 * bt), arp_wave)
        arp_gain = 0.24 if canonical in ("science_doc", "cinematic", "energetic") else 0.14
        arp = arp_wave * step_env * arp_gain

        sub = (np.sin(2.0 * np.pi * chord[0] * bt) * 0.22 + np.sin(2.0 * np.pi * chord[0] * 2.0 * bt) * 0.08)
        left[start:end] += (pad_l + sub) * env + arp * 0.9
        right[start:end] += (pad_r + sub) * env + np.roll(arp, 260) * 0.9

    if canonical in ("science_doc", "cinematic", "energetic", "suspense"):
        phase = (t * pulse_hz) % 1.0
        pulse_env = np.exp(-phase * (7.5 if canonical == "energetic" else 5.2))
        pulse_tone = np.sin(2.0 * np.pi * 82.0 * t) * pulse_env * (0.28 if canonical == "energetic" else 0.18)
        left += pulse_tone
        right += pulse_tone

    stereo = np.stack([left, right], axis=1)
    max_abs = float(np.max(np.abs(stereo))) or 1.0
    return (stereo / max_abs) * 0.85


def build_music_with_cues(
    n_samples: int,
    base_mood: str,
    music_cues: list[dict[str, Any]],
) -> np.ndarray:
    """Genera pista musical continua; hace crossfade de 1.2 s si cambian moods mid-script."""
    if not music_cues:
        return synth_music_bed(n_samples, base_mood)

    segments: list[tuple[int, str]] = [(0, normalize_mood(base_mood))]
    for cue in sorted(music_cues, key=lambda c: int(c.get("atMs", 0))):
        idx = max(0, min(n_samples - 1, int((int(cue.get("atMs", 0)) / 1000.0) * SAMPLE_RATE)))
        mood = normalize_mood(str(cue.get("value", "")))
        if mood != segments[-1][1]:
            if idx - segments[-1][0] < SAMPLE_RATE:
                segments[-1] = (segments[-1][0], mood)
            else:
                segments.append((idx, mood))

    if len(segments) == 1:
        return synth_music_bed(n_samples, segments[0][1])

    cache: dict[str, np.ndarray] = {}
    for _, m in segments:
        if m not in cache:
            cache[m] = synth_music_bed(n_samples, m)

    out = np.zeros((n_samples, 2), dtype=np.float32)
    xfade = int(1.2 * SAMPLE_RATE)
    for i, (start_idx, mood) in enumerate(segments):
        end_idx = segments[i + 1][0] if i + 1 < len(segments) else n_samples
        track = cache[mood]
        out[start_idx:end_idx] = track[start_idx:end_idx]
        if i > 0:
            blend_n = min(xfade, end_idx - start_idx, start_idx)
            if blend_n > 0:
                prev_track = cache[segments[i - 1][1]]
                w = np.linspace(0.0, 1.0, blend_n, dtype=np.float32)[:, None]
                out[start_idx : start_idx + blend_n] = (
                    prev_track[start_idx : start_idx + blend_n] * (1.0 - w)
                    + track[start_idx : start_idx + blend_n] * w
                )
    return out


def synth_sfx(kind: str) -> np.ndarray:
    canonical = normalize_sfx(kind)
    rng = np.random.default_rng(42)

    if canonical == "whoosh":
        dur = 0.42
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        env = np.sin(np.pi * (t / dur)) ** 1.4
        filtered = smooth_moving_avg(noise, 18) * env * 0.55
        pan = np.linspace(0.2, 1.0, n, dtype=np.float32)
        return np.stack([filtered * (1.2 - pan), filtered * pan], axis=1)

    if canonical == "impact":
        dur = 0.65
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq = 120.0 * np.exp(-t * 6.0) + 32.0
        phase = np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)
        boom = np.sin(phase) * np.exp(-t * 5.2)
        crack = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 6) * np.exp(-t * 20.0) * 0.4
        mono = (boom * 0.85 + crack) * 0.8
        return np.stack([mono, mono], axis=1)

    if canonical == "riser":
        dur = 1.2
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq = 140.0 + (t / dur) ** 2 * 520.0
        phase = np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)
        env = (t / dur) ** 1.8 * np.exp(-np.maximum(0.0, t - dur + 0.08) * 35.0)
        mono = np.sin(phase) * env * 0.42
        return np.stack([mono, mono], axis=1)

    if canonical == "heartbeat":
        dur = 0.55
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        b1 = np.sin(2.0 * np.pi * 55.0 * t) * np.exp(-t * 16.0)
        t2 = np.maximum(0.0, t - 0.18)
        b2 = np.where(t >= 0.18, np.sin(2.0 * np.pi * 50.0 * t2) * np.exp(-t2 * 18.0) * 0.72, 0.0)
        mono = (b1 + b2) * 0.75
        return np.stack([mono, mono], axis=1)

    if canonical == "ecg_beep":
        dur = 0.16
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        env = np.sin(np.pi * (t / dur)) ** 0.5
        mono = np.sin(2.0 * np.pi * 980.0 * t) * env * 0.25
        return np.stack([mono, mono], axis=1)

    if canonical == "door":
        dur = 0.35
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        thud = np.sin(2.0 * np.pi * 90.0 * t) * np.exp(-t * 18.0)
        knock = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 10) * np.exp(-t * 24.0)
        mono = (thud * 0.65 + knock * 0.45) * 0.75
        return np.stack([mono, mono], axis=1)

    if canonical == "wind_gust":
        dur = 1.6
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0, 1, n).astype(np.float32)
        env = np.sin(np.pi * (t / dur)) ** 1.1
        bed = smooth_moving_avg(noise, 34) * env * 0.65
        return np.stack([bed, np.roll(bed, 120)], axis=1)

    if canonical == "frenazo":
        dur = 0.78
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        screech_f = 1850.0 * np.exp(-t * 1.9) + 420.0
        screech_phase = np.cumsum(2.0 * np.pi * screech_f / SAMPLE_RATE)
        screech = np.sin(screech_phase) * np.exp(-t * 4.2) * 0.24
        skid = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 4) * np.exp(-t * 5.0) * 0.36
        thud_t = np.maximum(0.0, t - 0.16)
        thud = np.where(t >= 0.16, np.sin(2.0 * np.pi * 58.0 * thud_t) * np.exp(-thud_t * 9.0) * 0.8, 0.0)
        mono = screech + skid + thud
        return np.stack([mono, mono], axis=1)

    if canonical == "alarma":
        dur = 0.72
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        beep_gate = ((t % 0.18) < 0.11).astype(np.float32)
        tone = (np.sin(2.0 * np.pi * 880.0 * t) * 0.55 + np.sin(2.0 * np.pi * 1320.0 * t) * 0.28)
        mono = tone * beep_gate * 0.32
        return np.stack([mono, mono], axis=1)

    if canonical == "notificacion":
        dur = 0.36
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        n1 = np.sin(2.0 * np.pi * 880.0 * t) * np.exp(-t * 18.0)
        t2 = np.maximum(0.0, t - 0.10)
        n2 = np.where(t >= 0.10, np.sin(2.0 * np.pi * 1318.5 * t2) * np.exp(-t2 * 14.0), 0.0)
        mono = (n1 * 0.55 + n2 * 0.75) * 0.42
        return np.stack([mono, mono], axis=1)

    if canonical == "golpe_banner":
        dur = 0.18
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        pop_f = 240.0 * np.exp(-t * 16.0) + 95.0
        pop_phase = np.cumsum(2.0 * np.pi * pop_f / SAMPLE_RATE)
        pop = np.sin(pop_phase) * np.exp(-t * 18.0) * 0.65
        snap = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 5) * np.exp(-t * 42.0) * 0.32
        mono = pop + snap
        return np.stack([mono, mono], axis=1)

    if canonical == "sub_drop":
        dur = 1.45
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq = 96.0 * np.exp(-t * 1.45) + 26.0
        phase = np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)
        env = np.minimum(1.0, t / 0.03) * np.exp(-t * 1.8)
        sub = (np.sin(phase) * 0.85 + np.tanh(np.sin(phase) * 2.2) * 0.25) * env
        return np.stack([sub, sub], axis=1)

    if canonical == "rumble":
        dur = 1.8
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        low = smooth_moving_avg(noise, 140) * 1.8
        sub_osc = np.sin(2.0 * np.pi * 42.0 * t + np.sin(2.0 * np.pi * 3.2 * t) * 1.2) * 0.45
        env = np.sin(np.pi * (t / dur)) ** 0.75
        mono = np.tanh((low + sub_osc) * env * 1.15) * 0.78
        return np.stack([mono, np.roll(mono, 180)], axis=1)

    if canonical == "electric_zap":
        dur = 0.42
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        carrier = np.sin(2.0 * np.pi * (420.0 + 1800.0 * np.exp(-t * 9.0)) * t)
        crackle = rng.normal(0.0, 1.0, n).astype(np.float32)
        crackle = smooth_moving_avg(crackle, 4) - smooth_moving_avg(crackle, 22)
        gate = (np.sin(2.0 * np.pi * 34.0 * t) > -0.2).astype(np.float32)
        env = np.exp(-t * 5.2) * gate
        mono = np.tanh((carrier * 0.35 + crackle * 1.2) * env) * 0.55
        return np.stack([mono, np.roll(mono, 90)], axis=1)

    if canonical == "footsteps":
        dur = 0.65
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        step1 = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 12) * np.exp(-t * 24.0)
        t2 = np.maximum(0.0, t - 0.32)
        step2 = np.where(t >= 0.32, smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 12) * np.exp(-t2 * 24.0), 0.0)
        mono = (step1 + step2 * 0.9) * 0.65
        return np.stack([mono, mono], axis=1)

    if canonical == "paper_flip":
        dur = 0.28
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        crisp = rng.normal(0, 1, n).astype(np.float32)
        crisp = smooth_moving_avg(crisp, 3) - smooth_moving_avg(crisp, 15)
        mono = crisp * np.sin(np.pi * (t / dur)) ** 0.9 * 0.5
        return np.stack([mono, np.roll(mono, 40)], axis=1)

    if canonical == "keyboard":
        dur = 0.45
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        mono = np.zeros(n, dtype=np.float32)
        for off in (0.02, 0.11, 0.21, 0.31, 0.39):
            tt = np.maximum(0.0, t - off)
            mono += np.where(t >= off, np.sin(2.0 * np.pi * 1650.0 * tt) * np.exp(-tt * 70.0) * 0.25, 0.0)
        return np.stack([mono, mono], axis=1)

    if canonical == "water_splash":
        dur = 0.72
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 9)
        mono = noise * np.exp(-t * 4.5) * 0.65
        return np.stack([mono, np.roll(mono, 110)], axis=1)

    if canonical == "thunder":
        dur = 1.9
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        crack = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 6) * np.exp(-t * 11.0) * 0.55
        boom = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 140) * np.exp(-t * 1.4) * 1.4
        mono = np.tanh((crack + boom) * 0.9) * 0.8
        return np.stack([mono, np.roll(mono, 260)], axis=1)

    if canonical == "clock_tick":
        dur = 0.5
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        tick1 = np.sin(2.0 * np.pi * 2100.0 * t) * np.exp(-t * 95.0)
        t2 = np.maximum(0.0, t - 0.25)
        tick2 = np.where(t >= 0.25, np.sin(2.0 * np.pi * 1750.0 * t2) * np.exp(-t2 * 95.0), 0.0)
        mono = (tick1 + tick2) * 0.35
        return np.stack([mono, mono], axis=1)

    # ui_pop
    dur = 0.14
    n = int(dur * SAMPLE_RATE)
    t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
    freq = 520.0 + 380.0 * (t / dur)
    phase = np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)
    env = np.exp(-t * 24.0)
    mono = np.sin(phase) * env * 0.32
    return np.stack([mono, mono], axis=1)


def mix_sfx(target: np.ndarray, sfx: np.ndarray, start_ms: int, gain: float) -> None:
    start_idx = max(0, int((start_ms / 1000.0) * SAMPLE_RATE))
    if start_idx >= target.shape[0]:
        return
    end_idx = min(target.shape[0], start_idx + sfx.shape[0])
    length = end_idx - start_idx
    if length > 0:
        target[start_idx:end_idx] += sfx[:length] * gain


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Mezclador de audio profesional local ($0).")
    parser.add_argument("--slug", required=True)
    parser.add_argument(
        "--music-mood",
        default="science_doc",
        help="Mood musical: none, curiosity/curiosidad/science_doc, cinematic/epica, suspense/tension, ambient/calma, emotional, energetic.",
    )
    parser.add_argument("--music-db", type=float, default=-14.5)
    parser.add_argument("--sfx-db", type=float, default=-8.0)
    parser.add_argument("--ambient", default="none", help="Capa ambiente: none, espacio, ciudad, oceano, tormenta, laboratorio, hospital, bosque.")
    parser.add_argument("--ambient-db", type=float, default=-21.0)
    parser.add_argument("--scenes-file", help="JSON de escenas con cues sfx_cue y transiciones.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    project_dir = PROJECT_ROOT / "public" / "proyectos" / args.slug
    narration_path = project_dir / "audio.mp3"
    mix_path = project_dir / "audio_mix.mp3"
    report_path = project_dir / "audio_report.json"
    cues_path = project_dir / "script_cues.json"

    if not narration_path.is_file():
        print(f"Error: No existe {narration_path}", file=sys.stderr)
        return 1

    ffmpeg_bin = find_ffmpeg_binary()
    if not ffmpeg_bin:
        print("Error: No se encontró ffmpeg.", file=sys.stderr)
        return 1

    narration = decode_to_stereo_float(ffmpeg_bin, narration_path)
    n_samples = narration.shape[0]
    narration_rms_val = rms_db(narration)

    script_cues: list[dict[str, Any]] = []
    music_cues: list[dict[str, Any]] = []
    chosen_mood = normalize_mood(args.music_mood)
    if cues_path.is_file():
        try:
            cues_data = json.loads(cues_path.read_text(encoding="utf-8"))
            script_cues = list(cues_data.get("cues", []))
            music_cues = [c for c in script_cues if c.get("type") == "music"]
        except Exception:
            script_cues = []

    # 1. Música de fondo estéreo (con soporte de cambios de mood mid-script)
    music = build_music_with_cues(n_samples, chosen_mood, music_cues)
    music_gain = 10.0 ** (args.music_db / 20.0)
    music *= music_gain

    # 2. Sidechain ducking guiado por envolvente de narración
    narr_env = np.mean(np.abs(narration), axis=1)
    env_smooth = smooth_moving_avg(narr_env, int(0.18 * SAMPLE_RATE))
    speech_active = np.clip((env_smooth - 0.015) / 0.06, 0.0, 1.0)
    duck_curve = 1.0 - 0.47 * speech_active  # ~ -5.5 dB bajo voz
    music_ducked = music * duck_curve[:, None]

    # Fade-in / fade-out musical
    fade_in_n = min(n_samples, int(1.2 * SAMPLE_RATE))
    fade_out_n = min(n_samples, int(1.5 * SAMPLE_RATE))
    if fade_in_n > 0:
        music_ducked[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]
    if fade_out_n > 0:
        music_ducked[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n, dtype=np.float32)[:, None]

    music_rms_val = rms_db(music_ducked)

    # 2b. Capa de ambiente estéreo (contextual) con ducking suave bajo voz
    ambient_cues = [c for c in script_cues if c.get("type") == "ambient"]
    ambient_name = (
        AMBIENT_ALIASES.get(str(args.ambient).strip().lower(), "none")
        if args.ambient and str(args.ambient).strip().lower() != "none"
        else (
            AMBIENT_ALIASES.get(str(ambient_cues[0].get("value", "none")).strip().lower(), "none")
            if ambient_cues
            else "none"
        )
    )
    ambient_bus = build_ambient_bed(n_samples, ambient_name) * (10.0 ** (args.ambient_db / 20.0))
    ambient_ducked = ambient_bus * (1.0 - 0.35 * speech_active)[:, None]
    if fade_in_n > 0:
        ambient_ducked[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]
    if fade_out_n > 0:
        ambient_ducked[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n, dtype=np.float32)[:, None]
    ambient_rms_val = rms_db(ambient_ducked)

    # 3. SFX sincronizados (script_cues.json + escenas + banner hits)
    sfx_bus = np.zeros_like(narration)
    sfx_gain = 10.0 ** (args.sfx_db / 20.0)
    sfx_events: list[dict[str, Any]] = []

    for cue in script_cues:
        if cue.get("type") == "sfx":
            kind = normalize_sfx(str(cue.get("value", "")))
            at_ms = max(0, int(cue.get("atMs", 0)))
            mix_sfx(sfx_bus, synth_sfx(kind), at_ms, sfx_gain * 0.9)
            sfx_events.append({"sfx": kind, "atMs": at_ms, "source": "script_cue"})

    scenes_data: list[dict[str, Any]] = []
    if args.scenes_file and Path(args.scenes_file).is_file():
        scenes_data = json.loads(Path(args.scenes_file).read_text(encoding="utf-8"))
    elif (project_dir / "scenes.json").is_file():
        scenes_data = json.loads((project_dir / "scenes.json").read_text(encoding="utf-8"))
    elif (project_dir / "_scenes.json").is_file():
        scenes_data = json.loads((project_dir / "_scenes.json").read_text(encoding="utf-8"))

    for idx, scene in enumerate(scenes_data):
        start_ms = int(scene.get("start_ms", 0))
        explicit_sfx = scene.get("sfx_cue")
        if explicit_sfx:
            kind = normalize_sfx(str(explicit_sfx))
            mix_sfx(sfx_bus, synth_sfx(kind), start_ms + 40, sfx_gain)
            sfx_events.append({"sfx": kind, "atMs": start_ms + 40, "source": "scene"})
        elif idx > 0:
            tr = scene.get("transition")
            auto_kind = "impact" if tr in ("flash_white", "hard_cut") else "whoosh"
            mix_sfx(sfx_bus, synth_sfx(auto_kind), max(0, start_ms - 80), sfx_gain * 0.65)
            sfx_events.append({"sfx": auto_kind, "atMs": max(0, start_ms - 80), "source": "transition"})

        if str(scene.get("banner_text") or "").strip():
            mix_sfx(sfx_bus, synth_sfx("golpe_banner"), start_ms + 60, sfx_gain * 0.45)
            sfx_events.append({"sfx": "golpe_banner", "atMs": start_ms + 60, "source": "banner"})

        if scene.get("motion_graphic"):
            mix_sfx(sfx_bus, synth_sfx("ui_pop"), start_ms + 220, sfx_gain * 0.5)
            sfx_events.append({"sfx": "ui_pop", "atMs": start_ms + 220, "source": "motion_graphic"})

    # 4. Mezcla final multicapa + limitador soft-knee
    mixed = narration * 1.0 + music_ducked + ambient_ducked + sfx_bus
    mixed = np.tanh(mixed * 1.08) / math.tanh(1.08)

    encode_stereo_mp3(ffmpeg_bin, mixed, mix_path)

    final_decoded = decode_to_stereo_float(ffmpeg_bin, mix_path)
    final_rms = rms_db(final_decoded)
    final_peak = peak_db(final_decoded)

    # Métricas reales de actividad vocal y huecos de silencio (ventanas de 50 ms)
    win = max(1, int(0.05 * SAMPLE_RATE))
    usable = (n_samples // win) * win
    if usable >= win:
        mono_narr = np.mean(np.abs(narration[:usable]), axis=1).reshape((-1, win))
        win_rms = np.sqrt(np.mean(mono_narr * mono_narr, axis=1))
        active = win_rms > 0.012
        speech_coverage_pct = round(float(np.mean(active) * 100.0), 1)
        max_gap_wins = 0
        cur_gap = 0
        for flag in active:
            if flag:
                cur_gap = 0
            else:
                cur_gap += 1
                if cur_gap > max_gap_wins:
                    max_gap_wins = cur_gap
        max_silence_gap_sec = round(max_gap_wins * 0.05, 2)
    else:
        speech_coverage_pct = 0.0
        max_silence_gap_sec = 0.0

    music_present = chosen_mood == "none" or (music_rms_val > -55.0)
    passed = (
        mix_path.is_file()
        and mix_path.stat().st_size > 0
        and narration_rms_val > -45.0
        and music_present
        and final_rms > -40.0
        and final_peak <= 0.5
    )

    report = {
        "slug": args.slug,
        "checkedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "musicMood": chosen_mood,
        "ambientBed": ambient_name,
        "ambientRmsDb": ambient_rms_val,
        "outputPath": f"/proyectos/{args.slug}/audio_mix.mp3",
        "narrationRmsDb": narration_rms_val,
        "musicRmsDb": music_rms_val,
        "sfxCount": len(sfx_events),
        "sfxEvents": sfx_events,
        "duckingApplied": chosen_mood != "none",
        "hasMusic": chosen_mood != "none" and music_rms_val > -55.0,
        "hasAmbient": ambient_name != "none" and ambient_rms_val > -65.0,
        "hasSfx": len(sfx_events) > 0,
        "clippingDetected": final_peak > -0.1,
        "audioLayers": ["narration", *(["music"] if chosen_mood != "none" else []), *(["ambient"] if ambient_name != "none" else []), *(["sfx_foley"] if len(sfx_events) > 0 else [])],
        "audioAssetsManifest": [
            {"id": "narration_tts", "source": "edge-tts local", "license": "Microsoft-Edge-TTS"},
            *([{"id": f"music_{chosen_mood}", "source": "scripts/audio_engine.py", "license": "Procedural-Original"}] if chosen_mood != "none" else []),
            *([{"id": f"ambient_{ambient_name}", "source": "scripts/audio_engine.py", "license": "Procedural-Original"}] if ambient_name != "none" else []),
        ],
        "speechCoveragePct": speech_coverage_pct,
        "maxSilenceGapSec": max_silence_gap_sec,
        "finalMixRmsDb": final_rms,
        "finalMixPeakDb": final_peak,
        "passed": passed,
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if passed else 2


if __name__ == "__main__":
    raise SystemExit(main())
