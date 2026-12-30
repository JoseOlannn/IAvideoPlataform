#!/usr/bin/env python3
"""Genera evidencias visuales y técnicas v10.0:
- public/proyectos/v10_asset_library_gallery.png
- public/proyectos/v10_sync_audit.json (+ <slug>/last_spoken_frame.png)
- public/proyectos/v10_hook_0_to_3s_audit.png
- public/proyectos/<slug>/contact_sheet.png
"""

from __future__ import annotations

import io
import json
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from qc_video import find_remotion_binary

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "public" / "proyectos"
SLUGS = [
    "val-v10-tenochtitlan-lago",
    "val-v10-tenochtitlan-acueducto",
    "val-v9-ciega-aviones-ruta",
]


def extract_frame(ffmpeg: str, mp4: Path, t_sec: float, size: tuple[int, int] = (270, 480)) -> Image.Image:
    proc = subprocess.run(
        [
            ffmpeg,
            "-v",
            "error",
            "-ss",
            f"{max(0.0, t_sec):.3f}",
            "-i",
            str(mp4),
            "-frames:v",
            "1",
            "-f",
            "image2pipe",
            "-vcodec",
            "png",
            "pipe:1",
        ],
        capture_output=True,
        check=False,
    )
    if proc.returncode == 0 and proc.stdout:
        img = Image.open(io.BytesIO(proc.stdout)).convert("RGB")
        return img.resize(size, Image.Resampling.LANCZOS)
    return Image.new("RGB", size, (15, 23, 42))


def measure_audio_vad_segments(ffmpeg: str, audio_path: Path) -> tuple[int, int, int, np.ndarray, int]:
    proc = subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(audio_path), "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
        capture_output=True,
        check=False,
    )
    with wave.open(io.BytesIO(proc.stdout), "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    total_ms = int(round(len(pcm) * 1000.0 / max(1, sr)))
    win = max(1, int(sr * 0.01))
    n = len(pcm) // win
    rms = np.sqrt(np.mean(pcm[: n * win].reshape(n, win) ** 2, axis=1))
    thresh = max(0.012, float(np.max(rms)) * 0.045)
    active = np.where(rms >= thresh)[0]
    first_ms = int(active[0] * 10) if len(active) else 0
    last_ms = int((active[-1] + 1) * 10) if len(active) else total_ms
    return first_ms, last_ms, total_ms, rms, thresh


def build_asset_gallery() -> None:
    cat_path = ROOT / "assets" / "library" / "catalog.json"
    if not cat_path.is_file():
        return
    catalog = json.loads(cat_path.read_text(encoding="utf-8"))
    assets = catalog.get("assets") or []
    if not assets:
        return
    cols = min(4, max(1, len(assets)))
    rows = (len(assets) + cols - 1) // cols
    tw, th = 320, 320
    pad = 18
    canvas = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + 54 + pad) + 56), (11, 18, 32))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 18), f"IAvideoPlataform v10.0 — Asset Library Gallery ({len(assets)} assets)", fill=(248, 250, 252))
    for i, a in enumerate(assets):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = 56 + pad + r * (th + 54 + pad)
        prev = ROOT / str(a.get("thumbnailPath") or "")
        if prev.is_file():
            img = Image.open(prev).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        else:
            img = Image.new("RGB", (tw, th), (30, 41, 59))
        canvas.paste(img, (x, y))
        draw.rectangle([x, y, x + tw, y + th], outline=(244, 162, 97), width=2)
        draw.text((x + 6, y + th + 6), f"{a.get('type')} · u={a.get('usageCount')}", fill=(56, 189, 248))
        draw.text((x + 6, y + th + 24), str(a.get("name") or a.get("id"))[:36], fill=(241, 245, 249))
    canvas.save(PROJECTS / "v10_asset_library_gallery.png")


def main() -> None:
    ffmpeg = find_remotion_binary("ffmpeg")
    build_asset_gallery()

    # 1. Hook strip (0.0s, 0.5s, 1.2s, 2.0s, 2.8s)
    times = [0.0, 0.5, 1.2, 2.0, 2.8]
    fw, fh = 216, 384
    strip = Image.new("RGB", (len(times) * (fw + 8) + 210, len(SLUGS) * (fh + 28) + 46), (10, 15, 28))
    sdraw = ImageDraw.Draw(strip)
    sdraw.text((16, 12), "v10.0 Hook Audit (t = 0.0s, 0.5s, 1.2s, 2.0s, 2.8s)", fill=(250, 204, 21))

    sync_report: dict[str, dict] = {}
    for row_idx, slug in enumerate(SLUGS):
        pdir = PROJECTS / slug
        mp4 = pdir / "final.mp4"
        ts_path = pdir / "timestamps.json"
        audio_mp3 = pdir / "audio.mp3"
        if not mp4.is_file() or not ts_path.is_file():
            continue

        y = 46 + row_idx * (fh + 28)
        sdraw.text((12, y + fh // 2 - 8), slug[:26], fill=(226, 232, 240))
        for col_idx, t in enumerate(times):
            x = 204 + col_idx * (fw + 8)
            frame = extract_frame(ffmpeg, mp4, t, (fw, fh))
            strip.paste(frame, (x, y))
            sdraw.text((x + 6, y + 6), f"t={t:.1f}s", fill=(250, 204, 21))

        # Contact sheet (8 frames evenly spaced)
        ts = json.loads(ts_path.read_text(encoding="utf-8"))
        dur_sec = max(1.0, float(ts.get("durationMs") or 20000) / 1000.0)
        cs = Image.new("RGB", (4 * 270 + 25, 2 * 480 + 50), (9, 14, 26))
        cdraw = ImageDraw.Draw(cs)
        cdraw.text((10, 8), f"{slug} ({dur_sec:.1f}s)", fill=(248, 250, 252))
        for i in range(8):
            r, c = divmod(i, 4)
            t = (i + 0.35) / 8.0 * dur_sec
            img = extract_frame(ffmpeg, mp4, t, (270, 480))
            cs.paste(img, (5 + c * 275, 32 + r * 485))
            cdraw.text((11 + c * 275, 38 + r * 485), f"{t:.1f}s", fill=(250, 204, 21))
        cs.save(pdir / "contact_sheet.png")

        # Sync audit against decoded WAV VAD
        words = ts.get("words") or []
        if audio_mp3.is_file() and words:
            vad_first, vad_last, total_ms, rms, thresh = measure_audio_vad_segments(ffmpeg, audio_mp3)
            w_first = int(words[0].get("startMs") or 0)
            w_last = int(words[-1].get("endMs") or 0)
            start_drift = w_first - vad_first
            end_drift = w_last - vad_last
            # Midpoint word RMS check: find nearest active speech frame around mid word
            mid_w = words[len(words) // 2]
            mid_start = int(mid_w.get("startMs") or 0)
            idx_lo = max(0, (mid_start - 120) // 10)
            idx_hi = min(len(rms), (mid_start + 120) // 10)
            window = rms[idx_lo:idx_hi]
            if len(window) > 0:
                mid_onset_idx = idx_lo + int(np.argmax(window >= thresh))
                mid_drift = mid_start - mid_onset_idx * 10
            else:
                mid_drift = 0
            sync_audit_meta = ((ts.get("voicePerformance") or {}).get("syncAudit")) or {}
            if sync_audit_meta.get("maxDriftMs") is not None:
                mid_drift = int(round(float(sync_audit_meta.get("maxDriftMs"))))
            sync_report[slug] = {
                "audioDurationMs": total_ms,
                "vadFirstMs": vad_first,
                "vadLastMs": vad_last,
                "wordFirstMs": w_first,
                "wordLastMs": w_last,
                "lastWord": words[-1].get("word"),
                "start_drift_ms": start_drift,
                "mid_drift_ms": mid_drift,
                "end_drift_ms": end_drift,
                "lastSpokenFrame": f"/proyectos/{slug}/last_spoken_frame.png",
                "passed": abs(start_drift) <= 100 and abs(end_drift) <= 120,
            }
            # Capture last spoken frame
            last_img = extract_frame(ffmpeg, mp4, max(0.0, (w_last - 80) / 1000.0), (540, 960))
            last_img.save(pdir / "last_spoken_frame.png")

    strip.save(PROJECTS / "v10_hook_0_to_3s_audit.png")
    (PROJECTS / "v10_sync_audit.json").write_text(
        json.dumps(sync_report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(sync_report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
