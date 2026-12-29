"""Utilidades de masterización y reverb contextual para IAvideoPlataform 6.0 ($0.00)."""

from __future__ import annotations

import numpy as np

SAMPLE_RATE = 44100


def smooth_moving_avg(x: np.ndarray, window: int) -> np.ndarray:
    if window <= 1:
        return x
    kernel = np.ones(window, dtype=np.float32) / float(window)
    return np.convolve(x, kernel, mode="same")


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
    acc = np.zeros_like(stereo)
    n = stereo.shape[0]
    for delay_s, gain in taps:
        d = int(delay_s * SAMPLE_RATE)
        if d <= 0 or d >= n:
            continue
        acc[d:, 0] += stereo[: n - d, 1] * gain
        acc[d:, 1] += stereo[: n - d, 0] * gain
    acc_l = smooth_moving_avg(acc[:, 0], 5)
    acc_r = smooth_moving_avg(acc[:, 1], 5)
    acc = np.stack([acc_l, acc_r], axis=1)
    out = (1.0 - wet * 0.15) * stereo + acc * wet
    return np.clip(out, -0.99, 0.99).astype(np.float32)
