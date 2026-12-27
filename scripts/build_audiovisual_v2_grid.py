#!/usr/bin/env python3
"""Construye la hoja comparativa 3x4 PNG y el JSON resumen de Audiovisual Experience 2.0."""

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import audio_engine as ae  # noqa: E402


def main() -> int:
    ff = ae.find_ffmpeg_binary()
    if not ff:
        print("Error: falta ffmpeg", file=sys.stderr)
        return 1

    root = Path("public/proyectos")
    specs = [
        ("av2-doc-ciencia-sonido", "DOC CIENCIA · blueprint · es-ES-AlvaroNeural · musica: ciencia"),
        ("av2-misterio-estacion-eco", "MISTERIO/TERROR · ink-silhouette · es-MX-DaliaNeural · musica: terror"),
        ("av2-aventura-ciudad-cristal", "AVENTURA · low-poly-90s · es-CO-GonzaloNeural · musica: aventura"),
    ]

    tw, th, pad_h = 270, 480, 34
    canvas = Image.new("RGB", (tw * 4, (th + pad_h) * 3), (8, 12, 22))
    draw = ImageDraw.Draw(canvas)
    summaries = []

    for r, (slug, label) in enumerate(specs):
        d = root / slug
        mp4 = d / "final.mp4"
        ts = json.loads((d / "timestamps.json").read_text(encoding="utf-8"))
        ar = json.loads((d / "audio_report.json").read_text(encoding="utf-8"))
        qr = json.loads((d / "qc_report.json").read_text(encoding="utf-8"))
        tl = json.loads((d / "audio_timeline.json").read_text(encoding="utf-8"))
        dur_sec = ts["durationMs"] / 1000.0

        draw.rectangle([0, r * (th + pad_h), tw * 4, r * (th + pad_h) + pad_h], fill=(15, 23, 42))
        header = (
            f"{label} | Audio {ar['overallAudioScore']}/100 | "
            f"{ar['integratedLufs']} LUFS | {dur_sec:.1f}s"
        )
        draw.text((12, r * (th + pad_h) + 10), header, fill=(248, 250, 252))

        for c, frac in enumerate([0.08, 0.34, 0.62, 0.90]):
            seek = max(0.1, dur_sec * frac)
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
                tmp_png = tf.name
            try:
                subprocess.run(
                    [ff, "-y", "-v", "error", "-ss", f"{seek:.2f}", "-i", str(mp4), "-frames:v", "1", "-vf", f"scale={tw}:{th}", tmp_png],
                    check=True,
                )
                im = Image.open(tmp_png).convert("RGB")
                canvas.paste(im, (c * tw, r * (th + pad_h) + pad_h))
            finally:
                if os.path.exists(tmp_png):
                    os.unlink(tmp_png)

        fp = qr["ffprobe"]
        summaries.append(
            {
                "slug": slug,
                "durationSec": round(dur_sec, 2),
                "sizeMb": round(mp4.stat().st_size / (1024 * 1024), 2),
                "opening": tl.get("opening", {}).get("type"),
                "ending": tl.get("ending", {}).get("type"),
                "musicResolution": ar["musicResolution"],
                "voice": tl.get("voicePerformance", {}).get("voiceId"),
                "voiceGender": tl.get("voicePerformance", {}).get("gender"),
                "emotionsApplied": ts.get("voicePerformance", {}).get("emotionsApplied", []),
                "emphasisCount": ts.get("voicePerformance", {}).get("emphasisCount", 0),
                "musicGenre": ar["musicMood"],
                "ambientBed": ar["ambientBed"],
                "musicEvolutionDeltaDb": ar["musicEvolutionDeltaDb"],
                "integratedLufs": ar["integratedLufs"],
                "loudnessRangeLu": ar["loudnessRangeLu"],
                "truePeakDbtp": ar["truePeakDbtp"],
                "loudnessMethod": ar["loudnessMethod"],
                "voiceToMusicSnrDb": ar["voiceToMusicSnrDb"],
                "duckingDepthDb": ar["duckingDepthDb"],
                "narrationClarityRatio": ar["narrationClarityRatio"],
                "sfxCount": ar["sfxCount"],
                "sfxUniqueCount": ar["sfxUniqueCount"],
                "sfxCategoriesUsed": ar["sfxCategoriesUsed"],
                "consecutiveSfxRepeats": ar["consecutiveSfxRepeats"],
                "audioScore": ar["overallAudioScore"],
                "audioDefects": ar["defects"],
                "videoResolution": f"{fp['width']}x{fp['height']}@{fp['fps']}fps",
                "frozenPairsCount": qr["visual"]["frozenPairsCount"],
            }
        )

    out_img = root / "audiovisual_v2_3videos_comparison.png"
    canvas.save(out_img)
    out_json = root / "audiovisual_v2_comparison.json"
    out_json.write_text(
        json.dumps(
            {
                "engineVersion": "audiovisual-2.0",
                "costUsd": 0,
                "uniqueOpenings": len(set(s["opening"] for s in summaries)),
                "uniqueVoices": len(set(s["voice"] for s in summaries)),
                "uniqueMusicGenres": len(set(s["musicGenre"] for s in summaries)),
                "uniqueAmbients": len(set(s["ambientBed"] for s in summaries)),
                "uniqueEndings": len(set(s["ending"] for s in summaries)),
                "comparisonImage": str(out_img).replace("\\", "/"),
                "videos": summaries,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print("OK", out_img, out_json)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
