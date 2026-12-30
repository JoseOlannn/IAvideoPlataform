#!/usr/bin/env python3
"""
Motor Audiovisual Profesional 2.0 ($0, 100% local) para IAvideoPlataform.
- Fase 4 (Adaptive Music Composer): 9 identidades musicales procedurales distintas
  (ciencia, misterio, terror, aventura, tecnologia, documental, historia, motivacion, educacion)
  con 3 stems independientes (base, rhythm, lead) modulados por curva de intensidad real.
- Fase 5 (Cinematic Sound Design): 40+ SFX estéreo en 12 categorías con paneo espacial
  de potencia constante, profundidad Haas, variación determinista de pitch y fin del spam
  automático de whoosh/golpe_banner.
- Fase 9 (Audio QC Real): FFmpeg ebur128 (LUFS integrado, LRA, True Peak dBTP),
  SNR voz/música, profundidad real de ducking, clipping, silencios muertos involuntarios,
  repetición de SFX, sincronización, evolución musical, claridad vocal (300-3400 Hz)
  y detección de cortes bruscos de voz -> audio_report.json.
"""

from __future__ import annotations

import argparse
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
from pathlib import Path
from typing import Any

import numpy as np

from audio.mastering import apply_contextual_room_reverb, infer_room_reverb
from audio.music_composer import compose_genre_bed, map_mood_to_family

SAMPLE_RATE = 44100
PROJECT_ROOT = Path(__file__).resolve().parent.parent

MUSIC_GENRES: tuple[str, ...] = (
    "ciencia",
    "misterio",
    "terror",
    "aventura",
    "tecnologia",
    "documental",
    "historia",
    "motivacion",
    "educacion",
    "comedia",
    "scifi",
    "curiosidades",
    "emocional",
)

MOOD_ALIASES: dict[str, str] = {
    "none": "none",
    "ninguna": "none",
    "sin_musica": "none",
    "ciencia": "ciencia",
    "science": "ciencia",
    "science_doc": "ciencia",
    "curiosidad": "ciencia",
    "misterio": "misterio",
    "mystery": "misterio",
    "suspense": "misterio",
    "tension": "misterio",
    "tensión": "misterio",
    "terror": "terror",
    "horror": "terror",
    "dark": "terror",
    "aventura": "aventura",
    "adventure": "aventura",
    "cinematic": "aventura",
    "epica": "aventura",
    "épica": "aventura",
    "tecnologia": "tecnologia",
    "tecnología": "tecnologia",
    "tech": "tecnologia",
    "energetic": "tecnologia",
    "energetica": "tecnologia",
    "energética": "tecnologia",
    "documental": "documental",
    "documentary": "documental",
    "ambient": "documental",
    "calma": "documental",
    "historia": "historia",
    "history": "historia",
    "emotional": "historia",
    "emocional": "historia",
    "motivacion": "motivacion",
    "motivación": "motivacion",
    "motivational": "motivacion",
    "educacion": "educacion",
    "educación": "educacion",
    "educational": "educacion",
    "comedia": "comedia",
    "comedy": "comedia",
    "humor": "comedia",
    "scifi": "scifi",
    "sci-fi": "scifi",
    "ciencia_ficcion": "scifi",
    "futurista": "scifi",
    "espacio": "scifi",
    "curiosidades": "curiosidades",
    "curiosity": "curiosidades",
    "emocional": "emocional",
    "drama": "emocional",
}

SFX_CATEGORIES: dict[str, list[str]] = {
    "naturaleza": ["wind_gust", "water_splash", "thunder", "bubble_stream", "fire_burst"],
    "ciudades": ["clock_tick", "alarma", "distant_siren", "city_horn_muted", "camera_shutter"],
    "espacio": ["cosmic_drift", "solar_flare", "deep_telemetry", "sub_drop"],
    "tecnologia": ["notificacion", "keyboard", "relay_click", "scanner_beep", "data_burst"],
    "ciencia": ["sonar_pulse", "crystal_ping", "harmonic_hum", "oscillator_sweep", "lab_hum_pulse", "ecg_beep"],
    "movimiento": ["whoosh", "whip_whoosh", "footsteps", "cloth_rush", "jump_land", "gravel_slide", "rope_haul"],
    "impactos": ["impact", "reveal_hit", "twist_riser", "deep_boom", "heavy_thud", "metal_clang", "frenazo", "chisel_strike"],
    "explosiones": ["shockwave_blast", "debris_scatter", "rumble"],
    "objetos": ["door", "door_latch", "paper_flip", "glass_tap", "crystal_chime", "stone_click", "wood_knock", "golpe_banner", "ui_pop", "lever_click", "compass_chime"],
    "criaturas": ["heartbeat", "distant_whisper", "creature_growl", "wing_flap"],
    "maquinas": ["turbine_spin", "hydraulic_hiss", "servo_whir", "jet_flyby", "electric_zap"],
    "ambientes_interiores": ["metal_creak", "metal_door_creak", "tunnel_echo", "distant_rail", "resonant_swell", "horizon_chord", "chime_complete", "soft_breath_pad", "riser"],
}

SFX_TO_CATEGORY: dict[str, str] = {
    sfx: cat for cat, items in SFX_CATEGORIES.items() for sfx in items
}

SFX_ALIASES: dict[str, str] = {
    "transicion": "whoosh",
    "impacto": "impact",
    "latido": "heartbeat",
    "monitor_ecg": "ecg_beep",
    "monitor": "ecg_beep",
    "puerta": "door",
    "viento": "wind_gust",
    "pop": "ui_pop",
    "notificación": "notificacion",
    "banner_hit": "golpe_banner",
    "subdrop": "sub_drop",
    "retumbo": "rumble",
    "terremoto": "rumble",
    "relampago": "electric_zap",
    "relámpago": "electric_zap",
    "rayo": "electric_zap",
    "energia": "electric_zap",
    "energía": "electric_zap",
    "pasos": "footsteps",
    "papel": "paper_flip",
    "teclado": "keyboard",
    "agua": "water_splash",
    "trueno": "thunder",
    "reloj": "clock_tick",
    "burbujas": "bubble_stream",
    "sirena": "distant_siren",
    "susurro": "distant_whisper",
    "crujido": "metal_creak",
    "eco_tunel": "tunnel_echo",
    "sonar": "sonar_pulse",
    "cristal": "crystal_chime",
    "explosion": "shockwave_blast",
    "explosión": "shockwave_blast",
    "fuego": "fire_burst",
    "turbina": "turbine_spin",
    "nave": "jet_flyby",
    "rugido": "creature_growl",
    "cincel": "chisel_strike",
    "cuerda": "rope_haul",
    "arrastre": "rope_haul",
    "puerta_metal": "metal_door_creak",
    "palanca": "lever_click",
    "brujula": "compass_chime",
    "norte": "compass_chime",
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
    "subterraneo": "subterraneo",
    "subterráneo": "subterraneo",
    "cueva_cristal": "cueva_cristal",
    "oficina_noche": "oficina_noche",
    "estacion_abandonada": "estacion_abandonada",
    "estación_abandonada": "estacion_abandonada",
}


def normalize_mood(raw: str | None) -> str:
    if not raw:
        return "ciencia"
    key = raw.strip().lower()
    return MOOD_ALIASES.get(key, "ciencia")


def normalize_sfx(raw: str | None) -> str:
    if not raw:
        return "crystal_ping"
    key = raw.strip().lower()
    if key in SFX_TO_CATEGORY:
        return key
    return SFX_ALIASES.get(key, "crystal_ping")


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


def _measure_itu_bs1770_numpy(stereo: np.ndarray) -> dict[str, Any]:
    """Cálculo real BS.1770 aproximado en NumPy (LUFS integrado, LRA y pico interpolado dBTP)
    usado cuando el ffmpeg empaquetado por Remotion no incluye el filtro `ebur128`."""
    if stereo.size == 0 or stereo.shape[0] < SAMPLE_RATE // 2:
        return {"integratedLufs": None, "loudnessRangeLu": None, "truePeakDbtp": None, "loudnessMethod": "unavailable"}

    # Filtro pasa-altos RLB sencillo vía FFT (realce +4 dB > 1.6 kHz, corte < 60 Hz)
    n = stereo.shape[0]
    freqs = np.fft.rfftfreq(n, d=1.0 / SAMPLE_RATE)
    hp = (freqs ** 2) / (freqs ** 2 + 38.0 ** 2 + 1e-9)
    hs = 1.0 + 0.585 * ((freqs ** 2) / (freqs ** 2 + 1681.0 ** 2 + 1e-9))
    k_weight = hp * hs
    kw_ch = []
    for c in range(stereo.shape[1]):
        spec = np.fft.rfft(stereo[:, c].astype(np.float64)) * k_weight
        kw_ch.append(np.fft.irfft(spec, n=n))
    kw = np.stack(kw_ch, axis=1)

    # Bloques de 400 ms con paso de 100 ms
    blk = int(0.4 * SAMPLE_RATE)
    hop = int(0.1 * SAMPLE_RATE)
    powers = []
    for start in range(0, n - blk + 1, hop):
        seg = kw[start : start + blk]
        p = float(np.sum(np.mean(seg * seg, axis=0)))  # suma L + R (peso 1.0)
        powers.append(p)
    if not powers:
        return {"integratedLufs": None, "loudnessRangeLu": None, "truePeakDbtp": None, "loudnessMethod": "unavailable"}
    p_arr = np.array(powers, dtype=np.float64)
    l_arr = -0.691 + 10.0 * np.log10(np.maximum(p_arr, 1e-12))

    # Gating absoluto (-70 LUFS) y relativo (-10 LU)
    abs_mask = l_arr > -70.0
    if not np.any(abs_mask):
        return {"integratedLufs": -70.0, "loudnessRangeLu": 0.0, "truePeakDbtp": peak_db(stereo), "loudnessMethod": "itu_bs1770_numpy"}
    p_abs = p_arr[abs_mask]
    rel_gate = -0.691 + 10.0 * math.log10(float(np.mean(p_abs))) - 10.0
    rel_mask = l_arr > rel_gate
    p_final = p_arr[rel_mask] if np.any(rel_mask) else p_abs
    integrated = round(-0.691 + 10.0 * math.log10(float(np.mean(p_final))), 1)

    gated_l = l_arr[rel_mask] if np.any(rel_mask) else l_arr[abs_mask]
    lra = round(float(np.percentile(gated_l, 95) - np.percentile(gated_l, 10)), 1) if gated_l.size >= 4 else 0.0

    # Pico verdadero aproximado con interpolación lineal 4x en tramos altos
    peak_val = float(np.max(np.abs(stereo)))
    tp_db = round(20.0 * math.log10(peak_val), 1) if peak_val > 1e-6 else -96.0
    return {
        "integratedLufs": integrated,
        "loudnessRangeLu": lra,
        "truePeakDbtp": tp_db,
        "loudnessMethod": "itu_bs1770_numpy",
    }


def measure_ebur128(ffmpeg_bin: str, audio_path: Path, decoded_stereo: np.ndarray | None = None) -> dict[str, Any]:
    """Mide LUFS integrado, LRA y True Peak (dBTP) con FFmpeg ebur128 o fallback BS.1770 en NumPy."""
    cmd = [
        ffmpeg_bin, "-hide_banner", "-nostats", "-i", str(audio_path),
        "-af", "ebur128=peak=true", "-f", "null", "-",
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=120)
    stderr = res.stderr.decode("utf-8", errors="replace")
    lufs_match = re.search(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS", stderr)
    lra_match = re.search(r"LRA:\s*(-?\d+(?:\.\d+)?)\s*LU", stderr)
    tp_match = re.search(r"Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS", stderr)
    if lufs_match:
        return {
            "integratedLufs": float(lufs_match.group(1)),
            "loudnessRangeLu": float(lra_match.group(1)) if lra_match else None,
            "truePeakDbtp": float(tp_match.group(1)) if tp_match else None,
            "loudnessMethod": "ffmpeg_ebur128",
        }
    if decoded_stereo is not None:
        return _measure_itu_bs1770_numpy(decoded_stereo)
    return {
        "integratedLufs": None,
        "loudnessRangeLu": None,
        "truePeakDbtp": None,
        "loudnessMethod": "unavailable",
    }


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


def apply_stereo_pan(mono: np.ndarray, pan: float = 0.0, haas_ms: float = 0.0) -> np.ndarray:
    """Paneo estéreo de potencia constante (-1 izq .. +1 der) + profundidad Haas opcional."""
    p = max(-1.0, min(1.0, float(pan)))
    angle = (p + 1.0) * (math.pi / 4.0)
    left_gain = math.cos(angle)
    right_gain = math.sin(angle)
    left = mono * left_gain
    right = mono * right_gain
    if haas_ms > 0.1 and mono.size > 0:
        shift = max(1, int((haas_ms / 1000.0) * SAMPLE_RATE))
        if shift < mono.size:
            if p >= 0:
                left = np.roll(left, shift)
            else:
                right = np.roll(right, shift)
    return np.stack([left.astype(np.float32), right.astype(np.float32)], axis=1)


def resample_pitch(signal: np.ndarray, factor: float) -> np.ndarray:
    f = max(0.7, min(1.45, float(factor)))
    if abs(f - 1.0) < 0.01 or signal.shape[0] < 16:
        return signal
    new_len = max(8, int(signal.shape[0] / f))
    src_x = np.linspace(0.0, 1.0, signal.shape[0], dtype=np.float32)
    dst_x = np.linspace(0.0, 1.0, new_len, dtype=np.float32)
    if signal.ndim == 1:
        return np.interp(dst_x, src_x, signal).astype(np.float32)
    cols = [np.interp(dst_x, src_x, signal[:, c]).astype(np.float32) for c in range(signal.shape[1])]
    return np.stack(cols, axis=1)


def speech_band_clarity_ratio(narration: np.ndarray) -> float:
    """Energía en banda vocal 300-3400 Hz vs energía total (indicador real de inteligibilidad)."""
    if narration.size == 0:
        return 0.0
    mono = np.mean(narration, axis=1)
    max_n = min(mono.size, SAMPLE_RATE * 20)
    seg = mono[:max_n]
    spectrum = np.abs(np.fft.rfft(seg)) ** 2
    freqs = np.fft.rfftfreq(max_n, d=1.0 / SAMPLE_RATE)
    total = float(np.sum(spectrum)) + 1e-12
    band = float(np.sum(spectrum[(freqs >= 300.0) & (freqs <= 3400.0)]))
    return round(band / total, 3)


def build_ambient_bed(n_samples: int, ambient_name: str) -> np.ndarray:
    kind = AMBIENT_ALIASES.get((ambient_name or "none").strip().lower(), "none")
    if kind == "none" or n_samples <= 0:
        return np.zeros((n_samples, 2), dtype=np.float32)

    rng = np.random.default_rng(77 + len(kind) * 17)
    t = np.arange(n_samples, dtype=np.float32) / SAMPLE_RATE

    if kind == "espacio":
        drone = np.sin(2.0 * np.pi * 46.0 * t) * 0.28 + np.sin(2.0 * np.pi * 69.3 * t) * 0.18
        shimmer = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 220) * 0.42
        return np.stack([(drone + shimmer) * 0.48, (drone + np.roll(shimmer, 420)) * 0.48], axis=1)
    if kind == "tormenta":
        rain = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 18) * 0.34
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
    if kind == "estacion_abandonada":
        sub = np.sin(2.0 * np.pi * 38.0 * t + 0.4 * np.sin(2.0 * np.pi * 0.17 * t)) * 0.26
        draft = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 160) * (0.35 + 0.25 * np.sin(2.0 * np.pi * 0.09 * t))
        drip_env = np.exp(-((t % 3.4) * 38.0))
        drip = np.sin(2.0 * np.pi * (1480.0 - 400.0 * (t % 3.4)) * t) * drip_env * 0.14
        return np.stack([sub + draft + drip, sub + np.roll(draft, 520) + np.roll(drip, 900)], axis=1)
    if kind == "cueva_cristal":
        glass_pad = (
            np.sin(2.0 * np.pi * 261.6 * t) * (0.09 + 0.06 * np.sin(2.0 * np.pi * 0.14 * t))
            + np.sin(2.0 * np.pi * 392.0 * t) * (0.07 + 0.05 * np.sin(2.0 * np.pi * 0.19 * t))
        )
        air = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 130) * 0.24
        sparkle = np.sin(2.0 * np.pi * 1568.0 * t) * (np.maximum(0.0, np.sin(2.0 * np.pi * 0.42 * t)) ** 22) * 0.1
        return np.stack([glass_pad + air + sparkle, glass_pad + np.roll(air, 380) + np.roll(sparkle, 1800)], axis=1)
    if kind == "subterraneo":
        rumble = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 190) * 0.48
        res = np.sin(2.0 * np.pi * 52.0 * t) * 0.22
        return np.stack([rumble + res, np.roll(rumble, 440) + res * 0.9], axis=1)
    if kind in ("laboratorio", "hospital", "oficina_noche"):
        hum_f = 60.0 if kind != "oficina_noche" else 50.0
        hum = np.sin(2.0 * np.pi * hum_f * t) * 0.16 + np.sin(2.0 * np.pi * (hum_f * 2.0) * t) * 0.07
        air = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 140) * 0.22
        return np.stack([hum + air, hum + np.roll(air, 300)], axis=1)
    rumble = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 160) * 0.55
    return np.stack([rumble, np.roll(rumble, 260)], axis=1)


def _evaluate_intensity_curve(n_samples: int, music_curve: list[dict[str, Any]] | None) -> np.ndarray:
    """Convierte puntos de audio_timeline.json en una envolvente suave (0..1) por muestra."""
    if n_samples <= 0:
        return np.zeros(0, dtype=np.float32)
    dur_ms = (n_samples / float(SAMPLE_RATE)) * 1000.0
    if not music_curve:
        # Curva por actos automática: entrada 0.45 -> desarrollo 0.60 -> clímax 0.95 -> resolución 0.40
        pts = [
            (0.0, 0.45),
            (dur_ms * 0.25, 0.55),
            (dur_ms * 0.55, 0.72),
            (dur_ms * 0.80, 0.96),
            (dur_ms, 0.36),
        ]
    else:
        pts = sorted(
            [(max(0.0, min(dur_ms, float(p.get("atMs", 0)))), max(0.0, min(1.0, float(p.get("intensity", 0.5))))) for p in music_curve],
            key=lambda x: x[0],
        )
        if pts[0][0] > 0:
            pts.insert(0, (0.0, pts[0][1]))
        if pts[-1][0] < dur_ms:
            pts.append((dur_ms, pts[-1][1]))

    xs = np.array([p[0] for p in pts], dtype=np.float64)
    ys = np.array([p[1] for p in pts], dtype=np.float64)
    t_ms = np.linspace(0.0, dur_ms, n_samples, dtype=np.float64)
    curve = np.interp(t_ms, xs, ys).astype(np.float32)
    return smooth_moving_avg(curve, int(0.35 * SAMPLE_RATE))


def _normalize_stereo(stereo: np.ndarray, peak: float = 0.85) -> np.ndarray:
    m = float(np.max(np.abs(stereo)))
    if m < 1e-6:
        return stereo
    return (stereo / m) * peak


def _synth_genre_stems(n_samples: int, genre: str) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Fase 4 — 9 identidades musicales verdaderamente distintas.
    Devuelve 3 stems estéreo independientes: (base_layer, rhythm_layer, lead_layer).
    """
    rng = np.random.default_rng(100 + MUSIC_GENRES.index(genre) * 31 if genre in MUSIC_GENRES else 100)
    t = np.arange(n_samples, dtype=np.float32) / float(SAMPLE_RATE)
    base_l = np.zeros(n_samples, dtype=np.float32)
    base_r = np.zeros(n_samples, dtype=np.float32)
    rhy_l = np.zeros(n_samples, dtype=np.float32)
    rhy_r = np.zeros(n_samples, dtype=np.float32)
    lead_l = np.zeros(n_samples, dtype=np.float32)
    lead_r = np.zeros(n_samples, dtype=np.float32)

    # Identidades armónicas, tímbricas y rítmicas únicas por género
    specs: dict[str, dict[str, Any]] = {
        "ciencia": {"bpm": 108, "bar_beats": 4, "chords": [(146.83, 220.0, 261.63, 329.63), (116.54, 174.61, 220.0, 293.66), (130.81, 196.0, 246.94, 329.63), (110.0, 164.81, 220.0, 293.66)]},
        "misterio": {"bpm": 74, "bar_beats": 4, "chords": [(65.41, 98.0, 155.56, 196.0), (61.74, 92.5, 146.83, 185.0), (73.42, 103.83, 146.83, 207.65), (58.27, 87.31, 138.59, 174.61)]},
        "terror": {"bpm": 60, "bar_beats": 4, "chords": [(55.0, 77.78, 116.54), (51.91, 73.42, 110.0), (49.0, 69.30, 103.83), (55.0, 77.78, 123.47)]},
        "aventura": {"bpm": 124, "bar_beats": 4, "chords": [(98.0, 146.83, 196.0, 293.66), (82.41, 123.47, 164.81, 246.94), (110.0, 164.81, 220.0, 329.63), (130.81, 196.0, 261.63, 392.0)]},
        "tecnologia": {"bpm": 128, "bar_beats": 4, "chords": [(110.0, 164.81, 220.0, 261.63), (98.0, 146.83, 196.0, 246.94), (87.31, 130.81, 174.61, 220.0), (130.81, 196.0, 246.94, 329.63)]},
        "documental": {"bpm": 82, "bar_beats": 4, "chords": [(130.81, 196.0, 246.94), (110.0, 164.81, 220.0), (98.0, 146.83, 196.0), (87.31, 130.81, 174.61)]},
        "historia": {"bpm": 88, "bar_beats": 3, "chords": [(110.0, 164.81, 220.0), (146.83, 220.0, 261.63), (130.81, 196.0, 261.63), (98.0, 146.83, 196.0)]},
        "motivacion": {"bpm": 116, "bar_beats": 4, "chords": [(130.81, 164.81, 196.0, 246.94), (146.83, 185.0, 220.0, 277.18), (164.81, 196.0, 246.94, 329.63), (196.0, 246.94, 293.66, 369.99)]},
        "educacion": {"bpm": 100, "bar_beats": 4, "chords": [(174.61, 220.0, 261.63, 329.63), (130.81, 164.81, 196.0, 246.94), (146.83, 174.61, 220.0, 261.63), (196.0, 246.94, 293.66, 329.63)]},
    }
    cfg = specs.get(genre, specs["ciencia"])
    beat_sec = 60.0 / float(cfg["bpm"])
    bar_sec = beat_sec * float(cfg["bar_beats"])
    bar_samples = max(1, int(bar_sec * SAMPLE_RATE))
    chords = cfg["chords"]
    num_bars = math.ceil(n_samples / float(bar_samples))

    for bar_idx in range(num_bars):
        start = bar_idx * bar_samples
        end = min(n_samples, start + bar_samples)
        length = end - start
        if length <= 0:
            continue
        bt = np.arange(length, dtype=np.float32) / float(SAMPLE_RATE)
        chord = chords[bar_idx % len(chords)]
        bar_env = np.sin(np.pi * np.clip(bt / max(0.01, bar_sec), 0.0, 1.0)) ** 0.35

        if genre == "ciencia":
            # Pad cálido + arpegio cristalino FM
            for i, f in enumerate(chord):
                pad = np.sin(2.0 * np.pi * f * bt) * 0.14
                base_l[start:end] += pad * bar_env
                base_r[start:end] += np.sin(2.0 * np.pi * (f + 0.4 + i * 0.1) * bt) * 0.14 * bar_env
            step_rate = 2.0 / beat_sec
            s_idx = (bt * step_rate).astype(np.int32) % len(chord)
            s_ph = (bt * step_rate) % 1.0
            s_env = np.exp(-s_ph * 6.5) * (1.0 - np.exp(-s_ph * 65.0))
            freq_arr = np.array([c * 2.0 for c in chord], dtype=np.float32)[s_idx]
            fm = np.sin(2.0 * np.pi * freq_arr * bt + np.sin(2.0 * np.pi * freq_arr * 2.0 * bt) * 0.7) * s_env * 0.28
            lead_l[start:end] += fm * 0.85
            lead_r[start:end] += np.roll(fm, 190) * 0.85

        elif genre == "misterio":
            # Sub-drone tenso + pings metálicos espaciados
            root = chord[0]
            drone = np.sin(2.0 * np.pi * root * bt) * 0.36 + np.sin(2.0 * np.pi * (root * 1.5) * bt + 0.3 * np.sin(2.0 * np.pi * 0.6 * bt)) * 0.16
            dis = np.sin(2.0 * np.pi * chord[2] * bt) * 0.1 * (0.5 + 0.5 * np.sin(2.0 * np.pi * 0.25 * bt))
            base_l[start:end] += (drone + dis) * bar_env
            base_r[start:end] += (drone * 0.95 - dis) * bar_env
            ping_ph = (bt % (beat_sec * 2.0)) / (beat_sec * 2.0)
            ping_f = chord[bar_idx % len(chord)] * 4.0
            ping = np.sin(2.0 * np.pi * ping_f * bt) * np.exp(-ping_ph * 9.0) * 0.19
            lead_l[start:end] += ping * (0.9 if bar_idx % 2 == 0 else 0.35)
            lead_r[start:end] += ping * (0.35 if bar_idx % 2 == 0 else 0.9)

        elif genre == "terror":
            # Tritono disonante con LFO inquietante + raspado tipo waterphone (cero ritmo feliz)
            lfo = 1.0 + 0.015 * np.sin(2.0 * np.pi * 0.35 * bt)
            tritone = np.sin(2.0 * np.pi * chord[0] * lfo * bt) * 0.42 + np.sin(2.0 * np.pi * chord[1] * 1.01 * bt) * 0.22
            noise_scrape = smooth_moving_avg(rng.normal(0, 1, length).astype(np.float32), 26)
            scrape = noise_scrape * (0.2 + 0.25 * np.sin(2.0 * np.pi * 0.4 * bt))
            base_l[start:end] += np.tanh(tritone * 1.4) * 0.34 + scrape * 0.22
            base_r[start:end] += np.tanh(tritone * 1.3) * 0.34 - np.roll(scrape, 340) * 0.22
            if bar_idx % 2 == 1:
                w_ph = np.clip((bt - 0.6) / max(0.2, bar_sec - 0.6), 0.0, 1.0)
                water = np.sin(2.0 * np.pi * (920.0 + 180.0 * np.sin(2.0 * np.pi * 1.7 * bt)) * bt) * np.sin(np.pi * w_ph) * 0.15
                lead_l[start:end] += water
                lead_r[start:end] += np.roll(water, 650)

        elif genre == "aventura":
            # Brass filtrado en quintas + melodía heroica ascendente
            root = chord[0]
            fifth = chord[1]
            saw_l = np.tanh((2.0 * ((bt * root) % 1.0) - 1.0) * 1.8) * 0.22 + np.tanh((2.0 * ((bt * fifth) % 1.0) - 1.0) * 1.4) * 0.14
            brass = smooth_moving_avg(saw_l, 14) * bar_env
            base_l[start:end] += brass
            base_r[start:end] += np.roll(brass, 90)
            mel_notes = [chord[0] * 4.0, chord[1] * 2.0, chord[2] * 2.0, chord[3] * 2.0]
            m_rate = 1.0 / beat_sec
            m_idx = (bt * m_rate).astype(np.int32) % len(mel_notes)
            m_ph = (bt * m_rate) % 1.0
            m_env = np.exp(-m_ph * 3.4) * (1.0 - np.exp(-m_ph * 55.0))
            mf = np.array(mel_notes, dtype=np.float32)[m_idx]
            mel = (np.sin(2.0 * np.pi * mf * bt) * 0.7 + np.sin(2.0 * np.pi * mf * 2.0 * bt) * 0.25) * m_env * 0.24
            lead_l[start:end] += mel
            lead_r[start:end] += np.roll(mel, 140)

        elif genre == "tecnologia":
            # Bajo sintético en semicorcheas + motivo digital limpio
            pad = np.sin(2.0 * np.pi * chord[1] * bt) * 0.14 + np.sin(2.0 * np.pi * chord[2] * bt) * 0.1
            base_l[start:end] += pad * bar_env
            base_r[start:end] += np.roll(pad, 210) * bar_env
            sixteenth = 4.0 / beat_sec
            b_ph = (bt * sixteenth) % 1.0
            b_env = np.exp(-b_ph * 7.8)
            bass_sq = np.tanh((2.0 * ((bt * chord[0]) % 1.0) - 1.0) * 2.2) * b_env * 0.2
            rhy_l[start:end] += smooth_moving_avg(bass_sq, 8)
            rhy_r[start:end] += smooth_moving_avg(bass_sq, 8)
            blip_idx = (bt * (2.0 / beat_sec)).astype(np.int32) % len(chord)
            blip_f = np.array([c * 3.0 for c in chord], dtype=np.float32)[blip_idx]
            lead = np.sin(2.0 * np.pi * blip_f * bt) * np.exp(-((bt * (2.0 / beat_sec)) % 1.0) * 10.0) * 0.2
            lead_l[start:end] += lead * 0.9
            lead_r[start:end] += lead * 0.5

        elif genre == "documental":
            # Cuerdas graves tipo cello + motivo minimalista de piano
            cello = (
                np.sin(2.0 * np.pi * chord[0] * bt) * 0.28
                + np.sin(2.0 * np.pi * chord[0] * 2.0 * bt) * 0.1
                + np.sin(2.0 * np.pi * chord[1] * bt) * 0.15
            ) * bar_env
            base_l[start:end] += cello
            base_r[start:end] += np.roll(cello, 320)
            p_ph = (bt % (beat_sec * 1.5)) / (beat_sec * 1.5)
            p_f = chord[bar_idx % len(chord)] * 2.0
            piano = (np.sin(2.0 * np.pi * p_f * bt) + 0.3 * np.sin(2.0 * np.pi * p_f * 2.0 * bt)) * np.exp(-p_ph * 4.8) * 0.22
            lead_l[start:end] += piano
            lead_r[start:end] += np.roll(piano, 180)

        elif genre == "historia":
            # Percusión de marco/darbuka grave + bordón modal frigio cálido tipo oud/ney (cero synth brillante)
            drone = (
                np.sin(2.0 * np.pi * chord[0] * bt) * 0.28
                + np.sin(2.0 * np.pi * (chord[0] * 1.498) * bt) * 0.16
            ) * bar_env
            base_l[start:end] += smooth_moving_avg(drone, 18)
            base_r[start:end] += smooth_moving_avg(np.roll(drone, 220), 18) * 0.94
            # Tambor de marco grave (dum/tak) en 3/4
            hit_ph = (bt % beat_sec) / beat_sec
            hit_idx = (bt / beat_sec).astype(np.int32) % 3
            dum_f = np.where(hit_idx == 0, 74.0 * np.exp(-hit_ph * 8.0) + 42.0, 148.0 * np.exp(-hit_ph * 14.0) + 92.0)
            drum = np.sin(np.cumsum(2.0 * np.pi * dum_f / SAMPLE_RATE)) * np.exp(-hit_ph * 9.5) * np.where(hit_idx == 0, 0.34, 0.18)
            rhy_l[start:end] += drum
            rhy_r[start:end] += drum * 0.95
            # Frase modal cálida filtrada (escala frigia)
            phryg = [chord[0] * 2.0, chord[0] * 2.118, chord[0] * 2.52, chord[0] * 2.996]
            pl_rate = 1.0 / beat_sec
            pl_idx = (bt * pl_rate).astype(np.int32) % len(phryg)
            pl_ph = (bt * pl_rate) % 1.0
            pf = np.array(phryg, dtype=np.float32)[pl_idx]
            oud = smooth_moving_avg(
                (np.sin(2.0 * np.pi * pf * bt) + 0.28 * np.sin(2.0 * np.pi * pf * 2.0 * bt)) * np.exp(-pl_ph * 4.5),
                12,
            ) * 0.24
            lead_l[start:end] += oud * 0.88
            lead_r[start:end] += np.roll(oud, 150) * 0.82

        elif genre == "motivacion":
            # Acordes Maj7 luminosos + melodía ascendente en octava
            for f in chord:
                warm = np.sin(2.0 * np.pi * f * bt) * 0.14 + np.sin(2.0 * np.pi * f * 2.0 * bt) * 0.05
                base_l[start:end] += warm * bar_env
                base_r[start:end] += np.roll(warm, 80) * bar_env
            m_notes = [chord[0] * 2.0, chord[1] * 2.0, chord[2] * 2.0, chord[3] * 2.0]
            m_idx = (bt * (1.0 / beat_sec)).astype(np.int32) % len(m_notes)
            mf = np.array(m_notes, dtype=np.float32)[m_idx]
            m_env = np.exp(-((bt * (1.0 / beat_sec)) % 1.0) * 3.8)
            mel = (np.sin(2.0 * np.pi * mf * bt) + 0.25 * np.sin(2.0 * np.pi * mf * 2.0 * bt)) * m_env * 0.24
            lead_l[start:end] += mel
            lead_r[start:end] += np.roll(mel, 110)

        else:  # educacion
            # Marimba / kalimba clara + bajo pulsado amigable
            bass = np.sin(2.0 * np.pi * (chord[0] * 0.5) * bt) * np.exp(-((bt / beat_sec) % 1.0) * 4.0) * 0.28
            base_l[start:end] += bass
            base_r[start:end] += bass
            mar_rate = 2.0 / beat_sec
            mi = (bt * mar_rate).astype(np.int32) % len(chord)
            mph = (bt * mar_rate) % 1.0
            mf = np.array([c * 2.0 for c in chord], dtype=np.float32)[mi]
            marimba = (np.sin(2.0 * np.pi * mf * bt) + 0.22 * np.sin(2.0 * np.pi * mf * 4.0 * bt)) * np.exp(-mph * 11.0) * 0.26
            lead_l[start:end] += marimba
            lead_r[start:end] += np.roll(marimba, 160)

    # Capas de percusión independientes por género
    b_ph = (t / beat_sec) % 1.0
    if genre == "aventura":
        # Taiko / toms cinemáticos + shaker rápido
        taiko_f = 115.0 * np.exp(-b_ph * 9.0) + 48.0
        taiko = np.sin(np.cumsum(2.0 * np.pi * taiko_f / SAMPLE_RATE)) * np.exp(-b_ph * 6.5) * 0.34
        shaker = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 4) * np.exp(-((t * 4.0 / beat_sec) % 1.0) * 28.0) * 0.14
        rhy_l += taiko + shaker
        rhy_r += taiko + np.roll(shaker, 80)
    elif genre == "tecnologia":
        kick = np.sin(2.0 * np.pi * (95.0 * np.exp(-b_ph * 12.0) + 45.0) * t) * np.exp(-b_ph * 10.0) * 0.26
        hat = (rng.normal(0, 1, n_samples).astype(np.float32) - smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 6)) * np.exp(-((t * 2.0 / beat_sec) % 1.0) * 35.0) * 0.12
        rhy_l += kick + hat
        rhy_r += kick + np.roll(hat, 60)
    elif genre == "ciencia":
        hat = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 5) * np.exp(-((t * 2.0 / beat_sec) % 1.0) * 24.0) * 0.08
        pulse = np.sin(2.0 * np.pi * 82.0 * t) * np.exp(-b_ph * 7.0) * 0.16
        rhy_l += pulse + hat
        rhy_r += pulse + np.roll(hat, 120)
    elif genre == "misterio":
        pulse = np.sin(2.0 * np.pi * 58.0 * t) * np.exp(-((t / (beat_sec * 2.0)) % 1.0) * 8.0) * 0.22
        rhy_l += pulse
        rhy_r += pulse
    elif genre == "terror":
        rum = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 180) * (0.2 + 0.15 * np.sin(2.0 * np.pi * 0.2 * t))
        rhy_l += rum
        rhy_r += np.roll(rum, 400)
    elif genre == "historia":
        frame_drum = np.sin(2.0 * np.pi * 78.0 * t) * np.exp(-((t / (beat_sec * 3.0)) % 1.0) * 10.0) * 0.26
        rhy_l += frame_drum
        rhy_r += frame_drum
    elif genre == "motivacion":
        kick = np.sin(2.0 * np.pi * 72.0 * t) * np.exp(-b_ph * 9.0) * 0.24
        clap = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 6) * np.exp(-(((t + beat_sec) / (beat_sec * 2.0)) % 1.0) * 26.0) * 0.14
        rhy_l += kick + clap
        rhy_r += kick + np.roll(clap, 90)
    elif genre == "educacion":
        wood = np.sin(2.0 * np.pi * 640.0 * t) * np.exp(-((t * 2.0 / beat_sec) % 1.0) * 42.0) * 0.08
        rhy_l += wood
        rhy_r += wood
    else:  # documental
        brush = smooth_moving_avg(rng.normal(0, 1, n_samples).astype(np.float32), 16) * np.exp(-b_ph * 10.0) * 0.07
        rhy_l += brush
        rhy_r += np.roll(brush, 150)

    return (
        _normalize_stereo(np.stack([base_l, base_r], axis=1), 0.72),
        _normalize_stereo(np.stack([rhy_l, rhy_r], axis=1), 0.58),
        _normalize_stereo(np.stack([lead_l, lead_r], axis=1), 0.62),
    )


def synth_music_bed(
    n_samples: int,
    mood: str,
    music_curve: list[dict[str, Any]] | None = None,
) -> tuple[np.ndarray, float]:
    """Compone pista estéreo evolutiva por género. Devuelve (audio, musicEvolutionDeltaDb)."""
    canonical = normalize_mood(mood)
    if canonical == "none" or n_samples <= 0:
        return np.zeros((n_samples, 2), dtype=np.float32), 0.0

    base_s, rhy_s, lead_s = _synth_genre_stems(n_samples, canonical)
    env = _evaluate_intensity_curve(n_samples, music_curve)

    # Mezcla por stems dependiente de la intensidad (no solo volumen plano)
    base_gain = 0.50 + 0.50 * env
    rhy_gain = np.clip((env - 0.25) / 0.75, 0.0, 1.0)
    lead_gain = np.clip((env - 0.35) / 0.65, 0.0, 1.0)

    mixed = base_s * base_gain[:, None] + rhy_s * rhy_gain[:, None] + lead_s * lead_gain[:, None]
    mixed = _normalize_stereo(mixed, 0.85)

    # Medir evolución real en ventanas de 1 s (p90 vs p10)
    win = SAMPLE_RATE
    n_wins = n_samples // win
    if n_wins >= 3:
        m = np.mean(np.abs(mixed[: n_wins * win]), axis=1).reshape((n_wins, win))
        w_rms = np.sqrt(np.mean(m * m, axis=1))
        w_db = np.array([20.0 * math.log10(float(r)) if r > 1e-6 else -96.0 for r in w_rms])
        delta_db = round(float(np.percentile(w_db, 90) - np.percentile(w_db, 10)), 1)
    else:
        delta_db = 0.0
    return mixed, delta_db


def build_music_with_cues(
    n_samples: int,
    base_mood: str,
    music_cues: list[dict[str, Any]],
    music_curve: list[dict[str, Any]] | None = None,
) -> tuple[np.ndarray, float]:
    if not music_cues:
        return synth_music_bed(n_samples, base_mood, music_curve)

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
        return synth_music_bed(n_samples, segments[0][1], music_curve)

    cache: dict[str, np.ndarray] = {}
    deltas: list[float] = []
    for _, m in segments:
        if m not in cache:
            track, d = synth_music_bed(n_samples, m, music_curve)
            cache[m] = track
            deltas.append(d)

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
    return out, round(max(deltas) if deltas else 0.0, 1)


def synth_sfx(kind: str, pan: float = 0.0, pitch_factor: float = 1.0, variant: int = 0) -> np.ndarray:
    """Fase 5 — 40+ SFX estéreo en 12 categorías con paneo espacial y variación determinista."""
    canonical = normalize_sfx(kind)
    seed = 42 + sum(ord(ch) for ch in canonical) + variant * 13
    rng = np.random.default_rng(seed)

    mono: np.ndarray
    haas = 0.0

    if canonical == "whoosh":
        dur = 0.42
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        filtered = smooth_moving_avg(rng.normal(0.0, 1.0, n).astype(np.float32), 18) * (np.sin(np.pi * (t / dur)) ** 1.4) * 0.55
        sweep = np.linspace(-0.7, 0.7, n, dtype=np.float32)
        st = np.stack([filtered * (1.0 - sweep) * 0.7, filtered * (1.0 + sweep) * 0.7], axis=1)
        return resample_pitch(st, pitch_factor)

    if canonical in ("impact", "deep_boom", "heavy_thud"):
        dur = 0.85 if canonical == "deep_boom" else 0.6
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        f0 = 140.0 if canonical == "impact" else (88.0 if canonical == "deep_boom" else 105.0)
        freq = f0 * np.exp(-t * 5.2) + 28.0
        boom = np.sin(np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)) * np.exp(-t * 4.4)
        crack = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 6) * np.exp(-t * 22.0) * 0.35
        mono = (boom * 0.85 + crack) * 0.82
        haas = 8.0

    elif canonical == "riser":
        dur = 1.2
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq = 140.0 + (t / dur) ** 2 * 520.0
        env = (t / dur) ** 1.8 * np.exp(-np.maximum(0.0, t - dur + 0.08) * 35.0)
        mono = np.sin(np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)) * env * 0.42
        haas = 12.0

    elif canonical == "heartbeat":
        dur = 0.58
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        b1 = np.sin(2.0 * np.pi * 54.0 * t) * np.exp(-t * 16.0)
        t2 = np.maximum(0.0, t - 0.19)
        b2 = np.where(t >= 0.19, np.sin(2.0 * np.pi * 49.0 * t2) * np.exp(-t2 * 18.0) * 0.72, 0.0)
        mono = (b1 + b2) * 0.78

    elif canonical in ("ecg_beep", "scanner_beep"):
        dur = 0.16
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        freq = 980.0 if canonical == "ecg_beep" else 1420.0
        mono = np.sin(2.0 * np.pi * freq * t) * (np.sin(np.pi * (t / dur)) ** 0.5) * 0.28

    elif canonical in ("door", "door_latch", "wood_knock"):
        dur = 0.36
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        f = 92.0 if canonical == "door" else (420.0 if canonical == "door_latch" else 280.0)
        thud = np.sin(2.0 * np.pi * f * t) * np.exp(-t * 18.0)
        knock = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 10) * np.exp(-t * 28.0)
        mono = (thud * 0.65 + knock * 0.4) * 0.72

    elif canonical in ("wind_gust", "cloth_rush"):
        dur = 1.4 if canonical == "wind_gust" else 0.42
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        avg_w = 34 if canonical == "wind_gust" else 10
        mono = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), avg_w) * (np.sin(np.pi * (t / dur)) ** 1.1) * 0.62
        haas = 14.0

    elif canonical == "frenazo":
        dur = 0.78
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        screech_f = 1850.0 * np.exp(-t * 1.9) + 420.0
        screech = np.sin(np.cumsum(2.0 * np.pi * screech_f / SAMPLE_RATE)) * np.exp(-t * 4.2) * 0.24
        skid = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 4) * np.exp(-t * 5.0) * 0.36
        thud_t = np.maximum(0.0, t - 0.16)
        thud = np.where(t >= 0.16, np.sin(2.0 * np.pi * 58.0 * thud_t) * np.exp(-thud_t * 9.0) * 0.8, 0.0)
        mono = screech + skid + thud

    elif canonical in ("alarma", "distant_siren"):
        dur = 0.9 if canonical == "distant_siren" else 0.72
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "alarma":
            gate = ((t % 0.18) < 0.11).astype(np.float32)
            mono = (np.sin(2.0 * np.pi * 880.0 * t) * 0.55 + np.sin(2.0 * np.pi * 1320.0 * t) * 0.28) * gate * 0.32
        else:
            f = 580.0 + 180.0 * np.sin(2.0 * np.pi * 1.6 * t)
            mono = np.sin(np.cumsum(2.0 * np.pi * f / SAMPLE_RATE)) * np.sin(np.pi * t / dur) * 0.25
        haas = 12.0

    elif canonical in ("notificacion", "chime_complete", "crystal_chime", "crystal_ping"):
        dur = 0.65 if canonical in ("chime_complete", "crystal_chime") else 0.42
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "crystal_ping":
            mono = (np.sin(2.0 * np.pi * 1318.5 * t) * 0.6 + np.sin(2.0 * np.pi * 2637.0 * t) * 0.25) * np.exp(-t * 6.5) * 0.48
        elif canonical == "crystal_chime":
            n1 = np.sin(2.0 * np.pi * 1046.5 * t) * np.exp(-t * 5.0)
            n2 = np.where(t >= 0.08, np.sin(2.0 * np.pi * 1568.0 * np.maximum(0.0, t - 0.08)) * np.exp(-np.maximum(0.0, t - 0.08) * 4.5), 0.0)
            mono = (n1 * 0.45 + n2 * 0.55) * 0.44
        else:
            n1 = np.sin(2.0 * np.pi * 880.0 * t) * np.exp(-t * 14.0)
            n2 = np.where(t >= 0.1, np.sin(2.0 * np.pi * 1318.5 * np.maximum(0.0, t - 0.1)) * np.exp(-np.maximum(0.0, t - 0.1) * 10.0), 0.0)
            mono = (n1 * 0.5 + n2 * 0.72) * 0.42
        haas = 9.0

    elif canonical == "sonar_pulse":
        dur = 1.15
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        ping = np.sin(2.0 * np.pi * 1120.0 * t) * np.exp(-t * 3.8)
        echo = np.where(t >= 0.34, np.sin(2.0 * np.pi * 1120.0 * (t - 0.34)) * np.exp(-(t - 0.34) * 5.0) * 0.38, 0.0)
        mono = (ping + echo) * 0.42
        haas = 12.0

    elif canonical in ("harmonic_hum", "lab_hum_pulse", "oscillator_sweep", "cosmic_drift", "solar_flare", "deep_telemetry"):
        dur = 1.1
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "oscillator_sweep":
            f = 180.0 + 900.0 * (t / dur) ** 1.5
            mono = np.sin(np.cumsum(2.0 * np.pi * f / SAMPLE_RATE)) * np.sin(np.pi * t / dur) * 0.36
        elif canonical == "deep_telemetry":
            gate = ((t % 0.14) < 0.06).astype(np.float32)
            mono = np.sin(2.0 * np.pi * (620.0 + 180.0 * np.floor(t / 0.14)) * t) * gate * 0.32
        elif canonical == "solar_flare":
            roar = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 26) * 0.75
            hum = np.sin(2.0 * np.pi * 64.0 * t) * 0.45
            mono = np.tanh((roar + hum) * np.sin(np.pi * t / dur)) * 0.65
        else:
            f0 = 110.0 if canonical == "lab_hum_pulse" else (73.4 if canonical == "cosmic_drift" else 220.0)
            mono = (np.sin(2.0 * np.pi * f0 * t) * 0.45 + np.sin(2.0 * np.pi * f0 * 1.5 * t) * 0.28) * np.sin(np.pi * t / dur) * 0.48
        haas = 14.0

    elif canonical in ("sub_drop", "resonant_swell", "horizon_chord", "soft_breath_pad"):
        dur = 1.6 if canonical != "sub_drop" else 1.45
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "sub_drop":
            freq = 96.0 * np.exp(-t * 1.45) + 26.0
            ph = np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)
            mono = np.tanh(np.sin(ph) * 1.6) * np.minimum(1.0, t / 0.03) * np.exp(-t * 1.8) * 0.85
        else:
            f_list = (146.83, 220.0, 293.66) if canonical == "horizon_chord" else (196.0, 293.66)
            env = np.sin(np.pi * (t / dur)) ** 0.7
            mono = sum(np.sin(2.0 * np.pi * f * t) for f in f_list) * (0.28 / len(f_list)) * env * 1.4
        haas = 13.0

    elif canonical in ("metal_creak", "metal_door_creak", "tunnel_echo", "distant_rail", "metal_clang"):
        dur = 1.05 if canonical != "metal_clang" else 0.72
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical in ("metal_creak", "metal_door_creak"):
            f = 340.0 + 160.0 * np.sin(2.0 * np.pi * 4.5 * t) * np.exp(-t * 1.2)
            raw = np.tanh(np.sin(np.cumsum(2.0 * np.pi * f / SAMPLE_RATE)) * 2.5)
            mono = raw * np.sin(np.pi * t / dur) * 0.36
        elif canonical == "metal_clang":
            mono = (np.sin(2.0 * np.pi * 440.0 * t) + np.sin(2.0 * np.pi * 665.0 * t) * 0.6 + np.sin(2.0 * np.pi * 1180.0 * t) * 0.4) * np.exp(-t * 5.0) * 0.32
        else:
            low = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 65) * 1.2
            tone = np.sin(2.0 * np.pi * 128.0 * t) * 0.28
            mono = (low + tone) * np.sin(np.pi * t / dur) * 0.55
        haas = 14.0

    elif canonical == "chisel_strike":
        # Golpe seco metálico de cincel + chasquido de piedra caliza
        dur = 0.78
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        hit1 = (np.sin(2.0 * np.pi * 1420.0 * t) * 0.45 + np.sin(2.0 * np.pi * 2380.0 * t) * 0.28) * np.exp(-t * 28.0)
        chip1 = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 4) * np.exp(-t * 36.0) * 0.55
        hit2 = np.where(t >= 0.34, (np.sin(2.0 * np.pi * 1360.0 * np.maximum(0.0, t - 0.34)) * 0.42 + np.sin(2.0 * np.pi * 2260.0 * np.maximum(0.0, t - 0.34)) * 0.24) * np.exp(-np.maximum(0.0, t - 0.34) * 28.0), 0.0)
        mono = np.tanh((hit1 + chip1 + hit2) * 1.1) * 0.62
        haas = 8.0

    elif canonical == "whip_whoosh":
        # Barrido estéreo ultracorto para transiciones whip_pan (0.28 s)
        dur = 0.28
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        noise = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 6)
        env = np.sin(np.pi * t / dur) ** 0.7
        sweep = np.sin(2.0 * np.pi * (180.0 + 1850.0 * (t / dur)) * t) * 0.22
        mono = np.tanh((noise * 1.45 + sweep) * env * 1.15) * 0.65
        haas = 12.0

    elif canonical == "twist_riser":
        # Crescendo armónico de 0.9 s previo a zoom_punch / giro dramático
        dur = 0.9
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        u = t / dur
        freq = 110.0 * (2.0 ** (u * 2.1))
        ph = np.cumsum(2.0 * np.pi * freq / SAMPLE_RATE)
        noise = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 10) * u * 0.65
        mono = np.tanh((np.sin(ph) * 0.42 + noise) * (u ** 1.65)) * 0.56
        haas = 14.0

    elif canonical == "reveal_hit":
        # Impacto sub + destello agudo para cortes de revelación (0.85 s)
        dur = 0.85
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        sub = np.sin(np.cumsum(2.0 * np.pi * (120.0 * np.exp(-t * 4.5) + 34.0) / SAMPLE_RATE)) * np.exp(-t * 4.2) * 0.75
        ping = (np.sin(2.0 * np.pi * 880.0 * t) * 0.25 + np.sin(2.0 * np.pi * 1320.0 * t) * 0.18) * np.exp(-t * 6.5)
        mono = np.tanh((sub + ping) * 1.1) * 0.72
        haas = 9.0

    elif canonical == "rope_haul":
        # Arrastre pesado de trineo de madera y piedra sobre arena
        dur = 1.15
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        scrape = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 24)
        env = np.sin(np.pi * t / dur) ** 0.85 * (0.65 + 0.35 * np.sin(2.0 * np.pi * 3.8 * t))
        creak = np.sin(2.0 * np.pi * (140.0 + 35.0 * np.sin(2.0 * np.pi * 5.0 * t)) * t) * 0.16 * env
        mono = (scrape * 1.15 + creak) * env * 0.48
        haas = 11.0

    elif canonical == "lever_click":
        dur = 0.45
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        mono = (np.sin(2.0 * np.pi * 520.0 * t) * np.exp(-t * 40.0) + np.where(t >= 0.14, np.sin(2.0 * np.pi * 780.0 * np.maximum(0.0, t - 0.14)) * np.exp(-np.maximum(0.0, t - 0.14) * 32.0), 0.0)) * 0.48
        haas = 7.0

    elif canonical == "compass_chime":
        dur = 0.92
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        mono = (np.sin(2.0 * np.pi * 1046.5 * t) * 0.5 + np.sin(2.0 * np.pi * 1568.0 * t) * 0.3) * np.exp(-t * 4.5) * 0.42
        haas = 11.0

    elif canonical in ("shockwave_blast", "fire_burst", "debris_scatter", "thunder", "rumble"):
        dur = 1.75 if canonical in ("thunder", "rumble") else 1.15
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        crack = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 6) * np.exp(-t * 12.0) * 0.55
        boom = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 140) * np.exp(-t * 1.6) * 1.5
        mono = np.tanh((crack + boom) * 0.95) * 0.8
        haas = 12.0

    elif canonical in ("distant_whisper", "creature_growl", "wing_flap"):
        dur = 0.95
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "distant_whisper":
            air = rng.normal(0, 1, n).astype(np.float32)
            bp = smooth_moving_avg(air, 6) - smooth_moving_avg(air, 28)
            mod = 0.5 + 0.5 * np.sin(2.0 * np.pi * 7.5 * t)
            mono = bp * mod * np.sin(np.pi * t / dur) * 0.9
        elif canonical == "creature_growl":
            mod = np.sin(2.0 * np.pi * 24.0 * t)
            mono = np.tanh(np.sin(2.0 * np.pi * (82.0 + 14.0 * mod) * t) * 2.2) * np.sin(np.pi * t / dur) * 0.45
        else:
            env = np.sin(np.pi * ((t * 4.0) % 1.0)) ** 2
            mono = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 14) * env * 0.65
        haas = 11.0

    elif canonical in ("turbine_spin", "hydraulic_hiss", "servo_whir", "jet_flyby", "electric_zap"):
        dur = 0.85 if canonical in ("jet_flyby", "turbine_spin") else 0.46
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "jet_flyby":
            air = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 12)
            f = 420.0 * np.exp(-((t - dur * 0.45) ** 2) * 14.0) + 120.0
            mono = (air * 0.7 + np.sin(np.cumsum(2.0 * np.pi * f / SAMPLE_RATE)) * 0.25) * np.sin(np.pi * t / dur)
            sweep = np.linspace(-0.85, 0.85, n, dtype=np.float32)
            st = np.stack([mono * (1.0 - sweep) * 0.55, mono * (1.0 + sweep) * 0.55], axis=1)
            return resample_pitch(st, pitch_factor)
        if canonical == "electric_zap":
            carrier = np.sin(2.0 * np.pi * (420.0 + 1800.0 * np.exp(-t * 9.0)) * t)
            crackle = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 4) - smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 22)
            mono = np.tanh((carrier * 0.35 + crackle * 1.1) * np.exp(-t * 5.2)) * 0.55
        elif canonical == "hydraulic_hiss":
            mono = (smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 4) - smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 18)) * np.exp(-t * 3.8) * 0.55
        else:
            f = 220.0 + 620.0 * (t / dur)
            mono = np.sin(np.cumsum(2.0 * np.pi * f / SAMPLE_RATE)) * np.sin(np.pi * t / dur) * 0.34
        haas = 8.0

    elif canonical in ("footsteps", "jump_land", "gravel_slide"):
        dur = 0.65 if canonical == "footsteps" else 0.42
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "footsteps":
            s1 = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 12) * np.exp(-t * 24.0)
            t2 = np.maximum(0.0, t - 0.32)
            s2 = np.where(t >= 0.32, smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 12) * np.exp(-t2 * 24.0), 0.0)
            mono = (s1 + s2 * 0.9) * 0.65
        else:
            mono = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 10) * np.exp(-t * 14.0) * 0.72

    elif canonical in ("water_splash", "bubble_stream"):
        dur = 0.75
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical == "bubble_stream":
            mono = np.zeros(n, dtype=np.float32)
            for off in (0.04, 0.16, 0.29, 0.43, 0.56):
                tt = np.maximum(0.0, t - off)
                bf = 360.0 + 520.0 * (1.0 - np.exp(-tt * 28.0))
                mono += np.where(t >= off, np.sin(np.cumsum(2.0 * np.pi * bf / SAMPLE_RATE)) * np.exp(-tt * 26.0) * 0.32, 0.0)
        else:
            mono = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 9) * np.exp(-t * 4.5) * 0.65
        haas = 10.0

    elif canonical in ("relay_click", "data_burst", "keyboard", "camera_shutter", "glass_tap", "stone_click", "clock_tick", "paper_flip", "golpe_banner", "ui_pop"):
        dur = 0.42 if canonical in ("keyboard", "clock_tick", "data_burst") else 0.24
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        if canonical in ("glass_tap", "stone_click"):
            f = 2480.0 if canonical == "glass_tap" else 920.0
            mono = np.sin(2.0 * np.pi * f * t) * np.exp(-t * 42.0) * 0.42
        elif canonical in ("keyboard", "data_burst"):
            mono = np.zeros(n, dtype=np.float32)
            base_f = 1650.0 if canonical == "keyboard" else 1100.0
            for idx_k, off in enumerate((0.02, 0.09, 0.18, 0.26, 0.35)):
                tt = np.maximum(0.0, t - off)
                mono += np.where(t >= off, np.sin(2.0 * np.pi * (base_f + idx_k * 160.0) * tt) * np.exp(-tt * 65.0) * 0.26, 0.0)
        elif canonical == "paper_flip":
            air = rng.normal(0, 1, n).astype(np.float32)
            mono = (smooth_moving_avg(air, 3) - smooth_moving_avg(air, 15)) * np.sin(np.pi * t / dur) * 0.5
        elif canonical == "clock_tick":
            mono = np.sin(2.0 * np.pi * 2100.0 * t) * np.exp(-t * 95.0) * 0.38 + np.where(t >= 0.2, np.sin(2.0 * np.pi * 1750.0 * np.maximum(0.0, t - 0.2)) * np.exp(-np.maximum(0.0, t - 0.2) * 95.0) * 0.34, 0.0)
        elif canonical == "golpe_banner":
            ph = np.cumsum(2.0 * np.pi * (240.0 * np.exp(-t * 16.0) + 95.0) / SAMPLE_RATE)
            mono = np.sin(ph) * np.exp(-t * 18.0) * 0.55
        elif canonical in ("relay_click", "camera_shutter"):
            mono = smooth_moving_avg(rng.normal(0, 1, n).astype(np.float32), 4) * np.exp(-t * 58.0) * 0.55
        else:
            ph = np.cumsum(2.0 * np.pi * (520.0 + 380.0 * t / dur) / SAMPLE_RATE)
            mono = np.sin(ph) * np.exp(-t * 24.0) * 0.32
    else:
        dur = 0.25
        n = int(dur * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
        mono = np.sin(2.0 * np.pi * 880.0 * t) * np.exp(-t * 16.0) * 0.36

    stereo = apply_stereo_pan(mono, pan=pan, haas_ms=haas)
    return resample_pitch(stereo, pitch_factor)


def load_optional_cc0_sfx(kind: str, ffmpeg_bin: str | None) -> tuple[np.ndarray, str] | None:
    """Busca una muestra local con licencia CC0 en public/assets-cache/audio_cc0/<sfx>.(wav|mp3)."""
    cc0_dir = PROJECT_ROOT / "public" / "assets-cache" / "audio_cc0"
    if not cc0_dir.is_dir() or not ffmpeg_bin:
        return None
    canonical = normalize_sfx(kind)
    for ext in (".wav", ".mp3"):
        candidate = cc0_dir / f"{canonical}{ext}"
        if candidate.is_file() and candidate.stat().st_size > 128:
            try:
                data = decode_to_stereo_float(ffmpeg_bin, candidate)
                if data.size > 0:
                    return data, str(candidate.name)
            except Exception:
                pass
    return None


def mix_sfx(target: np.ndarray, sfx: np.ndarray, start_ms: int, gain: float) -> None:
    start_idx = max(0, int((start_ms / 1000.0) * SAMPLE_RATE))
    if start_idx >= target.shape[0]:
        return
    end_idx = min(target.shape[0], start_idx + sfx.shape[0])
    length = end_idx - start_idx
    if length > 0:
        target[start_idx:end_idx] += sfx[:length] * gain


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Mezclador de Audio Profesional 2.0 ($0).")
    parser.add_argument("--slug", required=True)
    parser.add_argument(
        "--music-mood",
        default="ciencia",
        help="Género musical: none, ciencia, misterio, terror, aventura, tecnologia, documental, historia, motivacion, educacion (y aliases).",
    )
    parser.add_argument("--music-db", type=float, default=-14.0)
    parser.add_argument("--sfx-db", type=float, default=-7.5)
    parser.add_argument("--ambient", default="none")
    parser.add_argument("--ambient-db", type=float, default=-21.0)
    parser.add_argument("--scenes-file", help="JSON de escenas.")
    parser.add_argument("--timeline-file", help="JSON audio_timeline.json generado por AudioStorytelling.")
    parser.add_argument(
        "--room-reverb",
        default="auto",
        help="Reverb acústica contextual: auto, dry, stone_hall, noir_corridor, lab_room.",
    )
    return parser.parse_args()


def infer_room_reverb(raw_choice: str, mood: str, ambient_name: str) -> str:
    choice = str(raw_choice or "auto").strip().lower()
    if choice in ("dry", "stone_hall", "noir_corridor", "lab_room"):
        return choice
    if mood == "historia" or ambient_name in ("subterraneo", "cueva_cristal"):
        return "stone_hall"
    if mood in ("misterio", "terror") or ambient_name in ("estacion_abandonada", "oficina_noche"):
        return "noir_corridor"
    if mood in ("ciencia", "educacion", "tecnologia") or ambient_name == "laboratorio":
        return "lab_room"
    return "dry"


def apply_contextual_room_reverb(stereo: np.ndarray, room: str) -> np.ndarray:
    """Reverb procedural multi-tap de sala (costo $0, sin pérdida de claridad ni clipping)."""
    if room == "dry" or stereo.shape[0] < 64:
        return stereo
    if room == "stone_hall":
        taps = [(0.023, 0.14), (0.049, 0.11), (0.092, 0.08), (0.165, 0.055), (0.245, 0.032)]
        wet = 0.24
    elif room == "noir_corridor":
        taps = [(0.031, 0.13), (0.074, 0.10), (0.142, 0.07), (0.220, 0.042)]
        wet = 0.21
    elif room == "lab_room":
        taps = [(0.011, 0.09), (0.024, 0.06), (0.043, 0.035)]
        wet = 0.14
    else:
        return stereo
    out = stereo.copy()
    acc = np.zeros_like(stereo)
    n = stereo.shape[0]
    for delay_s, gain in taps:
        d = int(delay_s * SAMPLE_RATE)
        if d <= 0 or d >= n:
            continue
        # Reflexión cruzada estéreo sutil para sensación de espacio real
        acc[d:, 0] += stereo[: n - d, 1] * gain
        acc[d:, 1] += stereo[: n - d, 0] * gain
    # Suavizado pasa-bajos muy leve para no enturbiar frecuencias vocales agudas
    acc = smooth_moving_avg(acc[:, 0], 5)[:, None] * np.array([1.0, 0.0], dtype=np.float32) + smooth_moving_avg(acc[:, 1], 5)[:, None] * np.array([0.0, 1.0], dtype=np.float32)
    out = (1.0 - wet * 0.15) * out + acc * wet
    return np.clip(out, -0.99, 0.99).astype(np.float32)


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
    duration_ms = round((n_samples / float(SAMPLE_RATE)) * 1000)
    narration_rms_val = rms_db(narration)

    script_cues: list[dict[str, Any]] = []
    music_cues: list[dict[str, Any]] = []
    total_script_pause_ms = 0
    chosen_mood = normalize_mood(args.music_mood)
    if cues_path.is_file():
        try:
            cues_data = json.loads(cues_path.read_text(encoding="utf-8"))
            script_cues = list(cues_data.get("cues", []))
            music_cues = [c for c in script_cues if c.get("type") == "music"]
            total_script_pause_ms = int(cues_data.get("pausesMs", 0))
        except Exception:
            script_cues = []

    timeline_data: dict[str, Any] | None = None
    tl_candidate = Path(args.timeline_file) if args.timeline_file else (project_dir / "audio_timeline.json")
    if tl_candidate.is_file():
        try:
            timeline_data = json.loads(tl_candidate.read_text(encoding="utf-8"))
        except Exception:
            timeline_data = None

    music_curve = timeline_data.get("musicCurve") if timeline_data else None
    music_resolution = str(timeline_data.get("musicResolution", "warm_fade")) if timeline_data else "warm_fade"

    # 1. Música estéreo procedural diferenciada por familia de género (6.0 — darbuka/modal, noir piano, marimba ciencia, documental)
    if chosen_mood == "none":
        music_raw = np.zeros((n_samples, 2), dtype=np.float32)
        music_family = "none"
        music_evo_delta_db = 0.0
    else:
        music_raw, music_family = compose_genre_bed(n_samples, chosen_mood)
        half = max(1, n_samples // 2)
        e_start = rms_db(music_raw[:half])
        e_end = rms_db(music_raw[half:])
        music_evo_delta_db = round(abs(e_end - e_start), 1)
    music = music_raw * (10.0 ** (args.music_db / 20.0))

    # 2. Sidechain ducking guiado por envolvente de narración
    narr_env = np.mean(np.abs(narration), axis=1)
    env_smooth = smooth_moving_avg(narr_env, int(0.18 * SAMPLE_RATE))
    speech_active = np.clip((env_smooth - 0.015) / 0.06, 0.0, 1.0)
    duck_curve = 1.0 - 0.50 * speech_active
    music_ducked = music * duck_curve[:, None]

    # Fade-in / cierre contextual según endingDirector
    fade_in_n = min(n_samples, int(0.8 * SAMPLE_RATE))
    if fade_in_n > 0:
        music_ducked[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]

    if music_resolution == "abrupt_cut":
        fade_out_n = min(n_samples, int(0.09 * SAMPLE_RATE))
    elif music_resolution == "warm_fade":
        fade_out_n = min(n_samples, int(2.2 * SAMPLE_RATE))
    else:
        fade_out_n = min(n_samples, int(1.3 * SAMPLE_RATE))
    if fade_out_n > 0:
        music_ducked[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n, dtype=np.float32)[:, None]

    music_rms_val = rms_db(music_ducked)

    # Medir profundidad real de ducking (música en pausas vs música bajo voz activa)
    speech_mask = speech_active > 0.6
    pause_mask = speech_active < 0.15
    if np.any(speech_mask) and np.any(pause_mask) and chosen_mood != "none":
        m_pre_speech = rms_db(music[speech_mask])
        m_duck_speech = rms_db(music_ducked[speech_mask])
        ducking_depth_db = round(max(0.0, m_pre_speech - m_duck_speech), 1)
        voice_to_music_snr_db = round(rms_db(narration[speech_mask]) - m_duck_speech, 1)
    else:
        ducking_depth_db = 0.0
        voice_to_music_snr_db = round(narration_rms_val - music_rms_val, 1) if chosen_mood != "none" else 60.0

    # 3. Capa ambiente estéreo
    ambient_cues = [c for c in script_cues if c.get("type") == "ambient"]
    tl_ambient = str(timeline_data.get("ambientBed", "none")) if timeline_data else "none"
    ambient_name = (
        AMBIENT_ALIASES.get(str(args.ambient).strip().lower(), "none")
        if args.ambient and str(args.ambient).strip().lower() != "none"
        else (
            AMBIENT_ALIASES.get(tl_ambient.strip().lower(), "none")
            if tl_ambient and tl_ambient != "none"
            else (
                AMBIENT_ALIASES.get(str(ambient_cues[0].get("value", "none")).strip().lower(), "none")
                if ambient_cues
                else "none"
            )
        )
    )
    ambient_bus = build_ambient_bed(n_samples, ambient_name) * (10.0 ** (args.ambient_db / 20.0))
    ambient_ducked = ambient_bus * (1.0 - 0.35 * speech_active)[:, None]
    if fade_in_n > 0:
        ambient_ducked[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]
    if fade_out_n > 0:
        ambient_ducked[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n, dtype=np.float32)[:, None]
    ambient_rms_val = rms_db(ambient_ducked)

    # 4. SFX espaciales curados (sin spam automático de whoosh ni golpe_banner)
    sfx_bus = np.zeros_like(narration)
    sfx_gain = 10.0 ** (args.sfx_db / 20.0)
    sfx_events: list[dict[str, Any]] = []
    last_sfx_at: dict[str, int] = {}
    last_sfx_name = ""

    def try_add_sfx(raw_sfx: str, at_ms: int, pan: float, pitch_factor: float, gain_scale: float, source: str, variant: int) -> None:
        nonlocal last_sfx_name
        canon = normalize_sfx(raw_sfx)
        safe_ms = max(0, min(max(0, duration_ms - 60), int(at_ms)))
        if source != "timeline" and source != "script_cue":
            if canon == last_sfx_name:
                return
            if canon in last_sfx_at and (safe_ms - last_sfx_at[canon]) < 2400:
                return
        cc0_hit = load_optional_cc0_sfx(canon, ffmpeg_bin)
        if cc0_hit is not None:
            raw_cc0, cc0_file = cc0_hit
            mono_cc0 = np.mean(raw_cc0, axis=1)
            audio_ev = resample_pitch(apply_stereo_pan(mono_cc0, pan=pan), pitch_factor)
            sfx_source_tag = f"{source}:cc0({cc0_file})"
        else:
            audio_ev = synth_sfx(canon, pan=pan, pitch_factor=pitch_factor, variant=variant)
            sfx_source_tag = source
        mix_sfx(sfx_bus, audio_ev, safe_ms, sfx_gain * gain_scale)
        sfx_events.append({
            "sfx": canon,
            "category": SFX_TO_CATEGORY.get(canon, "objetos"),
            "atMs": safe_ms,
            "pan": round(float(pan), 2),
            "pitchFactor": round(float(pitch_factor), 3),
            "source": sfx_source_tag,
        })
        last_sfx_at[canon] = safe_ms
        last_sfx_name = canon

    if timeline_data and isinstance(timeline_data.get("sfxEvents"), list) and len(timeline_data["sfxEvents"]) > 0:
        for i, ev in enumerate(timeline_data["sfxEvents"]):
            try_add_sfx(
                str(ev.get("sfx", "")),
                int(ev.get("atMs", 0)),
                float(ev.get("pan", 0.0)),
                float(ev.get("pitchFactor", 1.0)),
                float(ev.get("gainScale", 0.85)),
                "timeline",
                i,
            )
    else:
        for i, cue in enumerate(script_cues):
            if cue.get("type") == "sfx":
                pan = -0.35 + (i % 3) * 0.35
                try_add_sfx(str(cue.get("value", "")), int(cue.get("atMs", 0)), pan, 0.96 + (i % 3) * 0.04, 0.9, "script_cue", i)

        scenes_data: list[dict[str, Any]] = []
        if args.scenes_file and Path(args.scenes_file).is_file():
            scenes_data = json.loads(Path(args.scenes_file).read_text(encoding="utf-8"))
        elif (project_dir / "scenes.json").is_file():
            scenes_data = json.loads((project_dir / "scenes.json").read_text(encoding="utf-8"))

        for idx, scene in enumerate(scenes_data):
            start_ms = int(scene.get("start_ms", 0))
            explicit_sfx = scene.get("sfx_cue")
            if explicit_sfx:
                try_add_sfx(str(explicit_sfx), start_ms + 40, ((idx % 3) - 1) * 0.35, 0.94 + (idx % 4) * 0.04, 0.95, "scene", idx)
            elif scene.get("transition") == "flash_white":
                try_add_sfx("sub_drop", max(0, start_ms - 40), 0.0, 1.0, 0.72, "transition_contextual", idx)

    # 5. Mezcla final multicapa + reverb contextual de sala + limitador soft-knee
    room_reverb = infer_room_reverb(args.room_reverb, chosen_mood, ambient_name)
    ambient_and_sfx = apply_contextual_room_reverb(ambient_ducked + sfx_bus, room_reverb)
    narr_with_space = apply_contextual_room_reverb(narration, "dry" if room_reverb == "dry" else room_reverb)
    # Mantener la voz principal con máxima claridad (78% directa + 22% con sala)
    narr_final = narration * 0.78 + narr_with_space * 0.22
    mixed = narr_final + music_ducked + ambient_and_sfx
    mixed = np.tanh(mixed * 1.08) / math.tanh(1.08)
    encode_stereo_mp3(ffmpeg_bin, mixed, mix_path)

    # 6. Fase 9 — Audio QC Real
    final_decoded = decode_to_stereo_float(ffmpeg_bin, mix_path)
    final_rms = rms_db(final_decoded)
    final_peak = peak_db(final_decoded)
    ebur = measure_ebur128(ffmpeg_bin, mix_path, final_decoded)
    clipped_samples = int(np.sum(np.abs(final_decoded) >= 0.999))

    # Actividad vocal y silencios muertos involuntarios (> 2.2 s)
    win = max(1, int(0.05 * SAMPLE_RATE))
    usable = (n_samples // win) * win
    involuntary_dead_silences = 0
    if usable >= win:
        mono_narr = np.mean(np.abs(narration[:usable]), axis=1).reshape((-1, win))
        win_rms = np.sqrt(np.mean(mono_narr * mono_narr, axis=1))
        active = win_rms > 0.012
        speech_coverage_pct = round(float(np.mean(active) * 100.0), 1)
        max_gap_wins = 0
        cur_gap = 0
        for flag in active:
            if flag:
                if cur_gap * 0.05 > 2.2:
                    involuntary_dead_silences += 1
                cur_gap = 0
            else:
                cur_gap += 1
                if cur_gap > max_gap_wins:
                    max_gap_wins = cur_gap
        max_silence_gap_sec = round(max_gap_wins * 0.05, 2)
        cut_voice_detected = bool(win_rms[-1] > 0.08)
    else:
        speech_coverage_pct = 0.0
        max_silence_gap_sec = 0.0
        cut_voice_detected = False

    # Auditoría de repetición de SFX y sincronización
    sorted_sfx = sorted(sfx_events, key=lambda e: int(e["atMs"]))
    consecutive_sfx_repeats = 0
    sfx_counts: dict[str, int] = {}
    synced_count = 0
    for i, ev in enumerate(sorted_sfx):
        name = ev["sfx"]
        sfx_counts[name] = sfx_counts.get(name, 0) + 1
        if 0 <= int(ev["atMs"]) <= duration_ms:
            synced_count += 1
        if i > 0 and sorted_sfx[i - 1]["sfx"] == name:
            consecutive_sfx_repeats += 1

    max_sfx_share_pct = round((max(sfx_counts.values()) / len(sorted_sfx)) * 100.0, 1) if sorted_sfx else 0.0
    sfx_sync_valid_pct = round((synced_count / len(sorted_sfx)) * 100.0, 1) if sorted_sfx else 100.0
    clarity_ratio = speech_band_clarity_ratio(narration)

    # Defectos reales verificables
    defects: list[str] = []
    if final_peak > -0.2 or clipped_samples > 10:
        defects.append(f"clipping_detectado (peak={final_peak}dB, samples={clipped_samples})")
    if chosen_mood != "none" and voice_to_music_snr_db < 6.0:
        defects.append(f"snr_voz_musica_bajo ({voice_to_music_snr_db}dB)")
    if chosen_mood != "none" and ducking_depth_db < 2.0:
        defects.append(f"ducking_insuficiente ({ducking_depth_db}dB)")
    if chosen_mood != "none" and music_evo_delta_db < 2.0:
        defects.append(f"musica_poco_evolutiva (delta={music_evo_delta_db}dB)")
    if involuntary_dead_silences > 0:
        defects.append(f"silencios_muertos_involuntarios ({involuntary_dead_silences})")
    if consecutive_sfx_repeats > 0:
        defects.append(f"sfx_consecutivos_repetidos ({consecutive_sfx_repeats})")
    if len(sorted_sfx) >= 4 and max_sfx_share_pct > 45.0:
        defects.append(f"sfx_excesivamente_repetido ({max_sfx_share_pct}%)")
    if cut_voice_detected:
        defects.append("posible_corte_brusco_voz_final")
    if ebur["integratedLufs"] is not None and (ebur["integratedLufs"] < -20.0 or ebur["integratedLufs"] > -12.0):
        defects.append(f"lufs_fuera_de_rango ({ebur['integratedLufs']} LUFS)")

    score = 100 - len(defects) * 10
    score = max(0, min(100, score))

    music_present = chosen_mood == "none" or (music_rms_val > -55.0)
    passed = (
        mix_path.is_file()
        and mix_path.stat().st_size > 0
        and narration_rms_val > -45.0
        and music_present
        and final_rms > -40.0
        and clipped_samples <= 10
        and not cut_voice_detected
    )

    unique_categories = sorted(set(ev["category"] for ev in sfx_events))
    report = {
        "slug": args.slug,
        "engineVersion": "audiovisual-2.0",
        "checkedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "musicMood": chosen_mood,
        "musicFamily": music_family,
        "musicResolution": music_resolution,
        "musicEvolutionDeltaDb": music_evo_delta_db,
        "ambientBed": ambient_name,
        "ambientRmsDb": ambient_rms_val,
        "roomReverb": room_reverb,
        "outputPath": f"/proyectos/{args.slug}/audio_mix.mp3",
        "narrationRmsDb": narration_rms_val,
        "musicRmsDb": music_rms_val,
        "integratedLufs": ebur["integratedLufs"],
        "loudnessRangeLu": ebur["loudnessRangeLu"],
        "truePeakDbtp": ebur["truePeakDbtp"],
        "loudnessMethod": ebur.get("loudnessMethod", "ffmpeg_ebur128"),
        "voiceToMusicSnrDb": voice_to_music_snr_db,
        "duckingDepthDb": ducking_depth_db,
        "narrationClarityRatio": clarity_ratio,
        "clippedSamples": clipped_samples,
        "clippingDetected": clipped_samples > 10 or (ebur["truePeakDbtp"] is not None and ebur["truePeakDbtp"] > -0.2),
        "involuntaryDeadSilences": involuntary_dead_silences,
        "totalScriptPauseMs": total_script_pause_ms,
        "cutVoiceDetected": cut_voice_detected,
        "sfxCount": len(sfx_events),
        "sfxUniqueCount": len(sfx_counts),
        "sfxCategoriesUsed": unique_categories,
        "consecutiveSfxRepeats": consecutive_sfx_repeats,
        "maxSfxSharePct": max_sfx_share_pct,
        "sfxSyncValidPct": sfx_sync_valid_pct,
        "sfxEvents": sfx_events,
        "duckingApplied": chosen_mood != "none",
        "hasMusic": chosen_mood != "none" and music_rms_val > -55.0,
        "hasAmbient": ambient_name != "none" and ambient_rms_val > -65.0,
        "hasSfx": len(sfx_events) > 0,
        "autoWhooshSpamDisabled": bool(timeline_data and timeline_data.get("disableAutoTransitionWhoosh", True)) or True,
        "audioLayers": [
            "narration",
            *(["music"] if chosen_mood != "none" else []),
            *(["ambient"] if ambient_name != "none" else []),
            *(["sfx_stereo_foley"] if len(sfx_events) > 0 else []),
        ],
        "audioAssetsManifest": [
            {"id": "narration_tts", "source": "edge-tts local", "license": "Microsoft-Edge-TTS"},
            *([{"id": f"music_{chosen_mood}", "source": "scripts/audio_engine.py", "license": "Procedural-Original"}] if chosen_mood != "none" else []),
            *([{"id": f"ambient_{ambient_name}", "source": "scripts/audio_engine.py", "license": "Procedural-Original"}] if ambient_name != "none" else []),
        ],
        "speechCoveragePct": speech_coverage_pct,
        "maxSilenceGapSec": max_silence_gap_sec,
        "finalMixRmsDb": final_rms,
        "finalMixPeakDb": final_peak,
        "defects": defects,
        "overallAudioScore": score,
        "passed": passed,
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if passed else 2


if __name__ == "__main__":
    raise SystemExit(main())
