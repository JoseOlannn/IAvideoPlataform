#!/usr/bin/env python3
"""Auditoría visual v11.0 — Motor Cinematográfico Universal de 6 Capas.
Genera:
- public/proyectos/v11_cinematic_before_after.png (ANTES vs DESPUÉS v11.0)
- contact_sheet.png actualizado para val-v10-tenochtitlan-lago y val-v9-ciega-aviones-ruta
- public/proyectos/v11_cinematic_audit.json
"""

from __future__ import annotations

import io
import json
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from qc_video import find_remotion_binary

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"
SNAPS = PROJECTS / "_v11_before_snapshots"
SLUGS = ["val-v10-tenochtitlan-lago", "val-v9-ciega-aviones-ruta"]


def load_font(size: int):
    for p in (
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def extract_frame(ffmpeg: str, mp4: Path, t_sec: float, size: tuple[int, int]) -> Image.Image:
    proc = subprocess.run(
        [
            ffmpeg, "-v", "error", "-ss", f"{max(0.0, t_sec):.3f}",
            "-i", str(mp4), "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "pipe:1",
        ],
        capture_output=True,
        check=False,
    )
    if proc.returncode == 0 and proc.stdout:
        return Image.open(io.BytesIO(proc.stdout)).convert("RGB").resize(size, Image.Resampling.LANCZOS)
    return Image.new("RGB", size, (10, 15, 28))


def measure_wav_vad(ffmpeg: str, mp3: Path) -> tuple[int, int]:
    proc = subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
        capture_output=True,
        check=False,
    )
    with wave.open(io.BytesIO(proc.stdout), "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    win = max(1, int(sr * 0.01))
    n = len(pcm) // win
    rms = np.sqrt(np.mean(pcm[: n * win].reshape(n, win) ** 2, axis=1))
    thresh = max(0.012, float(np.max(rms)) * 0.045)
    active = np.where(rms >= thresh)[0]
    if len(active) == 0:
        return 0, int(round(len(pcm) * 1000.0 / max(1, sr)))
    return int(active[0] * 10), int((active[-1] + 1) * 10)


def read_json(p: Path) -> dict:
    return json.loads(p.read_text(encoding="utf-8")) if p.is_file() else {}


def luma_std(img: Image.Image) -> float:
    a = np.asarray(img, dtype=np.float32)
    return round(float(np.std(0.2126 * a[:, :, 0] + 0.7152 * a[:, :, 1] + 0.0722 * a[:, :, 2])), 2)


def main() -> None:
    ffmpeg = find_remotion_binary("ffmpeg")
    f_title = load_font(19)
    f_sub = load_font(15)
    f_small = load_font(13)

    pairs = [
        ("tenochtitlan_before_4s.png", "val-v10-tenochtitlan-lago", 4.2, "Tenochtitlán · Historia (t=4.2s)"),
        ("tenochtitlan_before_16s.png", "val-v10-tenochtitlan-lago", 16.7, "Tenochtitlán · Agua y PBR (t=16.7s)"),
        ("aviones_before_4s.png", "val-v9-ciega-aviones-ruta", 4.0, "Aviones · Orbital/Fresnel (t=4.0s)"),
        ("aviones_before_12s.png", "val-v9-ciega-aviones-ruta", 12.0, "Aviones · Ruta Emisiva (t=12.0s)"),
    ]
    fw, fh = 290, 515
    comp = Image.new("RGB", (fw * 2 + 64, len(pairs) * (fh + 58) + 64), (10, 15, 28))
    cd = ImageDraw.Draw(comp)
    cd.text((20, 18), "IAvideoPlataform v11.0 — 6 Capas ANTES vs DESPUÉS", fill=(250, 204, 21), font=f_title)
    deltas = []
    for i, (bname, slug, t_sec, label) in enumerate(pairs):
        y = 64 + i * (fh + 58)
        cd.text((20, y), label, fill=(226, 232, 240), font=f_sub)
        bp = SNAPS / bname
        ib = Image.open(bp).convert("RGB").resize((fw, fh), Image.Resampling.LANCZOS) if bp.is_file() else Image.new("RGB", (fw, fh), (15, 23, 42))
        ia = extract_frame(ffmpeg, PROJECTS / slug / "final.mp4", t_sec, (fw, fh))
        mae = round(float(np.mean(np.abs(np.asarray(ia, dtype=np.float32) - np.asarray(ib, dtype=np.float32)))), 2)
        deltas.append({"label": label, "maeDelta": mae, "beforeContrastStd": luma_std(ib), "afterContrastStd": luma_std(ia)})
        comp.paste(ib, (20, y + 26))
        comp.paste(ia, (44 + fw, y + 26))
        cd.rectangle([20, y + 26, 20 + fw, y + 26 + fh], outline=(148, 163, 184), width=2)
        cd.rectangle([44 + fw, y + 26, 44 + fw * 2, y + 26 + fh], outline=(45, 212, 191), width=3)
        cd.text((28, y + 32), f"ANTES (v10.1 · t={t_sec:.1f}s)", fill=(226, 232, 240), font=f_small)
        cd.text((52 + fw, y + 32), f"DESPUÉS v11.0 (MAE {mae:.1f})", fill=(153, 246, 228), font=f_small)
    comp.save(PROJECTS / "v11_cinematic_before_after.png")

    summary: dict[str, dict] = {"_pairDeltas": deltas}
    for slug in SLUGS:
        pdir = PROJECTS / slug
        mp4 = pdir / "final.mp4"
        ts = read_json(pdir / "timestamps.json")
        dur_sec = max(1.0, float(ts.get("durationMs") or 22000) / 1000.0)
        sheet = Image.new("RGB", (4 * 270 + 25, 2 * 480 + 54), (9, 14, 26))
        sd = ImageDraw.Draw(sheet)
        sd.text((12, 10), f"{slug} v11.0 ({dur_sec:.1f}s)", fill=(248, 250, 252), font=f_sub)
        for i in range(8):
            r, c = divmod(i, 4)
            t = (i + 0.35) / 8.0 * dur_sec
            img = extract_frame(ffmpeg, mp4, t, (270, 480))
            sheet.paste(img, (5 + c * 275, 36 + r * 485))
            sd.text((11 + c * 275, 42 + r * 485), f"{t:.1f}s", fill=(250, 204, 21), font=f_small)
        sheet.save(pdir / "contact_sheet.png")

        words = ts.get("words") or []
        sd_ms = ed_ms = 0
        if (pdir / "audio.mp3").is_file() and words:
            vf, vl = measure_wav_vad(ffmpeg, pdir / "audio.mp3")
            sd_ms = int(words[0].get("startMs") or 0) - vf
            ed_ms = int(words[-1].get("endMs") or 0) - vl

        qm = read_json(pdir / "qc_master_report.json")
        qn = read_json(pdir / "narrative_visual_qc.json")
        qr = read_json(pdir / "retention_qc_report.json")
        sc = read_json(pdir / "scenes.json")
        first_profile = (sc[0].get("cinematic_profile") or {}) if isinstance(sc, list) and sc else {}
        summary[slug] = {
            "durationSec": round(dur_sec, 2),
            "mp4SizeMb": round(mp4.stat().st_size / (1024 * 1024), 2),
            "preset": first_profile.get("preset"),
            "layers": first_profile.get("layers"),
            "start_drift_ms": sd_ms,
            "end_drift_ms": ed_ms,
            "syncUnder60ms": abs(sd_ms) < 60 and abs(ed_ms) < 60,
            "videoScore": qm.get("videoScore"),
            "audioScore": qm.get("audioScore"),
            "animationScore": qm.get("animationScore"),
            "nvScore": qn.get("score"),
            "nvPassed": qn.get("passed"),
            "nvDefects": qn.get("blockingDefects") or [],
            "retentionPassed": qr.get("passed"),
            "retentionChecks": qr.get("checksPassed"),
            "externalCostUsd": 0.0,
        }

    (PROJECTS / "v11_cinematic_audit.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
