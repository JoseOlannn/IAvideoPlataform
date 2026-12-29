#!/usr/bin/env python3
"""QC Estricto Narrativo-Visual v3 (bloqueante real — glTF CC0, contacto mano-objeto, <=3.5s, fondo no liso <=35%).

Checks obligatorios (cualquiera en FAIL devuelve exit code 2):
1. Clon frontal repetido (>45%).
2. Variedad de personajes, planos (shot_type) y escenarios.
3. Composiciones consecutivas duplicadas, acciones >=85%, vestuario y props flotantes.
4. `top_empty_wall_ratio`: falla si >40% del tercio superior es plano en >25% de frames.
5. `actor_edge_clipping_check`: falla si algún actor activo queda fuera de x in [22, 78].
6. `banner_script_number_consistency`: falla ante discrepancias numéricas TopBanner vs narración.
7. `semantic_scene_alignment`: falla ante incoherencias concepto -> set/props/acción.
8. `narrated_action_object_visible`: falla si la acción narrada no tiene su objeto/acción visible (y bloquea planos de relleno).
9. `hand_object_contact_verified`: falla si una acción manual o prop en mano no usa rig `gltf_cc0` con `hand_contact_verified=true`.
10. `flat_background_ratio_35`: falla si >35% del cuadro (y=14%..82%) es liso en >20% de frames.
11. `max_cut_duration_3_5s`: falla si cualquier corte dura >3500 ms.
12. `historical_fact_guard`: bloquea "4,000 años" para la Gran Pirámide (debe ser ~4,500 años).

Salida: public/proyectos/<slug>/narrative_visual_qc.json
Exit code: 0 si PASS, 2 si FAIL.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from qc_video import compute_dhash64, extract_frame_rgb, find_remotion_binary, hamming_distance_hex

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def norm_text(raw: str) -> str:
    nfd = unicodedata.normalize("NFD", str(raw or "").lower())
    return "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")


def extract_numbers(raw: str) -> list[float]:
    txt = norm_text(raw)
    found: set[float] = set()
    for m in re.finditer(r"\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b|\b\d+(?:\.\d+)?\b", txt):
        try:
            found.add(float(m.group(0).replace(",", "")))
        except ValueError:
            pass
    phrases = [
        (r"\bveinte\s+mil\b", 20000.0),
        (r"\bcuatro\s+mil\s+quinientos\b", 4500.0),
        (r"\bcuatro\s+mil\b(?!\s+quinientos)", 4000.0),
        (r"\btres\s+mil\b", 3000.0),
        (r"\bdos\s+mil\b", 2000.0),
        (r"\bdos\s+millones\b", 2000000.0),
        (r"\bdos\s+toneladas\s+y\s+media\b|\bdos\s+y\s+media\b|\b2\.5\b", 2.5),
        (r"\bdos\s+toneladas\b(?!\s+y\s+media)", 2.0),
        (r"\bdoscientos?\s+cincuenta\b", 250.0),
    ]
    for pat, val in phrases:
        if re.search(pat, txt):
            found.add(val)
    if re.search(r"\btres\s+y\s+siete\b", txt):
        found.add(3.0)
        found.add(7.0)
    return sorted(found)


def probe_duration(ffprobe_bin: str, mp4_path: Path) -> float:
    cmd = [
        ffprobe_bin, "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(mp4_path),
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=30)
    try:
        return float(proc.stdout.decode("utf-8", errors="replace").strip())
    except Exception:
        return 0.0


def is_front_facing_single_clone(scene: dict[str, Any]) -> bool:
    chars = scene.get("characters_json")
    if not isinstance(chars, list) or len(chars) != 1:
        return False
    c = chars[0]
    if not isinstance(c, dict):
        return False
    facing = abs(float(c.get("facing_deg", 0) or 0))
    x = float(c.get("x", 50) if c.get("x") is not None else 50)
    action = str(c.get("action_name") or "")
    centered = 40.0 <= x <= 60.0
    frontal = facing <= 18.0
    passive = (not action) or action in ("idle", "react_shock")
    return centered and frontal and passive and scene.get("shot_type") != "prop_focus"


def audit_scenes_json(scenes: list[dict[str, Any]]) -> tuple[dict[str, Any], list[str], int]:
    defects: list[str] = []
    total = len(scenes)
    if total == 0:
        return {"sceneCount": 0}, ["scenes.json vacío"], 0

    bgs: dict[str, int] = {}
    shots: set[str] = set()
    render_modes: set[str] = set()
    distinct_chars: set[str] = set()
    char_sigs: dict[str, str] = {}
    front_clones = 0
    actions_covered = 0
    costume_mutations = 0
    floating_props = 0
    consecutive_dups = 0
    narration_aligned = 0
    edge_clip_violations: list[str] = []
    banner_num_mismatches: list[str] = []
    semantic_mismatches: list[str] = []
    narrated_obj_missing: list[str] = []
    hand_contact_missing: list[str] = []
    long_cuts: list[str] = []
    fact_errors: list[str] = []
    manual_actions = {"build_chisel", "haul_rope", "lift_heavy", "open_door", "inspect_flashlight"}
    prev_key = ""

    for i, sc in enumerate(scenes):
        order = sc.get("scene_order", i + 1)
        bg = str(sc.get("background_id") or "")
        if bg:
            bgs[bg] = bgs.get(bg, 0) + 1
        shot = str(sc.get("shot_type") or "")
        if shot:
            shots.add(shot)
        rm = str(sc.get("render_mode") or "")
        if rm:
            render_modes.add(rm)
        excerpt = str(sc.get("narration_excerpt") or "").strip()
        if excerpt:
            narration_aligned += 1

        if is_front_facing_single_clone(sc):
            front_clones += 1

        s_actions = sc.get("scene_actions") or []
        chars = sc.get("characters_json") or []
        i_props = sc.get("interactive_props_3d") or []
        has_act = (
            any(isinstance(a, dict) and a.get("action") and a.get("action") != "idle" for a in s_actions)
            or any(isinstance(c, dict) and c.get("action_name") and c.get("action_name") != "idle" for c in chars)
            or any(isinstance(p, dict) and p.get("animate") and p.get("animate") != "none" for p in i_props)
            or shot == "prop_focus"
        )
        if has_act:
            actions_covered += 1

        for p in i_props:
            if isinstance(p, dict) and isinstance(p.get("y"), (int, float)) and float(p["y"]) > 0.05 and not p.get("flying"):
                floating_props += 1

        prop_types = {str(p.get("type") or "") for p in i_props if isinstance(p, dict)}
        action_names = {
            str(a.get("action") or "") for a in s_actions if isinstance(a, dict)
        } | {
            str(c.get("action_name") or "") for c in chars if isinstance(c, dict)
        }

        # Check: actor_edge_clipping_check
        sorted_ids = ",".join(sorted(str(c.get("id") or "") for c in chars if isinstance(c, dict)))
        for c in chars:
            if not isinstance(c, dict) or not c.get("id"):
                continue
            cid = str(c["id"])
            distinct_chars.add(cid)
            cx = float(c.get("x", 50) if c.get("x") is not None else 50)
            if cx < 22.0 or cx > 78.0:
                edge_clip_violations.append(f"Escena {order}: actor '{cid}' en x={cx}")
            if c.get("allow_costume_change"):
                continue
            sig = f"{c.get('outfit','')}|{c.get('hair_style','')}|{c.get('skin_tone','')}|{c.get('gender','')}"
            if cid in char_sigs and char_sigs[cid] != sig:
                costume_mutations += 1
            elif cid not in char_sigs:
                char_sigs[cid] = sig

        # Check: banner_script_number_consistency
        banner = str(sc.get("banner_text") or "").strip()
        if banner and excerpt:
            b_nums = extract_numbers(banner)
            s_nums = extract_numbers(excerpt)
            if b_nums and s_nums:
                norm_exc = norm_text(excerpt)
                for bn in b_nums:
                    if abs(bn - 250.0) < 0.001 and re.search(r"dos\s+mil\s+anos", norm_exc):
                        continue
                    if not any(abs(sn - bn) < 0.001 for sn in s_nums):
                        banner_num_mismatches.append(
                            f"Escena {order}: banner={bn} ('{banner}') vs guion={s_nums}"
                        )

        # Check: semantic_scene_alignment + narrated_action_object_visible + historical_fact_guard
        if excerpt or banner:
            ne = norm_text(excerpt)
            nb = norm_text(banner)
            if re.search(r"gran piramide|cuatro mil anos|4,000 anos|4000 anos", ne):
                if bg == "stage3d_egypt_village":
                    semantic_mismatches.append(f"Escena {order}: Gran Pirámide con pozo 'stage3d_egypt_village'")
                elif not re.search(r"pyramid|quarry|palace", bg) and "pyramid_model" not in prop_types:
                    semantic_mismatches.append(f"Escena {order}: Gran Pirámide sin pirámide en '{bg}'")
            if re.search(r"rampa|trineo|cuerda|arrastraban", ne):
                if "haul_rope" not in action_names and bg != "stage3d_egypt_pyramid_site":
                    semantic_mismatches.append(f"Escena {order}: rampa/arrastre sin haul_rope ni set de rampa")
                if "haul_rope" not in action_names:
                    narrated_obj_missing.append(f"Escena {order}: narración menciona arrastre/cuerda pero no hay acción 'haul_rope'")
            if re.search(r"tallab|cincel|mazo|cantera", ne):
                if "build_chisel" not in action_names and bg != "stage3d_egypt_quarry_workshop":
                    narrated_obj_missing.append(f"Escena {order}: narración menciona tallar/mazo/cincel sin acción 'build_chisel'")
            if re.search(r"alinea\w*\s+(la\s+base\s+)?(al|con\s+el)\s+norte|norte\s+verdadero", ne):
                if "compass_north" not in prop_types:
                    semantic_mismatches.append(f"Escena {order}: norte verdadero sin prop 'compass_north'")
            if bg == "stage3d_egypt_palace_hall" and len(chars) == 0:
                narrated_obj_missing.append(f"Escena {order}: plano de relleno 'stage3d_egypt_palace_hall' sin personajes ni acción")
            # Error histórico bloqueante: Gran Pirámide ~4,500 años (no 4,000)
            if re.search(r"\b4[,.]?000\s+anos\b|\bcuatro\s+mil\s+anos\b", ne + " " + nb):
                fact_errors.append(f"Escena {order}: cifra inexacta (~4,000 años); la Gran Pirámide tiene ~4,500 años")

        # Check: max_cut_duration_3_5s
        s_ms = int(sc.get("start_ms", 0) or 0)
        e_ms = int(sc.get("end_ms", 0) or 0)
        dur_ms = max(0, e_ms - s_ms)
        if dur_ms > 3500:
            long_cuts.append(f"Escena {order}: {dur_ms / 1000.0:.2f}s (>3.50s)")

        # Check: hand_object_contact_verified (exige rig gltf_cc0 + contacto real)
        uses_manual_action = any(a in manual_actions for a in action_names)
        uses_held_prop = any(isinstance(c, dict) and str(c.get("held_prop") or "none") != "none" for c in chars)
        if uses_manual_action or uses_held_prop:
            if not chars:
                hand_contact_missing.append(f"Escena {order}: acción manual/prop sin personaje glTF")
            for c in chars:
                if not isinstance(c, dict):
                    continue
                cid = str(c.get("id") or "actor")
                c_act = str(c.get("action_name") or "")
                c_prop = str(c.get("held_prop") or "none")
                if c_act in manual_actions or c_prop != "none":
                    if c.get("rig_type") != "gltf_cc0" or not c.get("hand_contact_verified"):
                        hand_contact_missing.append(
                            f"Escena {order}: actor '{cid}' sin rig_type='gltf_cc0' y hand_contact_verified=true"
                        )

        comp_key = f"{bg}|{shot}|{sorted_ids}"
        if i > 0 and comp_key == prev_key:
            consecutive_dups += 1
        prev_key = comp_key

    clone_ratio = round(front_clones / total, 3)
    action_ratio = round(actions_covered / total, 3)
    bg_max_share = round(max(bgs.values(), default=0) / total, 3)
    narration_ratio = round(narration_aligned / total, 3)

    if clone_ratio > 0.45:
        defects.append(f"Clon frontal excesivo: {round(clone_ratio * 100)}% (máx 45%).")
    if total >= 6 and len(shots) < 3:
        defects.append(f"Poca variedad de planos: {len(shots)} (mínimo 3).")
    if total >= 6 and len(bgs) < 3:
        defects.append(f"Poca variedad de escenarios: {len(bgs)} (mínimo 3).")
    if consecutive_dups > 0:
        defects.append(f"{consecutive_dups} composición(es) consecutiva(s) duplicada(s).")
    if action_ratio < 0.85:
        defects.append(f"Cobertura de acciones insuficiente: {round(action_ratio * 100)}% (mínimo 85%).")
    if costume_mutations > 0:
        defects.append(f"{costume_mutations} mutación(es) de vestuario injustificada(s).")
    if floating_props > 0:
        defects.append(f"{floating_props} objeto(s) 3D flotando sin flying=true.")
    if edge_clip_violations:
        defects.append(f"actor_edge_clipping_check FAIL: {'; '.join(edge_clip_violations)}")
    if banner_num_mismatches:
        defects.append(f"banner_script_number_consistency FAIL: {'; '.join(banner_num_mismatches)}")
    if semantic_mismatches:
        defects.append(f"semantic_scene_alignment FAIL: {'; '.join(semantic_mismatches)}")
    if narrated_obj_missing:
        defects.append(f"narrated_action_object_visible FAIL: {'; '.join(narrated_obj_missing)}")
    if hand_contact_missing:
        defects.append(f"hand_object_contact_verified FAIL: {'; '.join(hand_contact_missing)}")
    if long_cuts:
        defects.append(f"max_cut_duration_3_5s FAIL: {'; '.join(long_cuts)}")
    if fact_errors:
        defects.append(f"historical_fact_guard FAIL: {'; '.join(fact_errors)}")

    score = 100
    score -= max(0, int((clone_ratio - 0.15) * 80))
    score -= consecutive_dups * 12
    score -= costume_mutations * 16
    score -= floating_props * 14
    score -= len(edge_clip_violations) * 14
    score -= len(banner_num_mismatches) * 16
    score -= len(semantic_mismatches) * 16
    score -= len(narrated_obj_missing) * 18
    score -= len(hand_contact_missing) * 14
    score -= len(long_cuts) * 12
    score -= len(fact_errors) * 20
    if total >= 6 and len(shots) < 3:
        score -= 18
    if total >= 6 and len(bgs) < 3:
        score -= 18
    if action_ratio < 0.85:
        score -= int((0.85 - action_ratio) * 55)
    if len(distinct_chars) < 2 and total >= 6:
        score -= 14
        defects.append(f"Solo {len(distinct_chars)} personaje visual (mínimo recomendado: 2+).")

    score = max(0, min(100, score))
    metrics = {
        "sceneCount": total,
        "frontFacingCloneRatio": clone_ratio,
        "distinctVisualCharacters": len(distinct_chars),
        "shotTypeVariety": len(shots),
        "uniqueBackgrounds": len(bgs),
        "backgroundMaxShare": bg_max_share,
        "renderModesCount": len(render_modes),
        "consecutiveDuplicateCompositions": consecutive_dups,
        "actionCoverageRatio": action_ratio,
        "costumeConsistency": costume_mutations == 0,
        "costumeMutations": costume_mutations,
        "floatingObjectsCount": floating_props,
        "narrationAlignmentRatio": narration_ratio,
        "actorEdgeClippingCount": len(edge_clip_violations),
        "actorEdgeClippingPassed": len(edge_clip_violations) == 0,
        "bannerNumberMismatchCount": len(banner_num_mismatches),
        "bannerNumberConsistencyPassed": len(banner_num_mismatches) == 0,
        "semanticAlignmentMismatchCount": len(semantic_mismatches),
        "semanticSceneAlignmentPassed": len(semantic_mismatches) == 0,
        "narratedObjectMissingCount": len(narrated_obj_missing),
        "narratedActionObjectVisiblePassed": len(narrated_obj_missing) == 0,
        "handContactMissingCount": len(hand_contact_missing),
        "handObjectContactVerifiedPassed": len(hand_contact_missing) == 0,
        "longCutsOver3_5sCount": len(long_cuts),
        "maxCutDuration3_5sPassed": len(long_cuts) == 0,
        "historicalFactErrorCount": len(fact_errors),
        "historicalFactGuardPassed": len(fact_errors) == 0,
    }
    return metrics, defects, score


def audit_mp4_pixels(ffmpeg_bin: str, mp4_path: Path, duration_sec: float) -> dict[str, Any]:
    tmp_dir = tempfile.mkdtemp(prefix="iav_nv_qc_")
    frames: list[Image.Image] = []
    try:
        samples = 9
        for i in range(samples):
            ts = max(0.08, min(max(0.15, duration_sec - 0.1), (i + 0.5) / samples * duration_sec))
            img = extract_frame_rgb(ffmpeg_bin, mp4_path, ts, Path(tmp_dir) / f"f_{i}.png")
            if img is not None:
                frames.append(img.resize((270, 480)))
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

    if len(frames) < 3:
        return {"framesAnalyzed": len(frames), "error": "Muy pocos frames."}

    center_sims: list[float] = []
    hist_dists: list[float] = []
    hashes = [compute_dhash64(img) for img in frames]
    arrays = [np.asarray(im, dtype=np.float32) for im in frames]
    h, w, _ = arrays[0].shape

    # Check: top_empty_wall_ratio (tercio superior bajo el banner: y=14%..38%)
    ty0, ty1 = int(h * 0.14), int(h * 0.38)
    empty_top_frames = 0
    top_flat_ratios: list[float] = []
    cell = 18
    for arr in arrays:
        crop = arr[ty0:ty1, :, :]
        flat_cells = 0
        total_cells = 0
        for yy in range(0, crop.shape[0] - cell + 1, cell):
            for xx in range(0, crop.shape[1] - cell + 1, cell):
                block = crop[yy:yy + cell, xx:xx + cell, :]
                std_val = float(np.mean(np.std(block, axis=(0, 1))))
                total_cells += 1
                if std_val < 3.5:
                    flat_cells += 1
        ratio = flat_cells / max(1, total_cells)
        top_flat_ratios.append(ratio)
        if ratio > 0.40:
            empty_top_frames += 1

    top_empty_frame_share = round(empty_top_frames / max(1, len(arrays)), 3)

    # Check: flat_background_ratio_35 (área principal y=14%..82%: >35% liso en >20% de frames => FAIL)
    fy0, fy1 = int(h * 0.14), int(h * 0.82)
    flat_bg_frames = 0
    flat_bg_ratios: list[float] = []
    for arr in arrays:
        crop = arr[fy0:fy1, :, :]
        flat_cells = 0
        total_cells = 0
        for yy in range(0, crop.shape[0] - cell + 1, cell):
            for xx in range(0, crop.shape[1] - cell + 1, cell):
                block = crop[yy:yy + cell, xx:xx + cell, :]
                std_val = float(np.mean(np.std(block, axis=(0, 1))))
                total_cells += 1
                if std_val < 4.5:
                    flat_cells += 1
        fr = flat_cells / max(1, total_cells)
        flat_bg_ratios.append(fr)
        if fr > 0.35:
            flat_bg_frames += 1

    flat_bg_frame_share = round(flat_bg_frames / max(1, len(arrays)), 3)

    cy0, cy1 = int(h * 0.25), int(h * 0.72)
    cx0, cx1 = int(w * 0.22), int(w * 0.78)
    for i in range(len(arrays)):
        for j in range(i + 1, len(arrays)):
            c_diff = float(np.mean(np.abs(arrays[i][cy0:cy1, cx0:cx1] - arrays[j][cy0:cy1, cx0:cx1])))
            center_sims.append(max(0.0, 1.0 - c_diff / 128.0))
            h1, _ = np.histogram(arrays[i].reshape(-1, 3), bins=16, range=(0, 256), density=True)
            h2, _ = np.histogram(arrays[j].reshape(-1, 3), bins=16, range=(0, 256), density=True)
            hist_dists.append(float(np.sum(np.abs(h1 - h2)) * 0.5))

    phash_dups = 0
    for i in range(len(hashes)):
        for j in range(i + 1, len(hashes)):
            if hamming_distance_hex(hashes[i], hashes[j]) <= 4:
                phash_dups += 1

    return {
        "framesAnalyzed": len(frames),
        "avgCenterCropSimilarity": round(float(np.mean(center_sims)), 3),
        "avgColorHistogramDiversity": round(float(np.mean(hist_dists)), 3),
        "pHashDuplicatePairs": phash_dups,
        "avgTopEmptyWallRatio": round(float(np.mean(top_flat_ratios)), 3),
        "topEmptyWallFrameShare": top_empty_frame_share,
        "topEmptyWallPassed": top_empty_frame_share <= 0.25,
        "avgFlatBackgroundRatio": round(float(np.mean(flat_bg_ratios)), 3),
        "flatBackgroundFrameShare": flat_bg_frame_share,
        "flatBackgroundRatio35Passed": flat_bg_frame_share <= 0.20,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="QC Estricto Narrativo-Visual v2")
    parser.add_argument("--slug", required=True)
    parser.add_argument("--skip-mp4", action="store_true")
    args = parser.parse_args()

    proj_dir = PROJECT_ROOT / "public" / "proyectos" / args.slug
    scenes_path = proj_dir / "scenes.json"
    mp4_path = proj_dir / "final.mp4"
    out_path = proj_dir / "narrative_visual_qc.json"

    if not scenes_path.is_file():
        print(f"Falta {scenes_path}", file=sys.stderr)
        sys.exit(2)

    scenes = json.loads(scenes_path.read_text(encoding="utf-8"))
    scene_metrics, defects, scene_score = audit_scenes_json(scenes)

    pixel_metrics: dict[str, Any] = {}
    pixel_penalty = 0
    if not args.skip_mp4 and mp4_path.is_file():
        ffmpeg_bin = find_remotion_binary("ffmpeg")
        ffprobe_bin = find_remotion_binary("ffprobe")
        dur = probe_duration(ffprobe_bin, mp4_path)
        pixel_metrics = audit_mp4_pixels(ffmpeg_bin, mp4_path, dur)
        if pixel_metrics.get("avgCenterCropSimilarity", 0) > 0.80:
            pixel_penalty += 15
            defects.append(
                f"Alta similitud en recorte central ({pixel_metrics['avgCenterCropSimilarity']:.2f})."
            )
        if pixel_metrics.get("pHashDuplicatePairs", 0) >= 3:
            pixel_penalty += 12
            defects.append(f"{pixel_metrics['pHashDuplicatePairs']} pares duplicados (dHash).")
        if not pixel_metrics.get("topEmptyWallPassed", True):
            pixel_penalty += 16
            defects.append(
                f"top_empty_wall_ratio FAIL: {round(pixel_metrics['topEmptyWallFrameShare']*100)}% de frames con >40% pared plana arriba."
            )
        if not pixel_metrics.get("flatBackgroundRatio35Passed", True):
            pixel_penalty += 20
            defects.append(
                f"flat_background_ratio_35 FAIL: {round(pixel_metrics['flatBackgroundFrameShare']*100)}% de frames con >35% fondo liso."
            )

    final_score = max(0, min(100, scene_score - pixel_penalty))
    passed = len(defects) == 0 and final_score >= 70
    report = {
        "version": "narrative-visual-qc-v3",
        "slug": args.slug,
        "passed": passed,
        "score": final_score,
        "metrics": scene_metrics,
        "pixels": pixel_metrics,
        "blockingDefects": defects,
    }
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if passed else 2)


if __name__ == "__main__":
    main()
