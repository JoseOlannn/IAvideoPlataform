"""Compositor musical procedural diferenciado por familia de género ($0.00, 100% local).

Familias acústicas distintas (NO simples cambios de volumen sobre el mismo pad):
- `historical_ancient` (historia, egipto, roma, grecia): darbuka / frame-drum + escala modal (frigia/dórica) + flauta/cuerda punteada.
- `noir_thriller` (misterio, terror): pulso de contrabajo pizzicato + acordes oscuros minimalistas de piano menor.
- `science_edu` (ciencia, educacion, tecnologia, motivacion): pulso ligero de marimba / pluck brillante en escala pentatónica.
- `documentary` (documental, aventura): cama de cuerdas cálidas con dinámica de crescendo.
"""

from __future__ import annotations

import math
import numpy as np

SAMPLE_RATE = 44100


def map_mood_to_family(mood: str) -> str:
    key = str(mood or "documental").strip().lower()
    if key in ("historia", "history", "historical_ancient"):
        return "historical_ancient"
    if key in ("misterio", "terror", "mystery", "suspense", "horror", "noir_thriller"):
        return "noir_thriller"
    if key in ("comedia", "comedy", "humor", "comedy_playful"):
        return "comedy_playful"
    if key in ("scifi", "sci-fi", "ciencia_ficcion", "futurista", "espacio", "scifi_cinematic"):
        return "scifi_cinematic"
    if key in ("ciencia", "educacion", "tecnologia", "motivacion", "science_edu", "science_doc", "energetic"):
        return "science_edu"
    return "documentary"


def _frame_drum_hit(n: int, base_hz: float, decay: float, amp: float) -> np.ndarray:
    t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
    freq = base_hz * np.exp(-t * 14.0) + base_hz * 0.48
    phase = 2.0 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    env = np.exp(-t * decay)
    return (np.sin(phase) * env * amp).astype(np.float32)


def _plucked_note(freq: float, dur_s: float, amp: float, brightness: float = 0.45) -> np.ndarray:
    n = max(1, int(dur_s * SAMPLE_RATE))
    t = np.arange(n, dtype=np.float32) / SAMPLE_RATE
    sig = (
        np.sin(2.0 * np.pi * freq * t)
        + brightness * np.sin(2.0 * np.pi * freq * 2.0 * t) * np.exp(-t * 6.5)
        + (brightness * 0.4) * np.sin(2.0 * np.pi * freq * 3.0 * t) * np.exp(-t * 11.0)
    )
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * (2.6 if freq < 220 else 4.2))
    return (sig * env * amp).astype(np.float32)


def _add_stereo(buf: np.ndarray, mono: np.ndarray, start_idx: int, pan: float = 0.0) -> None:
    if start_idx >= buf.shape[0] or start_idx < 0:
        return
    length = min(mono.shape[0], buf.shape[0] - start_idx)
    if length <= 0:
        return
    ang = (max(-1.0, min(1.0, pan)) + 1.0) * (math.pi / 4.0)
    buf[start_idx : start_idx + length, 0] += mono[:length] * math.cos(ang)
    buf[start_idx : start_idx + length, 1] += mono[:length] * math.sin(ang)


def compose_genre_bed(n_samples: int, mood: str) -> tuple[np.ndarray, str]:
    """Genera una cama musical estéreo auténticamente distinta por familia de género."""
    family = map_mood_to_family(mood)
    dur_s = n_samples / float(SAMPLE_RATE)
    buf = np.zeros((n_samples, 2), dtype=np.float32)
    t = np.arange(n_samples, dtype=np.float32) / SAMPLE_RATE

    if family == "historical_ancient":
        # Escala frigia dominante en Re (sonido mediterráneo/antiguo cálido)
        scale = [146.83, 155.56, 185.00, 196.00, 220.00, 233.08, 293.66]
        bpm = 88.0
        beat_n = int((60.0 / bpm) * SAMPLE_RATE)
        # Bordón suave de cuerda grave
        drone = (np.sin(2 * np.pi * 73.42 * t) * 0.14 + np.sin(2 * np.pi * 110.0 * t) * 0.09)
        lfo = 0.72 + 0.28 * np.sin(2 * np.pi * 0.18 * t)
        buf[:, 0] += (drone * lfo).astype(np.float32)
        buf[:, 1] += (drone * lfo).astype(np.float32)
        # Percusión suave frame drum / darbuka
        pattern = [1.0, 0.0, 0.55, 0.0, 0.85, 0.35, 0.6, 0.0]
        step = 0
        for idx in range(0, n_samples, beat_n // 2):
            strength = pattern[step % len(pattern)]
            if strength > 0:
                is_dum = (step % 4 == 0)
                hit = _frame_drum_hit(
                    min(int(0.28 * SAMPLE_RATE), n_samples - idx),
                    base_hz=118.0 if is_dum else 265.0,
                    decay=9.0 if is_dum else 19.0,
                    amp=0.28 * strength,
                )
                _add_stereo(buf, hit, idx, pan=-0.18 if is_dum else 0.22)
            # Cuerda/flauta modal en negra
            if step % 2 == 0:
                note = scale[(step // 2 * 3 + (step // 8)) % len(scale)]
                if step % 8 != 6:
                    pluck = _plucked_note(note, 0.58, amp=0.16, brightness=0.42)
                    _add_stereo(buf, pluck, idx, pan=0.24 if (step % 4 == 0) else -0.24)
            step += 1

    elif family == "noir_thriller":
        # Pulso grave de contrabajo + piano menor disperso
        bass_notes = [82.41, 82.41, 92.50, 73.42, 65.41, 73.42, 82.41, 61.74]
        piano_notes = [329.63, 392.00, 369.99, 293.66, 261.63, 311.13]
        bpm = 72.0
        beat_n = int((60.0 / bpm) * SAMPLE_RATE)
        pad = np.sin(2 * np.pi * 82.41 * t) * 0.09 + np.sin(2 * np.pi * 123.47 * t) * 0.06
        buf[:, 0] += pad.astype(np.float32)
        buf[:, 1] += pad.astype(np.float32)
        step = 0
        for idx in range(0, n_samples, beat_n):
            b_hz = bass_notes[step % len(bass_notes)]
            b_sig = _plucked_note(b_hz, 0.72, amp=0.28, brightness=0.22)
            _add_stereo(buf, b_sig, idx, pan=-0.12)
            if step % 3 == 0:
                p_hz = piano_notes[(step // 3) % len(piano_notes)]
                p_sig = _plucked_note(p_hz, 1.45, amp=0.15, brightness=0.35)
                _add_stereo(buf, p_sig, idx + beat_n // 4, pan=0.28)
            step += 1

    elif family == "comedy_playful":
        # Bajo pizzicato saltarín + marimba/xilófono juguetón en Do mayor
        bass_notes = [130.81, 164.81, 196.00, 164.81, 146.83, 196.00, 174.61, 196.00]
        marimba = [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 440.00, 587.33]
        bpm = 128.0
        step_n = int((60.0 / bpm / 2.0) * SAMPLE_RATE)
        step = 0
        for idx in range(0, n_samples, step_n):
            if step % 2 == 0:
                b_sig = _plucked_note(bass_notes[(step // 2) % len(bass_notes)], 0.24, amp=0.25, brightness=0.32)
                _add_stereo(buf, b_sig, idx, pan=-0.16)
            if step % 3 == 0 or step % 8 == 5:
                m_sig = _plucked_note(marimba[(step * 2) % len(marimba)], 0.2, amp=0.22, brightness=0.6)
                _add_stereo(buf, m_sig, idx, pan=0.32 if step % 2 == 0 else -0.3)
            if step % 8 == 6:
                pop = _frame_drum_hit(min(int(0.12 * SAMPLE_RATE), n_samples - idx), base_hz=320.0, decay=28.0, amp=0.2)
                _add_stereo(buf, pop, idx, pan=0.15)
            step += 1

    elif family == "scifi_cinematic":
        # Pad espacial FM suave + arpegio cristalino + pulso sub-grave
        arp = [220.00, 261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 293.66]
        bpm = 96.0
        step_n = int((60.0 / bpm / 2.0) * SAMPLE_RATE)
        carrier = np.sin(2.0 * np.pi * 110.0 * t + 1.4 * np.sin(2.0 * np.pi * 55.0 * t)) * 0.1
        shimmer = np.sin(2.0 * np.pi * 164.81 * t + 0.6 * np.sin(2.0 * np.pi * 0.22 * t)) * 0.06
        buf[:, 0] += (carrier + shimmer).astype(np.float32)
        buf[:, 1] += (carrier * 0.96 + shimmer * 1.04).astype(np.float32)
        step = 0
        for idx in range(0, n_samples, step_n):
            a_sig = _plucked_note(arp[step % len(arp)], 0.42, amp=0.16, brightness=0.52)
            _add_stereo(buf, a_sig, idx, pan=math.sin(step * 0.7) * 0.45)
            if step % 4 == 0:
                sub = _frame_drum_hit(min(int(0.32 * SAMPLE_RATE), n_samples - idx), base_hz=72.0, decay=7.5, amp=0.26)
                _add_stereo(buf, sub, idx, pan=0.0)
            step += 1

    elif family == "science_edu":
        # Marimba / pluck ligero y curioso en escala pentatónica mayor
        scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]
        bpm = 112.0
        step_n = int((60.0 / bpm / 2.0) * SAMPLE_RATE)
        step = 0
        for idx in range(0, n_samples, step_n):
            note = scale[(step * 2 + (step // 4)) % len(scale)]
            if step % 2 == 0 or step % 7 == 0:
                m_sig = _plucked_note(note, 0.36, amp=0.22, brightness=0.28)
                _add_stereo(buf, m_sig, idx, pan=0.3 if step % 4 == 0 else -0.3)
            if step % 4 == 0:
                sub = _plucked_note(note * 0.25 if note > 300 else note * 0.5, 0.42, amp=0.16, brightness=0.12)
                _add_stereo(buf, sub, idx, pan=0.0)
            step += 1
    else:
        # Cama documental cálida con crescendo suave
        prog = [(130.81, 196.0, 261.63), (110.0, 164.81, 220.0), (146.83, 220.0, 293.66), (98.0, 146.83, 196.0)]
        seg_n = max(1, n_samples // 4)
        for i, (r1, r2, r3) in enumerate(prog):
            s = i * seg_n
            e = n_samples if i == 3 else (i + 1) * seg_n
            tt = np.arange(e - s, dtype=np.float32) / SAMPLE_RATE
            env = np.minimum(1.0, tt / 0.8) * np.minimum(1.0, (e - s - np.arange(e - s)) / (0.8 * SAMPLE_RATE))
            chord = (np.sin(2 * np.pi * r1 * tt) + 0.7 * np.sin(2 * np.pi * r2 * tt) + 0.5 * np.sin(2 * np.pi * r3 * tt)) * 0.11 * env
            buf[s:e, 0] += chord.astype(np.float32)
            buf[s:e, 1] += chord.astype(np.float32) * 0.96

    # Dinámica evolutiva real + respiro pre-clímax + cadencia resuelta final (7.0)
    env_curve = np.linspace(0.45, 1.38, n_samples, dtype=np.float32)
    if dur_s > 6:
        env_curve *= 0.9 + 0.14 * np.sin(2 * np.pi * t / max(6.0, dur_s * 0.55))
        # Respiro dramático (-3 dB) justo antes del clímax (~65-70% de la pista)
        dip_center = 0.67 * dur_s
        dip = 1.0 - 0.28 * np.exp(-((t - dip_center) ** 2) / max(0.4, (dur_s * 0.04) ** 2))
        env_curve *= dip.astype(np.float32)
    # Cadencia suave en el último 1.0 s
    fade_n = min(n_samples // 5, int(1.0 * SAMPLE_RATE))
    if fade_n > 10:
        env_curve[-fade_n:] *= np.linspace(1.0, 0.62, fade_n, dtype=np.float32)
    buf *= env_curve[:, None]
    peak = float(np.max(np.abs(buf)))
    if peak > 0.01:
        buf = (buf / peak) * 0.85
    return buf.astype(np.float32), family
