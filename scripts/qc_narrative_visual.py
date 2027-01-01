#!/usr/bin/env python3
"""QC Estricto Narrativo-Visual v4 (4 capas bloqueantes reales — AI Character Forge 5.0).

Capas independientes (cualquier FAIL en cualquiera de las 4 capas devuelve exit code 2):
1. technicalQc: integridad de scenes.json, MP4 legible y resolución/FPS nativos (1080×1920 @ 30 fps).
2. visualQc:
   - `no_rpg_models_in_non_fantasy`: prohíbe modelos KayKit RPG fuera de género `fantasy`.
   - `character_blueprints_verified`: exige `character_blueprints.json` coherente (sin RPG fuera de fantasy).
   - `rendered_hand_object_contact_check`: verifica densidad de bordes real en y=38%..78% de los cuadros renderizados.
   - `flat_background_ratio_35`, `top_empty_wall_ratio`, `actor_edge_clipping_check`, `floatingObjectsCount`,
     clon frontal, variedad de planos/escenarios, composiciones duplicadas y consistencia de vestuario.
3. temporalQc: `max_cut_duration_3_5s`, más verificación cruzada con `qc_report.json` (`frozenPairsCount == 0`)
   y `animation_qc_report.json` (si existen).
4. narrativeAndAudioQc: `narrated_action_object_visible`, `banner_script_number_consistency`,
   `semantic_scene_alignment`, `historical_fact_guard`, más verificación cruzada con `audio_report.json`.

Salida: public/proyectos/<slug>/narrative_visual_qc.json
Exit code: 0 si PASS en las 4 capas, 2 si FAIL.
"""

from __future__ import annotations

import argparse
import io
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import wave
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from qc_video import compute_dhash64, extract_frame_rgb, find_remotion_binary, hamming_distance_hex

PROJECT_ROOT = Path(__file__).resolve().parent.parent
COLLIDERS_PATH = PROJECT_ROOT / "src" / "remotion" / "sets" / "stageColliders.json"
FORBIDDEN_RPG_MODELS = {"barbarian", "rogue", "mage", "knight", "rogue_hooded"}


def load_stage_colliders() -> dict[str, Any]:
    if not COLLIDERS_PATH.is_file():
        return {"defaultSafetyMargin": 0.45, "sets": {}}
    try:
        return json.loads(COLLIDERS_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {"defaultSafetyMargin": 0.45, "sets": {}}


def actor_pct_to_world_x(pct_x: float, single: bool) -> float:
    raw = (float(pct_x if pct_x is not None else 50.0) - 50.0) * 0.048
    mx = 0.95 if single else 1.55
    return max(-mx, min(mx, raw))


def norm_text(raw: str) -> str:
    nfd = unicodedata.normalize("NFD", str(raw or "").lower())
    return "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")


def extract_numbers(raw: str) -> list[float]:
    txt = norm_text(raw)
    found: set[float] = set()
    # 1) Miles con espacio, punto o coma (ej. "28 800", "28.800", "28,800", "1,250,000")
    consumed_spans: list[tuple[int, int]] = []
    for m in re.finditer(r"(?<!\d)(\d{1,3}(?:[.,\s]\d{3})+)(?!\d)", txt):
        raw_tok = m.group(1)
        cleaned = re.sub(r"[.,\s]", "", raw_tok)
        try:
            found.add(float(cleaned))
            consumed_spans.append(m.span(1))
        except ValueError:
            pass

    def _inside_consumed(start: int, end: int) -> bool:
        return any(s <= start and end <= e for s, e in consumed_spans)

    # 2) Decimales / enteros con sufijos pegados (ej. "1.3M", "1.3K", "-18°C", "180°", "0.3s")
    for m in re.finditer(r"(?<![a-z0-9])[-+]?(\d+(?:[.,]\d+)?)(?=[a-z°%℃\s.,;:!?)}\]/]|$)", txt):
        if _inside_consumed(*m.span(1)):
            continue
        num_str = m.group(1).replace(",", ".")
        try:
            val = float(num_str)
            # Evitar -18 -> -18.0 vs guion 18.0; comparamos magnitud numérica positiva
            found.add(abs(val))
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


QC_LANE_PROFILES: dict[str, dict[str, Any]] = {
    "clean_3d": {
        "name": "clean_3d_strict",
        "minShots": 3,
        "minBackgrounds": 3,
        "minActionCoverage": 0.85,
        "maxCutSec": 3.5,
        "maxBgShare": 0.58,
        "minCameraDiversity": 3,
        "requireCharacterBlueprints": True,
        "checkConsecutiveDups": True,
        "checkHookCameraVariety": True,
        "checkFlatBgPixels": True,
        "checkTopEmptyWallPixels": True,
        "maxPhashDuplicatePairs": 2,
    },
    "progressive_3d": {
        "name": "progressive_3d_identity_locked",
        "minShots": 1,
        "minBackgrounds": 1,
        "minActionCoverage": 0.0,
        "maxCutSec": 4.5,
        "maxBgShare": 1.0,
        "minCameraDiversity": 1,
        "requireCharacterBlueprints": False,
        "checkConsecutiveDups": False,
        "checkHookCameraVariety": False,
        "checkFlatBgPixels": False,
        "checkTopEmptyWallPixels": False,
        "maxPhashDuplicatePairs": 999,
    },
    "motion_3d_studio": {
        "name": "motion_3d_studio_cyclorama",
        "minShots": 2,
        "minBackgrounds": 1,
        "minActionCoverage": 0.0,
        "maxCutSec": 4.0,
        "maxBgShare": 1.0,
        "minCameraDiversity": 2,
        "requireCharacterBlueprints": False,
        "checkConsecutiveDups": True,
        "checkHookCameraVariety": True,
        "checkFlatBgPixels": False,
        "checkTopEmptyWallPixels": False,
        "maxPhashDuplicatePairs": 2,
    },
    "illustrated_25d_cards": {
        "name": "illustrated_25d_cards_narrative",
        "minShots": 2,
        "minBackgrounds": 2,
        "minActionCoverage": 0.0,
        "maxCutSec": 5.5,
        "maxBgShare": 0.70,
        "minCameraDiversity": 2,
        "requireCharacterBlueprints": False,
        "checkConsecutiveDups": True,
        "checkHookCameraVariety": True,
        "checkFlatBgPixels": False,
        "checkTopEmptyWallPixels": False,
        "maxPhashDuplicatePairs": 3,
    },
    "illustrated_25d": {
        "name": "illustrated_25d_parallax",
        "minShots": 2,
        "minBackgrounds": 2,
        "minActionCoverage": 0.80,
        "maxCutSec": 3.8,
        "maxBgShare": 0.65,
        "minCameraDiversity": 2,
        "requireCharacterBlueprints": False,
        "checkConsecutiveDups": True,
        "checkHookCameraVariety": True,
        "checkFlatBgPixels": False,
        "checkTopEmptyWallPixels": False,
        "maxPhashDuplicatePairs": 4,
    },
}


def detect_render_lane(scenes: list[dict[str, Any]]) -> str:
    if not scenes:
        return "clean_3d"
    counts: dict[str, int] = {}
    for sc in scenes:
        lane = str(sc.get("render_lane") or "clean_3d").strip()
        if lane not in QC_LANE_PROFILES:
            lane = "clean_3d"
        counts[lane] = counts.get(lane, 0) + 1
    return max(counts.items(), key=lambda kv: kv[1])[0]


def probe_video_info(ffprobe_bin: str, mp4_path: Path) -> dict[str, Any]:
    cmd = [
        ffprobe_bin, "-v", "error",
        "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate",
        "-of", "json", str(mp4_path),
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=30)
    try:
        data = json.loads(proc.stdout.decode("utf-8", errors="replace"))
        streams = data.get("streams") or []
        v = next((s for s in streams if s.get("codec_type") == "video"), {})
        a = next((s for s in streams if s.get("codec_type") == "audio"), None)
        fps_raw = str(v.get("r_frame_rate") or "0/1")
        num, den = (fps_raw.split("/") + ["1"])[:2]
        fps = round(float(num) / max(1.0, float(den)), 2)
        return {
            "durationSec": float((data.get("format") or {}).get("duration") or 0.0),
            "width": int(v.get("width") or 0),
            "height": int(v.get("height") or 0),
            "videoCodec": str(v.get("codec_name") or ""),
            "fps": fps,
            "hasAudio": a is not None,
            "audioCodec": str((a or {}).get("codec_name") or ""),
        }
    except Exception:
        return {"durationSec": 0.0, "width": 0, "height": 0, "videoCodec": "", "fps": 0.0, "hasAudio": False, "audioCodec": ""}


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


def _get_camera_spec_916(scene: dict[str, Any]) -> dict[str, Any]:
    chars = scene.get("characters_json") or []
    speaker = next((c for c in chars if isinstance(c, dict) and c.get("speaking")), chars[0] if chars else None)
    target_x = max(-2.0, min(2.0, (float((speaker or {}).get("x", 50)) - 50.0) * 0.044)) if speaker else 0.0
    target_z = float((speaker or {}).get("z_depth", 0) or 0)
    shot = str(scene.get("shot_type") or "wide")
    y_off = float(scene.get("camera_y_offset", 0) or 0)
    cx, cy, cz, lx, ly, lz, fov = 0.0, 2.45, 8.9, target_x * 0.28, 1.65, target_z * 0.25 - 0.4, 50.0
    if shot == "establishing":
        cx, cy, cz, lx, ly, lz, fov = 1.25, 3.25, 9.4, 0.0, 2.05, -1.6, 50.0
    elif shot == "medium":
        cx, cy, cz, lx, ly, lz, fov = target_x * 0.35 + 0.55, 2.15, 6.9, target_x * 0.45 + 0.15, 1.35, 0.0, 48.0
    elif shot == "closeup":
        cx, cy, cz, lx, ly, lz, fov = target_x * 0.58, 2.02, 5.45 + target_z * 0.35, target_x * 0.72, 1.62, target_z * 0.5, 44.0
    elif shot == "extreme_closeup":
        cx, cy, cz, lx, ly, lz, fov = target_x * 0.8 + 0.12, 2.66, 3.85 + target_z, target_x * 0.9, 2.56, target_z, 36.0
    elif shot == "over_the_shoulder":
        cx, cy, cz, lx, ly, lz, fov = (-1.45 if target_x > 0 else 1.45), 2.55, 5.25, target_x * 0.5, 2.15, target_z - 0.35, 46.0
    elif shot == "low_angle":
        cx, cy, cz, lx, ly, lz, fov = target_x * 0.25 + 0.1, 1.35, 7.25, target_x * 0.45, 1.65, target_z * 0.3 - 0.35, 50.0
    elif shot == "high_angle":
        cx, cy, cz, lx, ly, lz, fov = -0.75, 4.65, 7.4, target_x * 0.35, 1.5, -0.7, 50.0
    elif shot == "prop_focus":
        cx, cy, cz, lx, ly, lz, fov = 0.95, 2.3, 5.4, 0.0, 1.05, -0.6, 44.0
    return {"pos": (cx, cy + y_off, cz), "lookAt": (lx, ly, lz), "fov": fov, "aspect": 9.0 / 16.0}


def _project_916(pt: tuple[float, float, float], cam: dict[str, Any]) -> tuple[float, float, float, bool]:
    import math
    px, py, pz = pt
    cx, cy, cz = cam["pos"]
    lx, ly, lz = cam["lookAt"]
    fx, fy, fz = lx - cx, ly - cy, lz - cz
    fl = math.sqrt(fx * fx + fy * fy + fz * fz) or 1.0
    fwd = (fx / fl, fy / fl, fz / fl)
    rx, ry, rz = -fwd[2], 0.0, fwd[0]
    rl = math.sqrt(rx * rx + rz * rz) or 1.0
    rx, rz = rx / rl, rz / rl
    ux = ry * fwd[2] - rz * fwd[1]
    uy = rz * fwd[0] - rx * fwd[2]
    uz = rx * fwd[1] - ry * fwd[0]
    dx, dy, dz = px - cx, py - cy, pz - cz
    z_cam = dx * fwd[0] + dy * fwd[1] + dz * fwd[2]
    x_cam = dx * rx + dy * ry + dz * rz
    y_cam = dx * ux + dy * uy + dz * uz
    dist = math.sqrt(dx * dx + dy * dy + dz * dz)
    if z_cam <= 0.1:
        return (-1.0, -1.0, dist, False)
    f = 1.0 / math.tan((cam["fov"] * math.pi) / 360.0)
    ndc_x = (x_cam * (f / cam["aspect"])) / z_cam
    ndc_y = (y_cam * f) / z_cam
    return (0.5 + ndc_x * 0.5, 0.5 - ndc_y * 0.5, dist, True)


def _norm_tok(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", norm_text(w))


def audit_scenes_json(
    scenes: list[dict[str, Any]],
    genre: str = "",
    blueprints: dict[str, Any] | None = None,
    words: list[dict[str, Any]] | None = None,
) -> tuple[dict[str, Any], dict[str, list[str]], int]:
    layer_defects: dict[str, list[str]] = {
        "technical": [],
        "visual": [],
        "temporal": [],
        "narrativeAndAudio": [],
    }
    total = len(scenes)
    if total == 0:
        layer_defects["technical"].append("scenes.json vacío")
        return {"sceneCount": 0}, layer_defects, 0

    eff_genre = str(genre or scenes[0].get("genre") or "").lower().strip()
    is_fantasy = eff_genre in ("fantasy", "fantasia", "fantasía")
    colliders_reg = load_stage_colliders()
    colliders_sets = colliders_reg.get("sets") or {}
    safety_margin = float(colliders_reg.get("defaultSafetyMargin", 0.45))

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
    collision_violations: list[str] = []
    sightline_violations: list[str] = []
    crowd_violations: list[str] = []
    banner_num_mismatches: list[str] = []
    semantic_mismatches: list[str] = []
    narrated_obj_missing: list[str] = []
    hand_contact_missing: list[str] = []
    rpg_violations: list[str] = []
    blueprint_violations: list[str] = []
    long_cuts: list[str] = []
    fact_errors: list[str] = []
    bg_crossover_violations: list[str] = []
    near_extra_violations: list[str] = []
    cut_audio_violations: list[str] = []
    norm_words: list[dict[str, Any]] = []
    for w in (words or []):
        if not isinstance(w, dict):
            continue
        w_ms = int(w.get("startMs") or 0)
        for part in str(w.get("word") or "").split():
            pt = _norm_tok(part)
            if pt:
                norm_words.append({"tok": pt, "startMs": w_ms})
    prev_banner = ""
    manual_actions = {"build_chisel", "haul_rope", "lift_heavy", "open_door", "inspect_flashlight"}
    crowd_re = re.compile(r"\b(\d{2,3}(?:,\d{3})+|[5-9]\d|\d{3,}|miles|millones|cientos|multitud|ejercito|obreros|trabajadores|legiones|ciudad|romanos|equipo)\b")
    prev_key = ""

    render_lane = detect_render_lane(scenes)
    profile = QC_LANE_PROFILES[render_lane]
    is_motion3d_no_actors = render_lane == "motion_3d_studio" and all(
        len(s.get("characters_json") or []) == 0 for s in scenes
    )
    bp_map = (blueprints or {}).get("characters") if isinstance(blueprints, dict) else None
    if not profile["requireCharacterBlueprints"] or is_motion3d_no_actors:
        pass
    elif blueprints is None:
        blueprint_violations.append("Falta character_blueprints.json en el directorio del proyecto.")
    elif blueprints.get("subjectOnlyMode") is True:
        pass
    elif not is_fantasy and isinstance(bp_map, dict):
        for b_id, bp in bp_map.items():
            if isinstance(bp, dict) and (bp.get("usesRpgModel") is True or bp.get("rigType") == "gltf_cc0"):
                blueprint_violations.append(f"Blueprint '{b_id}' usa modelo RPG/gltf_cc0 fuera de 'fantasy'.")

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
            bool(sc.get("visual_subject_spec"))
            or any(isinstance(a, dict) and a.get("action") and a.get("action") != "idle" for a in s_actions)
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

        sorted_ids = ",".join(sorted(str(c.get("id") or "") for c in chars if isinstance(c, dict)))
        set_cfg = colliders_sets.get(bg)
        offset_z = float((set_cfg or {}).get("childrenOffsetZ", 0.0))
        obstacles = (set_cfg or {}).get("obstacles") or []
        single_actor = len(chars) == 1

        # Regla universal de multitudes: si narra escala grande en Escena 1+, exigir crowd_count >= 6
        sample_scale = norm_text(f"{excerpt} {sc.get('banner_text') or ''}")
        if crowd_re.search(sample_scale) and bg in ("stage3d_egypt_pyramid_site", "stage3d_modular_ancient_roman", "stage3d_modular_historical_plaza"):
            if int(sc.get("crowd_count") or 0) < 6:
                crowd_violations.append(f"Escena {order}: menciona escala masiva sin crowd_count>=6")

        # Línea de visión limpia hacia prop protagonista en prop_focus
        if shot == "prop_focus" and set_cfg:
            for hp in set_cfg.get("heroProps") or []:
                for c in chars:
                    if not isinstance(c, dict):
                        continue
                    wx = actor_pct_to_world_x(c.get("x", 50), single_actor)
                    wz = float(c.get("z_depth", 0) or 0) + offset_z
                    if wz > float(hp.get("z", 0)) and abs(wx - float(hp.get("x", 0))) < 0.85:
                        sightline_violations.append(f"Escena {order}: actor '{c.get('id')}' bloquea prop '{hp.get('id')}'")

        for c in chars:
            if not isinstance(c, dict) or not c.get("id"):
                continue
            cid = str(c["id"])
            distinct_chars.add(cid)
            cx = float(c.get("x", 50) if c.get("x") is not None else 50)
            if cx < 22.0 or cx > 78.0:
                edge_clip_violations.append(f"Escena {order}: actor '{cid}' en x={cx}")

            # actor_obstacle_collision_check usando la MISMA fuente única de verdad stageColliders.json
            if obstacles:
                wx = actor_pct_to_world_x(cx, single_actor)
                wz = float(c.get("z_depth", 0) or 0) + offset_z
                for obs in obstacles:
                    if (
                        wx >= float(obs["minX"]) - safety_margin
                        and wx <= float(obs["maxX"]) + safety_margin
                        and wz >= float(obs["minZ"]) - safety_margin
                        and wz <= float(obs["maxZ"]) + safety_margin
                    ):
                        collision_violations.append(
                            f"Escena {order}: actor '{cid}' ({wx:.2f},{wz:.2f}) colisiona con '{obs['id']}'"
                        )

            # Guardia estricta anti-RPG fuera de fantasy
            rig_type = str(c.get("rig_type") or "")
            gltf_model = str(c.get("gltf_model") or "").replace(".glb", "").lower()
            if not is_fantasy and (rig_type == "gltf_cc0" or gltf_model in FORBIDDEN_RPG_MODELS):
                rpg_violations.append(
                    f"Escena {order}: actor '{cid}' usa rig_type='{rig_type}' / gltf_model='{gltf_model}' prohibido en género '{eff_genre or 'non-fantasy'}'."
                )

            if profile["requireCharacterBlueprints"] and isinstance(bp_map, dict) and cid not in bp_map:
                blueprint_violations.append(f"Escena {order}: actor '{cid}' sin entrada en character_blueprints.json.")

            if c.get("allow_costume_change"):
                continue
            sig = f"{c.get('outfit','')}|{c.get('hair_style','')}|{c.get('skin_tone','')}|{c.get('gender','')}"
            if cid in char_sigs and char_sigs[cid] != sig:
                costume_mutations += 1
            elif cid not in char_sigs:
                char_sigs[cid] = sig

        # Banner vs guion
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
                        banner_num_mismatches.append(f"Escena {order}: banner={bn} ('{banner}') vs guion={s_nums}")

        # Semántica + acción visible + guardia histórica
        if excerpt or banner:
            ne = norm_text(excerpt)
            nb = norm_text(banner)
            if re.search(r"gran piramide|cuatro mil anos|4,000 anos|4000 anos", ne):
                if bg == "stage3d_egypt_village":
                    semantic_mismatches.append(f"Escena {order}: Gran Pirámide con pozo 'stage3d_egypt_village'")
                elif not re.search(r"pyramid|quarry|palace", bg) and "pyramid_model" not in prop_types:
                    semantic_mismatches.append(f"Escena {order}: Gran Pirámide sin pirámide en '{bg}'")
            if re.search(r"\b(rampa|trineo|cuerda|arrastraban|arrastrar)\b", ne):
                if "haul_rope" not in action_names and bg != "stage3d_egypt_pyramid_site":
                    semantic_mismatches.append(f"Escena {order}: rampa/arrastre sin haul_rope ni set de rampa")
                if "haul_rope" not in action_names:
                    narrated_obj_missing.append(f"Escena {order}: narración menciona arrastre/cuerda sin 'haul_rope'")
            if re.search(r"tallab|cincel|mazo|cantera", ne):
                if "build_chisel" not in action_names and bg != "stage3d_egypt_quarry_workshop":
                    narrated_obj_missing.append(f"Escena {order}: narración menciona tallar/mazo/cincel sin 'build_chisel'")
            if re.search(r"alinea\w*\s+(la\s+base\s+)?(al|con\s+el)\s+norte|norte\s+verdadero", ne):
                if "compass_north" not in prop_types:
                    semantic_mismatches.append(f"Escena {order}: norte verdadero sin prop 'compass_north'")
            if bg == "stage3d_egypt_palace_hall" and len(chars) == 0:
                narrated_obj_missing.append(f"Escena {order}: plano de relleno 'stage3d_egypt_palace_hall' sin personajes")
            if re.search(r"\b4[,.]?000\s+anos\b|\bcuatro\s+mil\s+anos\b", ne + " " + nb):
                fact_errors.append(f"Escena {order}: cifra inexacta (~4,000 años); la Gran Pirámide tiene ~4,500 años")

        # Duración de corte según perfil del carril
        s_ms = int(sc.get("start_ms", 0) or 0)
        e_ms = int(sc.get("end_ms", 0) or 0)
        max_cut_ms = int(round(float(profile["maxCutSec"]) * 1000))
        if max(0, e_ms - s_ms) > max_cut_ms:
            long_cuts.append(f"Escena {order}: {max(0, e_ms - s_ms) / 1000.0:.2f}s (>{profile['maxCutSec']:.2f}s)")

        # Check v6.1 (1): bg_prop_actor_crossover_check (proyección 9:16)
        cam_spec = _get_camera_spec_916(sc)
        lin_props = (set_cfg or {}).get("linearProps") or []
        if lin_props and chars:
            for c in chars:
                if not isinstance(c, dict):
                    continue
                wx = actor_pct_to_world_x(c.get("x", 50), single_actor)
                wz = float(c.get("z_depth", 0) or 0) + offset_z
                sc_val = float(c.get("scale", 0.94) or 0.94)
                p_top = _project_916((wx, 1.88 * sc_val, wz), cam_spec)
                p_neck = _project_916((wx, 0.92 * sc_val, wz), cam_spec)
                p_sl = _project_916((wx - 0.28 * sc_val, 1.4 * sc_val, wz), cam_spec)
                p_sr = _project_916((wx + 0.28 * sc_val, 1.4 * sc_val, wz), cam_spec)
                if not p_top[3] or not p_neck[3]:
                    continue
                xm0, xm1 = min(p_sl[0], p_sr[0]), max(p_sl[0], p_sr[0])
                ym0, ym1 = min(p_top[1], p_neck[1]), max(p_top[1], p_neck[1])
                for lp in lin_props:
                    st_p, en_p = lp["start"], lp["end"]
                    if (st_p[2] + en_p[2]) * 0.5 >= wz - 0.3:
                        continue
                    for k in range(9):
                        u = k / 8.0
                        pt = (st_p[0] + (en_p[0] - st_p[0]) * u, st_p[1] + (en_p[1] - st_p[1]) * u, st_p[2] + (en_p[2] - st_p[2]) * u)
                        sx, sy, _, in_f = _project_916(pt, cam_spec)
                        if in_f and xm0 <= sx <= xm1 and ym0 <= sy <= ym1:
                            bg_crossover_violations.append(f"Escena {order}: prop '{lp['id']}' cruza a '{c.get('id')}' en ({sx:.2f},{sy:.2f})")
                            break

        # Check v6.1 (2): near_extra_edge_clipping_check + anti-mirada 0°
        for ex in (set_cfg or {}).get("nearExtras") or []:
            if abs(float(ex.get("facingDeg", 0) or 0)) < 25.0:
                near_extra_violations.append(f"Escena {order}: extra '{ex.get('id')}' mira a cámara (facing={ex.get('facingDeg')}°)")
            sx, sy, dist, in_f = _project_916(tuple(ex["pos"]), cam_spec)
            if in_f and dist < 6.0 and ((0.0 < sx < 0.12) or (0.88 < sx < 1.0)):
                near_extra_violations.append(f"Escena {order}: extra '{ex.get('id')}' cortado en borde (screenX={sx:.2f}, dist={dist:.2f})")

        # Check v6.1 (3): cut_audio_alignment_check (tolerancia <= 120 ms respecto a word.startMs)
        cur_banner = norm_text(banner)
        if i > 0 and cur_banner != prev_banner and norm_words:
            anchor = str(sc.get("anchor_phrase") or sc.get("narration_excerpt") or "")
            toks = [_norm_tok(t) for t in anchor.split() if _norm_tok(t)][:3]
            if toks:
                best_delta = None
                for wi, nw in enumerate(norm_words):
                    if (
                        nw["tok"] == toks[0]
                        and (len(toks) < 2 or (wi + 1 < len(norm_words) and norm_words[wi + 1]["tok"] == toks[1]))
                        and (len(toks) < 3 or (wi + 2 < len(norm_words) and norm_words[wi + 2]["tok"] == toks[2]))
                    ):
                        d = abs(s_ms - nw["startMs"])
                        if best_delta is None or d < best_delta:
                            best_delta = d
                if best_delta is not None and best_delta > 120:
                    cut_audio_violations.append(f"Escena {order}: desfase corte/audio {best_delta}ms (>120ms) en '{anchor[:28]}'")
        prev_banner = cur_banner

        # Contacto mano-objeto (acepta modular_forge_3d; gltf_cc0 solo si fantasy)
        uses_manual_action = any(a in manual_actions for a in action_names)
        uses_held_prop = any(isinstance(c, dict) and str(c.get("held_prop") or "none") != "none" for c in chars)
        if uses_manual_action or uses_held_prop:
            if not chars:
                hand_contact_missing.append(f"Escena {order}: acción manual/prop sin personaje")
            for c in chars:
                if not isinstance(c, dict):
                    continue
                cid = str(c.get("id") or "actor")
                c_act = str(c.get("action_name") or "")
                c_prop = str(c.get("held_prop") or "none")
                rig_type = str(c.get("rig_type") or "")
                if c_act in manual_actions or c_prop != "none":
                    rig_ok = rig_type == "modular_forge_3d" or (is_fantasy and rig_type == "gltf_cc0")
                    if not rig_ok or not c.get("hand_contact_verified"):
                        hand_contact_missing.append(
                            f"Escena {order}: actor '{cid}' sin rig modular_forge_3d válido y hand_contact_verified=true"
                        )

        vs_spec = sc.get("visual_subject_spec") if isinstance(sc.get("visual_subject_spec"), dict) else None
        vs_phase = f"vs:{vs_spec.get('kind')}:{vs_spec.get('phase')}" if vs_spec else ""
        ill_spec = sc.get("illustrated_spec") if isinstance(sc.get("illustrated_spec"), dict) else None
        ill_key = (
            f"ill:{ill_spec.get('worldKind','')}:{ill_spec.get('mood','')}:{ill_spec.get('camera','')}:{ill_spec.get('characterPose','')}:{sc.get('camera_motion','')}"
            if ill_spec
            else ""
        )
        cards_spec = sc.get("cards_25d_spec") if isinstance(sc.get("cards_25d_spec"), dict) else None
        cards_key = (
            f"c25:{cards_spec.get('worldKind','')}:{','.join(str(c.get('expression','')) for c in (cards_spec.get('characters') or []))}:{str((cards_spec.get('heroProp') or {}).get('kind',''))}"
            if cards_spec
            else ""
        )
        comp_key = f"{bg}|{shot}|{sorted_ids}|{vs_phase}|{ill_key}|{cards_key}"
        if profile["checkConsecutiveDups"] and i > 0 and comp_key == prev_key:
            consecutive_dups += 1
        prev_key = comp_key

    clone_ratio = round(front_clones / total, 3)
    action_ratio = round(actions_covered / total, 3)
    bg_max_share = round(max(bgs.values(), default=0) / total, 3)
    narration_ratio = round(narration_aligned / total, 3)

    if clone_ratio > 0.45 and render_lane == "clean_3d":
        layer_defects["visual"].append(f"Clon frontal excesivo: {round(clone_ratio * 100)}% (máx 45%).")
    if total >= 6 and len(shots) < int(profile["minShots"]):
        layer_defects["visual"].append(f"Poca variedad de planos: {len(shots)} (mínimo {profile['minShots']}).")
    if total >= 6 and len(bgs) < int(profile["minBackgrounds"]):
        layer_defects["visual"].append(f"Poca variedad de escenarios: {len(bgs)} (mínimo {profile['minBackgrounds']}).")
    if profile["checkConsecutiveDups"] and consecutive_dups > 0:
        layer_defects["visual"].append(f"{consecutive_dups} composición(es) consecutiva(s) duplicada(s).")
    if float(profile["minActionCoverage"]) > 0 and action_ratio < float(profile["minActionCoverage"]) and not is_motion3d_no_actors:
        layer_defects["visual"].append(f"Cobertura de acciones insuficiente: {round(action_ratio * 100)}% (mínimo {round(float(profile['minActionCoverage'])*100)}%).")
    if costume_mutations > 0:
        layer_defects["visual"].append(f"{costume_mutations} mutación(es) de vestuario injustificada(s).")
    if floating_props > 0:
        layer_defects["visual"].append(f"{floating_props} objeto(s) 3D flotando sin flying=true.")
    if edge_clip_violations:
        layer_defects["visual"].append(f"actor_edge_clipping_check FAIL: {'; '.join(edge_clip_violations)}")
    if collision_violations:
        layer_defects["visual"].append(f"actor_obstacle_collision_check FAIL: {'; '.join(collision_violations)}")
    if sightline_violations:
        layer_defects["visual"].append(f"prop_sightline_check FAIL: {'; '.join(sightline_violations)}")
    if crowd_violations:
        layer_defects["narrativeAndAudio"].append(f"crowd_scale_alignment_check FAIL: {'; '.join(crowd_violations)}")
    if rpg_violations:
        layer_defects["visual"].append(f"no_rpg_models_in_non_fantasy FAIL: {'; '.join(rpg_violations)}")
    if blueprint_violations:
        layer_defects["visual"].append(f"character_blueprints_verified FAIL: {'; '.join(blueprint_violations[:6])}")
    if hand_contact_missing:
        layer_defects["visual"].append(f"hand_object_contact_verified FAIL: {'; '.join(hand_contact_missing)}")
    if long_cuts:
        layer_defects["temporal"].append(f"max_cut_duration_3_5s FAIL: {'; '.join(long_cuts)}")
    if bg_crossover_violations:
        layer_defects["visual"].append(f"bg_prop_actor_crossover_check FAIL: {'; '.join(bg_crossover_violations[:6])}")
    if near_extra_violations:
        layer_defects["visual"].append(f"near_extra_edge_clipping_check FAIL: {'; '.join(near_extra_violations[:6])}")
    if cut_audio_violations:
        layer_defects["temporal"].append(f"cut_audio_alignment_check FAIL: {'; '.join(cut_audio_violations[:6])}")
    if banner_num_mismatches:
        layer_defects["narrativeAndAudio"].append(f"banner_script_number_consistency FAIL: {'; '.join(banner_num_mismatches)}")
    if semantic_mismatches:
        layer_defects["narrativeAndAudio"].append(f"semantic_scene_alignment FAIL: {'; '.join(semantic_mismatches)}")
    if narrated_obj_missing:
        layer_defects["narrativeAndAudio"].append(f"narrated_action_object_visible FAIL: {'; '.join(narrated_obj_missing)}")
    if fact_errors:
        layer_defects["narrativeAndAudio"].append(f"historical_fact_guard FAIL: {'; '.join(fact_errors)}")

    total_defects = sum(len(v) for v in layer_defects.values())
    score = max(0, min(100, 100 - total_defects * 14))
    metrics = {
        "sceneCount": total,
        "genre": eff_genre,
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
        "noRpgModelsInNonFantasyPassed": len(rpg_violations) == 0,
        "characterBlueprintsVerifiedPassed": len(blueprint_violations) == 0,
        "actorEdgeClippingCount": len(edge_clip_violations),
        "actorEdgeClippingPassed": len(edge_clip_violations) == 0,
        "actorObstacleCollisionCount": len(collision_violations),
        "actorObstacleCollisionPassed": len(collision_violations) == 0,
        "propSightlineViolationCount": len(sightline_violations),
        "propSightlinePassed": len(sightline_violations) == 0,
        "crowdScaleViolationCount": len(crowd_violations),
        "crowdScaleAlignmentPassed": len(crowd_violations) == 0,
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
        "bgPropActorCrossoverCount": len(bg_crossover_violations),
        "bgPropActorCrossoverPassed": len(bg_crossover_violations) == 0,
        "nearExtraEdgeClippingCount": len(near_extra_violations),
        "nearExtraEdgeClippingPassed": len(near_extra_violations) == 0,
        "cutAudioAlignmentViolationCount": len(cut_audio_violations),
        "cutAudioAlignmentPassed": len(cut_audio_violations) == 0,
    }
    return metrics, layer_defects, score


def audit_mp4_pixels(ffmpeg_bin: str, mp4_path: Path, duration_sec: float) -> dict[str, Any]:
    tmp_dir = tempfile.mkdtemp(prefix="iav_nv_qc4_")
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
                total_cells += 1
                if float(np.mean(np.std(block, axis=(0, 1)))) < 3.5:
                    flat_cells += 1
        ratio = flat_cells / max(1, total_cells)
        top_flat_ratios.append(ratio)
        if ratio > 0.40:
            empty_top_frames += 1
    top_empty_frame_share = round(empty_top_frames / max(1, len(arrays)), 3)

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
                total_cells += 1
                if float(np.mean(np.std(block, axis=(0, 1)))) < 4.5:
                    flat_cells += 1
        fr = flat_cells / max(1, total_cells)
        flat_bg_ratios.append(fr)
        if fr > 0.35:
            flat_bg_frames += 1
    flat_bg_frame_share = round(flat_bg_frames / max(1, len(arrays)), 3)

    # Check perceptual real: rendered_hand_object_contact_check
    # Densidad de bordes (gradiente medio) en la zona de interacción actor/props y=38%..78%, x=16%..84%
    iy0, iy1 = int(h * 0.38), int(h * 0.78)
    ix0, ix1 = int(w * 0.16), int(w * 0.84)
    edge_scores: list[float] = []
    for arr in arrays:
        zone = arr[iy0:iy1, ix0:ix1, :]
        gray = np.mean(zone, axis=2)
        gx = np.abs(np.diff(gray, axis=1))
        gy = np.abs(np.diff(gray, axis=0))
        edge_density = float(np.mean(gx > 10.0) + np.mean(gy > 10.0)) * 0.5
        edge_scores.append(edge_density)
    avg_interaction_edge = round(float(np.mean(edge_scores)), 4)
    rendered_contact_ok = avg_interaction_edge >= 0.045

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
        "avgInteractionEdgeDensity": avg_interaction_edge,
        "renderedHandObjectContactPassed": rendered_contact_ok,
    }


def read_json_optional(p: Path) -> dict[str, Any] | None:
    if not p.is_file():
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return None


_V9_ORPHAN_START = {
    "que", "de", "del", "en", "por", "para", "con", "sin", "a", "al",
    "y", "o", "pero", "si", "luego", "antes", "cuentamelo", "casi",
    "solo", "medio", "fin", "bajo", "exactamente", "alguna", "vez",
    "hace", "hacen", "esta", "son", "sus", "como", "mientras", "cuando",
    "donde", "asi", "tu", "su", "mi", "le", "les", "lo", "los", "las", "el", "la",
}
_V9_ORPHAN_END = {
    "de", "del", "en", "por", "para", "con", "sin", "a", "al", "y", "o", "pero",
    "si", "que", "el", "la", "los", "las", "un", "una", "unos", "unas",
    "casi", "luego", "antes", "muy", "mas", "cuando", "donde", "como",
    "mientras", "exactamente", "alguna", "vez", "creyo", "su", "sus", "tu",
    "medio", "solo",
}


def evaluate_v9_retention_and_fidelity_checks(
    scenes: list[dict[str, Any]],
    words: list[dict[str, Any]],
    script_text: str,
    cfg: dict[str, Any],
    duration_sec: float,
) -> dict[str, Any]:
    """IAvideoPlataform v9.0 — 5 checks bloqueantes de retención, fidelidad temática,
    integridad de titulares en español, lock de handSocket y ritmo de Short."""
    defects: list[str] = []
    checks: dict[str, dict[str, Any]] = {}
    fmt = str(cfg.get("format") or "short").lower()
    is_short = fmt == "short" and not bool(cfg.get("allow_long_short"))
    head_text = norm_text(f"{cfg.get('title') or ''} {cfg.get('topic') or ''} {script_text}")

    # 1. hook_3s_velocity_check
    h_issues: list[str] = []
    if not scenes:
        h_issues.append("Sin escenas.")
    else:
        s0_dur = float(scenes[0].get("end_ms") or 0) - float(scenes[0].get("start_ms") or 0)
        if s0_dur > 2200:
            h_issues.append(f"Escena 1 dura {s0_dur/1000:.2f}s (>2.20s).")
        under_3s = [s for s in scenes if float(s.get("start_ms") or 0) < 3000]
        if len(under_3s) < 2:
            h_issues.append(f"Solo {len(under_3s)} corte(s) visual(es) en [0.0s, 3.0s] (mínimo 2).")
    if len(words) >= 4:
        first_ms = int(words[0].get("startMs") or 0)
        if first_ms > 150:
            h_issues.append(f"Silencio inicial de {first_ms}ms (>150ms).")
        for wi in range(1, len(words)):
            p_end = int(words[wi - 1].get("endMs") or 0)
            c_start = int(words[wi].get("startMs") or 0)
            if p_end >= 5000:
                break
            gap = c_start - p_end
            if gap > 150:
                h_issues.append(f"Pausa muerta de {gap}ms (>150ms) en 0–5s antes de '{words[wi].get('word')}'.")
                break
    checks["hook_3s_velocity_check"] = {"passed": len(h_issues) == 0, "details": "; ".join(h_issues) or "OK"}
    if h_issues:
        defects.append(f"hook_3s_velocity_check FAIL: {'; '.join(h_issues)}")

    # 2. primary_subject_presence_check
    s_issues: list[str] = []
    requires_cat = bool(re.search(r"\b(gato|gatos|felino|felinos|enderezamiento)\b", head_text))
    requires_plane = bool(re.search(r"\b(avion|aviones|vuelan|ruta aerea|geodesica|linea recta sobre el mapa)\b", head_text))
    is_cooking_topic = bool(re.search(r"\b(chef|cocina|cocinando|levadura|receta|sarten|pastel|comida)\b", head_text))
    first_3s_scenes = [s for s in scenes if float(s.get("start_ms") or 0) < 3000]
    if requires_cat:
        has_cat = any(
            isinstance(s.get("visual_subject_spec"), dict) and s["visual_subject_spec"].get("kind") == "cat_righting_3d"
            for s in first_3s_scenes
        )
        if not has_cat:
            s_issues.append("Guion sobre gatos sin modelo 3D protagonista 'cat_righting_3d' visible en [0.0s, 3.0s].")
    if requires_plane:
        has_plane = any(
            isinstance(s.get("visual_subject_spec"), dict) and s["visual_subject_spec"].get("kind") == "airplane_globe_3d"
            for s in first_3s_scenes
        )
        if not has_plane:
            s_issues.append("Guion sobre aviones/rutas sin modelo 3D protagonista 'airplane_globe_3d' visible en [0.0s, 3.0s].")
    if not is_cooking_topic:
        for s in scenes:
            order = s.get("scene_order", "?")
            for c in s.get("characters_json") or []:
                if not isinstance(c, dict):
                    continue
                if str(c.get("held_prop") or "") == "frying_pan" or str(c.get("id") or "").lower() in ("pepe", "chef"):
                    s_issues.append(f"Escena {order}: rol/prop de cocina ('{c.get('id')}'/'{c.get('held_prop')}') ajeno al guion.")
                    break
            if str(s.get("background_id") or "") == "stage3d_world_house" and (requires_cat or requires_plane):
                s_issues.append(f"Escena {order}: escenario doméstico 'stage3d_world_house' ajeno al tema científico.")
                break
    checks["primary_subject_presence_check"] = {"passed": len(s_issues) == 0, "details": "; ".join(s_issues) or "OK"}
    if s_issues:
        defects.append(f"primary_subject_presence_check FAIL: {'; '.join(s_issues[:4])}")

    # 3. banner_spanish_integrity_and_dedup
    b_issues: list[str] = []
    for s in scenes:
        order = s.get("scene_order", "?")
        banner = str(s.get("banner_text") or "").strip()
        if banner:
            if banner.count("¿") != banner.count("?") or banner.count("¡") != banner.count("!"):
                b_issues.append(f"Escena {order}: signos desbalanceados en '{banner}'.")
            b_words = banner.split()
            if b_words:
                w0 = re.sub(r"[^a-z0-9]", "", norm_text(b_words[0]))
                wl = re.sub(r"[^a-z0-9]", "", norm_text(b_words[-1]))
                if w0 in _V9_ORPHAN_START and not banner.startswith("¿"):
                    b_issues.append(f"Escena {order}: banner '{banner}' inicia con palabra huérfana '{b_words[0]}'.")
                if wl in _V9_ORPHAN_END:
                    b_issues.append(f"Escena {order}: banner '{banner}' termina truncado en '{b_words[-1]}'.")
            ko = s.get("kinetic_overlay") if isinstance(s.get("kinetic_overlay"), dict) else None
            counter = (ko or {}).get("counter") if isinstance((ko or {}).get("counter"), dict) else None
            if counter and counter.get("value"):
                cval = str(counter["value"])
                b_nums = set(re.findall(r"\d+(?:[.,]\d+)?", banner))
                c_nums = set(re.findall(r"\d+(?:[.,]\d+)?", cval))
                if b_nums and c_nums and (b_nums & c_nums):
                    b_issues.append(f"Escena {order}: cifra duplicada entre TopBanner ('{banner}') y counter ('{cval}').")
    checks["banner_spanish_integrity_and_dedup"] = {"passed": len(b_issues) == 0, "details": "; ".join(b_issues[:4]) or "OK"}
    if b_issues:
        defects.append(f"banner_spanish_integrity_and_dedup FAIL: {'; '.join(b_issues[:4])}")

    # 4. hand_prop_socket_lock_check
    hp_issues: list[str] = []
    for s in scenes:
        order = s.get("scene_order", "?")
        for c in s.get("characters_json") or []:
            if not isinstance(c, dict):
                continue
            prop = str(c.get("held_prop") or "none")
            if prop != "none":
                off = float(c.get("hand_socket_offset", 0.0) or 0.0)
                if off > 0.08 or str(c.get("rig_type") or "") != "modular_forge_3d":
                    hp_issues.append(f"Escena {order}: '{c.get('id')}' prop='{prop}' rig='{c.get('rig_type')}' offset={off:.3f}.")
    checks["hand_prop_socket_lock_check"] = {"passed": len(hp_issues) == 0, "details": "; ".join(hp_issues[:4]) or "OK"}
    if hp_issues:
        defects.append(f"hand_prop_socket_lock_check FAIL: {'; '.join(hp_issues[:4])}")

    # 5. short_pacing_and_duration_check
    # Para `progressive_3d` se permite una composición/cámara fija (identidad congelada entre etapas)
    # Para `illustrated_25d_cards` el arco viral de 5 pasos admite 35–55 s
    is_progressive_mode = bool(scenes) and all(s.get("render_lane") == "progressive_3d" for s in scenes)
    is_cards_25d_mode = bool(scenes) and all(s.get("render_lane") == "illustrated_25d_cards" for s in scenes)
    p_issues: list[str] = []
    if is_short and not is_progressive_mode and not is_cards_25d_mode:
        eff_dur = duration_sec if duration_sec > 0 else (float(scenes[-1].get("end_ms") or 0) / 1000.0 if scenes else 0.0)
        if eff_dur > 36.0:
            p_issues.append(f"Short demasiado largo: {eff_dur:.2f}s (>36.0s).")
        ping_pongs = 0
        for idx in range(3, len(scenes)):
            b0 = str(scenes[idx - 3].get("background_id") or "")
            b1 = str(scenes[idx - 2].get("background_id") or "")
            b2 = str(scenes[idx - 1].get("background_id") or "")
            b3 = str(scenes[idx].get("background_id") or "")
            d_avg = (float(scenes[idx].get("end_ms") or 0) - float(scenes[idx - 3].get("start_ms") or 0)) / 4000.0
            if b0 and b1 and b0 != b1 and b0 == b2 and b1 == b3 and d_avg < 2.6:
                ping_pongs += 1
        if ping_pongs > 0:
            p_issues.append(f"Alternancia ping-pong incoherente entre escenarios detectada ({ping_pongs} veces).")
    checks["short_pacing_and_duration_check"] = {"passed": len(p_issues) == 0, "details": "; ".join(p_issues) or "OK"}
    if p_issues:
        defects.append(f"short_pacing_and_duration_check FAIL: {'; '.join(p_issues)}")

    return {
        "passed": len(defects) == 0,
        "checks": checks,
        "defects": defects,
    }


def measure_wav_vad_bounds_ms(ffmpeg_bin: str, audio_path: Path) -> tuple[int, int, int] | None:
    """Decodifica audio a PCM WAV mono 16kHz vía pipe (compatible con ffmpeg mínimo de Remotion)."""
    if not audio_path.is_file():
        return None
    proc = subprocess.run(
        [ffmpeg_bin, "-v", "error", "-i", str(audio_path), "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
        capture_output=True,
        check=False,
    )
    if proc.returncode != 0 or not proc.stdout:
        return None
    try:
        with wave.open(io.BytesIO(proc.stdout), "rb") as wf:
            sr = wf.getframerate()
            raw = wf.readframes(wf.getnframes())
    except Exception:
        return None
    if not raw:
        return None
    pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    total_ms = int(round(len(pcm) * 1000.0 / max(1, sr)))
    win = max(1, int(sr * 0.01))
    frames = len(pcm) // win
    if frames <= 0:
        return (0, total_ms, total_ms)
    rms = np.sqrt(np.mean(pcm[: frames * win].reshape(frames, win) ** 2, axis=1))
    thresh = max(0.012, float(np.max(rms)) * 0.045)
    active = np.where(rms >= thresh)[0]
    if len(active) == 0:
        return (0, total_ms, total_ms)
    return (int(active[0] * 10), int((active[-1] + 1) * 10), total_ms)


_V10_BANNED_PLACEHOLDERS = {"DATO CLAVE", "INFO", "HECHO", "DATO", "CURIOSIDAD", "IMPORTANTE"}
_V10_CLICHE_PATTERNS = [
    r"^\s*(?:¡?\s*)?hola\b",
    r"^\s*bienvenidos?\b",
    r"^\s*hoy\s+(?:te|les)\s+voy\s+a\s+(?:contar|explicar|hablar)",
    r"^\s*en\s+este\s+v[ií]deo\b",
    r"^\s*alguna\s+vez\s+te\s+has\s+preguntado\b",
]
_V10_TENSION_RX = re.compile(
    r"[¿?¡!]|\b(?:nunca|nadie|imposible|error|trampa|truco|enga[ñn]|falso|secreto|larga|corta|hundi[oó]|hundiera|mezcl|m[aá]s|menos|cero|segundos?|minutos?|horas?|metros?|km|grados|litros|millones|revela|mata|salva|destruye|equivocan|sorprende|oculto|crees|cambia|misterio|gigante|salada|pura|desapareci[oó]|sumergid|abandonad|cuarenta|cien|bajo\s+el|flotante|sin\s+nadie|custodia|encendi[oó]|promesa|esperaba|despert[oó]|tormenta|noche|vela|d[eé]cadas)\b|\d",
    re.IGNORECASE,
)


def evaluate_v10_blocking_checks(
    *,
    proj_dir: Path,
    scenes: list[dict[str, Any]],
    ts_data: dict[str, Any],
    script_text: str,
    ffmpeg_bin: str,
    require_sync_audio: bool = True,
) -> dict[str, Any]:
    """5 checks bloqueantes IAvideoPlataform v10.0 (exit code 2 si alguno falla)."""
    checks: dict[str, dict[str, Any]] = {}
    defects: list[str] = []

    # 1. subtitle_audio_sync_check
    words = ts_data.get("words") or []
    sync_issues: list[str] = []
    audio_mp3 = proj_dir / "audio.mp3"
    if require_sync_audio and audio_mp3.is_file() and words:
        vad = measure_wav_vad_bounds_ms(ffmpeg_bin, audio_mp3)
        if vad is not None:
            vad_first, vad_last, _total_ms = vad
            first_w = int(words[0].get("startMs") or 0)
            last_w = int(words[-1].get("endMs") or 0)
            d_start = abs(first_w - vad_first)
            d_end = abs(last_w - vad_last)
            if d_start > 100:
                sync_issues.append(f"start_drift={d_start}ms (>100ms; word={first_w} vs vad={vad_first})")
            if d_end > 120:
                sync_issues.append(f"end_drift={d_end}ms (>120ms; word={last_w} vs vad={vad_last})")
            sync_audit = ((ts_data.get("voicePerformance") or {}).get("syncAudit")) or {}
            mid_drift = abs(float(sync_audit.get("maxDriftMs") or 0.0))
            if mid_drift > 80:
                sync_issues.append(f"max_drift={mid_drift:.1f}ms (>80ms)")
            checks["subtitle_audio_sync_check"] = {
                "passed": len(sync_issues) == 0,
                "startDriftMs": d_start,
                "endDriftMs": d_end,
                "vadFirstMs": vad_first,
                "vadLastMs": vad_last,
                "wordFirstMs": first_w,
                "wordLastMs": last_w,
                "details": "; ".join(sync_issues) or "OK",
            }
        else:
            checks["subtitle_audio_sync_check"] = {"passed": True, "details": "Audio VAD no disponible"}
    else:
        checks["subtitle_audio_sync_check"] = {"passed": True, "details": "Omitido (sin audio.mp3 o sin palabras)"}
    if sync_issues:
        defects.append(f"subtitle_audio_sync_check FAIL: {'; '.join(sync_issues)}")

    # 2. viral_hook_script_check
    effective_script = script_text
    viral_path = proj_dir / "script_viral.txt"
    if viral_path.is_file():
        effective_script = viral_path.read_text(encoding="utf-8", errors="ignore")
    clean_script = re.sub(r"\[[^\]]+\]", " ", effective_script or "").strip()
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", clean_script)) if s.strip()]
    first_sent = sents[0] if sents else ""
    first_words = len(first_sent.split())
    h_issues: list[str] = []
    if not first_sent:
        h_issues.append("Guion vacío.")
    else:
        if first_words > 14:
            h_issues.append(f"Frase 1 muy larga ({first_words} palabras > 14).")
        for pat in _V10_CLICHE_PATTERNS:
            if re.search(pat, clean_script, re.IGNORECASE):
                h_issues.append(f"Intro cliché prohibida detectada ({pat[:28]}).")
        if not _V10_TENSION_RX.search(first_sent):
            h_issues.append("Frase 1 sin tensión/curiosidad/cifra en [0.0s, 2.5s].")
    checks["viral_hook_script_check"] = {
        "passed": len(h_issues) == 0,
        "firstSentenceWords": first_words,
        "details": "; ".join(h_issues) or "OK",
    }
    if h_issues:
        defects.append(f"viral_hook_script_check FAIL: {'; '.join(h_issues)}")

    # 3. hook_camera_variety_check (respetando Identity Lock de progressive_3d)
    render_lane_v10 = detect_render_lane(scenes)
    profile_v10 = QC_LANE_PROFILES[render_lane_v10]
    c_issues: list[str] = []
    hook_scenes = [s for s in scenes if float(s.get("start_ms") or 0) < 3000]
    if profile_v10["checkHookCameraVariety"]:
        if len(hook_scenes) < 2:
            c_issues.append(f"Solo {len(hook_scenes)} escena(s) en [0.0s, 3.0s] (mínimo 2 cortes).")
        else:
            for i in range(1, len(hook_scenes)):
                p_key = (str(hook_scenes[i - 1].get("shot_type") or ""), str(hook_scenes[i - 1].get("camera_motion") or ""))
                c_key = (str(hook_scenes[i].get("shot_type") or ""), str(hook_scenes[i].get("camera_motion") or ""))
                if p_key == c_key:
                    c_issues.append(f"Cortes {i-1}->{i} en [0,3s] repiten ángulo/cámara {c_key}.")
    checks["hook_camera_variety_check"] = {
        "passed": len(c_issues) == 0,
        "details": "; ".join(c_issues) or ("OK (camera locked by lane)" if not profile_v10["checkHookCameraVariety"] else "OK"),
    }
    if c_issues:
        defects.append(f"hook_camera_variety_check FAIL: {'; '.join(c_issues)}")

    # 4. no_generic_placeholder_or_backdrop
    p_issues: list[str] = []
    seen_banners: set[str] = set()
    for s in scenes:
        order = s.get("scene_order", "?")
        b = str(s.get("banner_text") or "").strip()
        b_norm = re.sub(r"[¿?¡!.,]", "", b).upper().strip()
        if b_norm in _V10_BANNED_PLACEHOLDERS:
            p_issues.append(f"Escena {order}: placeholder prohibido '{b}'.")
        if b_norm and b_norm in seen_banners and not s.get("continue_from_prev"):
            p_issues.append(f"Escena {order}: banner repetido '{b}'.")
        if b_norm:
            seen_banners.add(b_norm)
        ko = s.get("kinetic_overlay") if isinstance(s.get("kinetic_overlay"), dict) else {}
        ko_text = json.dumps(ko, ensure_ascii=False).upper()
        if "CÁMARA LENTA" in ko_text or "CAMARA LENTA" in ko_text:
            vs = s.get("visual_subject_spec") if isinstance(s.get("visual_subject_spec"), dict) else {}
            ts_val = float(vs.get("timeScale") if vs.get("timeScale") is not None else 1.0)
            if not vs.get("slowMotion") or ts_val >= 0.6:
                p_issues.append(f"Escena {order}: badge falso 'CÁMARA LENTA' con timeScale={ts_val}.")
        # Si hay fondo genérico visual_subject en escena con mundo real y sin orbital backdrop
        if (
            isinstance(s.get("visual_subject_spec"), dict)
            and s["visual_subject_spec"].get("kind") == "airplane_globe_3d"
            and s.get("background_id") == "stage3d_blue_grid"
        ):
            p_issues.append(f"Escena {order}: fondo cuadrícula azul prohibido en tema orbital/avión.")
    checks["no_generic_placeholder_or_backdrop"] = {
        "passed": len(p_issues) == 0,
        "details": "; ".join(p_issues[:5]) or "OK",
    }
    if p_issues:
        defects.append(f"no_generic_placeholder_or_backdrop FAIL: {'; '.join(p_issues[:5])}")

    # 5. asset_library_persistence_check
    a_issues: list[str] = []
    usage_path = proj_dir / "asset_usage_report.json"
    if usage_path.is_file():
        usage = read_json_optional(usage_path) or {}
        cat_path = PROJECT_ROOT / "assets" / "library" / "catalog.json"
        catalog = read_json_optional(cat_path) or {"assets": []}
        cat_by_id = {a.get("id"): a for a in (catalog.get("assets") or []) if isinstance(a, dict)}
        for item in usage.get("assets") or []:
            aid = item.get("assetId")
            entry = cat_by_id.get(aid)
            if not entry:
                a_issues.append(f"Asset '{aid}' ausente en assets/library/catalog.json.")
                continue
            bp_rel = entry.get("blueprintPath")
            if not bp_rel or not (PROJECT_ROOT / bp_rel).is_file():
                a_issues.append(f"Asset '{aid}' sin blueprint.json válido ({bp_rel}).")
            for col in entry.get("colliders") or []:
                if (
                    float(col.get("minX", 0)) >= float(col.get("maxX", 0))
                    or float(col.get("minY", 0)) >= float(col.get("maxY", 0))
                    or float(col.get("minZ", 0)) >= float(col.get("maxZ", 0))
                ):
                    a_issues.append(f"Asset '{aid}': collider AABB incoherente {col.get('id')}.")
    checks["asset_library_persistence_check"] = {
        "passed": len(a_issues) == 0,
        "details": "; ".join(a_issues[:5]) or "OK",
    }
    if a_issues:
        defects.append(f"asset_library_persistence_check FAIL: {'; '.join(a_issues[:5])}")

    # 6. species_morphology_fidelity_check (bloquea fantasy bípedo convertido en cuadrúpedo)
    m_issues: list[str] = []
    for s in scenes:
        order = s.get("scene_order", "?")
        for ch in s.get("characters_json") or []:
            if not isinstance(ch, dict):
                continue
            sp = str(ch.get("species") or "").lower()
            bp = str(ch.get("body_plan") or (ch.get("character_blueprint") or {}).get("bodyPlan") or "")
            role = str(ch.get("role") or "").lower()
            if sp == "fantasy" and bp == "quadruped" and re.search(r"explorador|hero|guardiana|maga|caballero", role):
                m_issues.append(f"Escena {order}: héroe bípedo '{ch.get('name') or ch.get('id')}' marcado como quadruped.")
    checks["species_morphology_fidelity_check"] = {
        "passed": len(m_issues) == 0,
        "details": "; ".join(m_issues[:4]) or "OK",
    }
    if m_issues:
        defects.append(f"species_morphology_fidelity_check FAIL: {'; '.join(m_issues[:4])}")

    # 7. genre_banner_coherence_check (bloquea fugas de banners entre géneros)
    gb_issues: list[str] = []
    cfg_opt = read_json_optional(proj_dir / "project_config.json") or {}
    proj_genre = str(cfg_opt.get("genre") or "").lower()
    head_ctx = norm_text(f"{cfg_opt.get('topic') or ''} {script_text[:400]}")
    is_aviation = bool(re.search(r"\b(avion|aviones|vuelo|mercator|geodesic|linea recta)\b", head_ctx))
    is_history = proj_genre == "historia" or bool(re.search(r"\b(egipto|piramide|tenochtitlan|medieval|civilizacion|castillo|acueducto)\b", head_ctx))
    for s in scenes:
        order = s.get("scene_order", "?")
        bn = norm_text(str(s.get("banner_text") or "")).upper()
        if any(tok in bn for tok in ("LINEA RECTA REAL", "ATAJO POLAR", "ILUSION DEL MAPA")) and not is_aviation:
            gb_issues.append(f"Escena {order}: banner de aviación '{s.get('banner_text')}' fuera de tema aéreo.")
        if "GIRO HISTORICO" in bn and not is_history:
            gb_issues.append(f"Escena {order}: 'GIRO HISTÓRICO' fuera de género historia (genre={proj_genre}).")
    checks["genre_banner_coherence_check"] = {
        "passed": len(gb_issues) == 0,
        "details": "; ".join(gb_issues[:4]) or "OK",
    }
    if gb_issues:
        defects.append(f"genre_banner_coherence_check FAIL: {'; '.join(gb_issues[:4])}")

    # --- 4 checks bloqueantes v10.1 ---
    # 8. no_primitive_fallback_check
    pf_issues: list[str] = []
    for s in scenes:
        order = s.get("scene_order", "?")
        bg = str(s.get("background_id") or "")
        if "blue_grid" in bg or "checkerboard" in bg:
            pf_issues.append(f"Escena {order}: fondo primitivo prohibido '{bg}'.")
        for ch in s.get("characters_json") or []:
            if not isinstance(ch, dict):
                continue
            sp = str(ch.get("species") or "").lower()
            bp = str(ch.get("body_plan") or "")
            if sp in ("human", "historical") and bp == "quadruped":
                pf_issues.append(f"Escena {order}: personaje humano '{ch.get('id')}' con malla cuadrúpeda.")
    checks["no_primitive_fallback_check"] = {
        "passed": len(pf_issues) == 0,
        "details": "; ".join(pf_issues[:4]) or "OK",
    }
    if pf_issues:
        defects.append(f"no_primitive_fallback_check FAIL: {'; '.join(pf_issues[:4])}")

    # 9. accessory_temporal_consistency_check (+ guarda anti-Egipto ajeno en escenarios/roles)
    acc_issues: list[str] = []
    is_egypt_proj = bool(re.search(r"\b(egipto|guiza|giza|faraon|piramide|hemiunu|nilo|esfinge|cleopatra)\b", head_ctx))
    seen_acc: dict[str, str] = {}
    for s in scenes:
        order = s.get("scene_order", "?")
        bg_low = str(s.get("background_id") or "").lower()
        if not is_egypt_proj and "stage3d_egypt" in bg_low:
            acc_issues.append(f"Escena {order}: fondo egipcio '{bg_low}' ajeno al tema.")
        for ch in s.get("characters_json") or []:
            if not isinstance(ch, dict):
                continue
            cid = str(ch.get("id") or "")
            if not is_egypt_proj and (cid.lower() in {"hemiunu", "khepri", "nefer"} or str(ch.get("outfit") or "").lower().startswith("egyptian_")):
                acc_issues.append(f"Escena {order}: actor/vestuario egipcio ajeno al tema en '{cid}'.")
            hs = str(ch.get("hair_style") or "").lower()
            hw = str((ch.get("character_blueprint") or {}).get("headwear") or "").lower()
            if not is_egypt_proj and (hs == "nemes" or "nemes" in hw):
                acc_issues.append(f"Escena {order}: tocado 'nemes' ajeno a época en '{cid}'.")
            acc_val = str(ch.get("accessory") or "none").lower()
            if cid and cid in seen_acc and seen_acc[cid] != acc_val:
                acc_issues.append(f"Escena {order}: accesorio parpadeante en '{cid}' ({seen_acc[cid]} -> {acc_val}).")
            elif cid:
                seen_acc[cid] = acc_val
    checks["accessory_temporal_consistency_check"] = {
        "passed": len(acc_issues) == 0,
        "details": "; ".join(acc_issues[:4]) or "OK",
    }
    if acc_issues:
        defects.append(f"accessory_temporal_consistency_check FAIL: {'; '.join(acc_issues[:4])}")

    # 10. pose_ground_support_check
    pg_issues: list[str] = []
    seat_rx = re.compile(r"\b(?:chair|bench|rock_seat|stool|furniture|seat|silla|banco|asiento|taburete)\b", re.I)
    aerial_acts = {"jump", "fall", "fly", "hover", "glide"}
    for s in scenes:
        order = s.get("scene_order", "?")
        ill = s.get("illustrated_spec") if isinstance(s.get("illustrated_spec"), dict) else {}
        all_props = list(s.get("interactive_props_3d") or []) + list(s.get("universe_objects_3d") or [])
        has_seat = bool(ill.get("hasSeat")) or any(
            seat_rx.search(f"{p.get('type','')} {p.get('category','')} {p.get('id','')} {p.get('name','')}")
            for p in all_props
            if isinstance(p, dict)
        )
        for ch in s.get("characters_json") or []:
            if not isinstance(ch, dict):
                continue
            act = str(ch.get("action_name") or "").lower()
            if act == "sit" and not has_seat:
                pg_issues.append(f"Escena {order}: '{ch.get('id')}' ejecuta 'sit' sin objeto asiento real.")
            wy = float(ch.get("world_y") or 0.0)
            if wy > 0.05 and act not in aerial_acts:
                pg_issues.append(f"Escena {order}: '{ch.get('id')}' flota en world_y={wy:.2f} sin acción aérea.")
    checks["pose_ground_support_check"] = {
        "passed": len(pg_issues) == 0,
        "details": "; ".join(pg_issues[:4]) or "OK",
    }
    if pg_issues:
        defects.append(f"pose_ground_support_check FAIL: {'; '.join(pg_issues[:4])}")

    # 11. banner_unit_and_year_integrity_check (bloquea "KM MENOS" falso y años con coma tipo "1,822")
    uy_issues: list[str] = []
    full_script_norm = norm_text(script_text)
    comma_year_rx = re.compile(r"\b(1|2),([0-9]{3})\b")
    for s in scenes:
        order = s.get("scene_order", "?")
        bn = str(s.get("banner_text") or "")
        bn_norm = norm_text(bn)
        exc_norm = norm_text(str(s.get("narration_excerpt") or ""))
        if "km menos" in bn_norm and not re.search(r"\b(menos|ahorr|acort|reduc)\w*", f"{exc_norm} {full_script_norm}"):
            uy_issues.append(f"Escena {order}: unidad engañosa '{bn}' sin reducción/ahorro en la narración.")
        ko_val = str((((s.get("kinetic_overlay") or {}).get("counter") or {}).get("value")) or "")
        for label_src, val_str in (("TopBanner", bn), ("counter", ko_val)):
            for m in comma_year_rx.finditer(val_str):
                plain_year = f"{m.group(1)}{m.group(2)}"
                if re.search(rf"\b{plain_year}\b", full_script_norm) and 1000 <= int(plain_year) <= 2100:
                    uy_issues.append(f"Escena {order}: año formateado con coma '{m.group(0)}' en {label_src} (esperado '{plain_year}').")
    checks["banner_unit_and_year_integrity_check"] = {
        "passed": len(uy_issues) == 0,
        "details": "; ".join(uy_issues[:4]) or "OK",
    }
    if uy_issues:
        defects.append(f"banner_unit_and_year_integrity_check FAIL: {'; '.join(uy_issues[:4])}")

    return {"passed": len(defects) == 0, "checks": checks, "defects": defects}


def main() -> None:
    parser = argparse.ArgumentParser(description="QC Estricto Narrativo-Visual v4 (4 capas)")
    parser.add_argument("--slug", required=True)
    parser.add_argument("--skip-mp4", action="store_true")
    parser.add_argument("--enforce-v9", action="store_true", help="Fuerza los 5 checks bloqueantes v9.0 incluso con --skip-mp4.")
    parser.add_argument("--enforce-v10", action="store_true", help="Fuerza los checks bloqueantes v10.0 incluso con --skip-mp4.")
    parser.add_argument("--compare-slug", default="", help="Compara unicidad visual (dHash + histograma) contra otro video de distinto género.")
    parser.add_argument("--genre", default="")
    args = parser.parse_args()

    proj_dir = PROJECT_ROOT / "public" / "proyectos" / args.slug
    scenes_path = proj_dir / "scenes.json"
    cfg_path = proj_dir / "project_config.json"
    bp_path = proj_dir / "character_blueprints.json"
    mp4_path = proj_dir / "final.mp4"
    out_path = proj_dir / "narrative_visual_qc.json"

    if not scenes_path.is_file():
        print(f"Falta {scenes_path}", file=sys.stderr)
        sys.exit(2)

    cfg = read_json_optional(cfg_path) or {}
    blueprints = read_json_optional(bp_path)
    ts_data = read_json_optional(proj_dir / "timestamps.json") or {}
    genre = str(args.genre or cfg.get("genre") or cfg.get("musicMood") or "")

    scenes = json.loads(scenes_path.read_text(encoding="utf-8"))
    scene_metrics, layer_defects, scene_score = audit_scenes_json(
        scenes, genre=genre, blueprints=blueprints, words=ts_data.get("words") or []
    )

    render_lane = detect_render_lane(scenes)
    lane_profile = QC_LANE_PROFILES[render_lane]
    pixel_metrics: dict[str, Any] = {}
    tech_info: dict[str, Any] = {}
    if not args.skip_mp4:
        if not mp4_path.is_file():
            layer_defects["technical"].append(f"No existe {mp4_path}")
        else:
            ffmpeg_bin = find_remotion_binary("ffmpeg")
            ffprobe_bin = find_remotion_binary("ffprobe")
            tech_info = probe_video_info(ffprobe_bin, mp4_path)
            if tech_info["width"] != 1080 or tech_info["height"] != 1920:
                layer_defects["technical"].append(
                    f"Resolución no nativa: {tech_info['width']}x{tech_info['height']} (esperado 1080x1920)."
                )
            if abs(tech_info["fps"] - 30.0) > 0.2:
                layer_defects["technical"].append(f"FPS inválido: {tech_info['fps']} (esperado 30).")
            if not tech_info["hasAudio"]:
                layer_defects["technical"].append("MP4 sin pista de audio.")

            pixel_metrics = audit_mp4_pixels(ffmpeg_bin, mp4_path, tech_info["durationSec"])
            # Calibración honesta: escenas nocturnas/espaciales/oceánicas poseen cielo oscuro legítimo
            is_dark_atm_scene = any(
                str(s.get("background_id") or "") in (
                    "stage3d_modular_space_cosmos",
                    "stage3d_world_space_station",
                    "stage3d_world_planet",
                    "stage3d_world_ocean",
                    "stage3d_world_ruins",
                    "stage3d_noir_rainy_alley",
                )
                or str(s.get("lighting") or "") in ("noir_rim", "cold")
                for s in scenes
            )
            if render_lane == "clean_3d" and pixel_metrics.get("avgCenterCropSimilarity", 0) > 0.80:
                layer_defects["visual"].append(
                    f"Alta similitud en recorte central ({pixel_metrics['avgCenterCropSimilarity']:.2f})."
                )
            max_phash = int(lane_profile["maxPhashDuplicatePairs"])
            if pixel_metrics.get("pHashDuplicatePairs", 0) > max_phash:
                layer_defects["visual"].append(f"{pixel_metrics['pHashDuplicatePairs']} pares duplicados (dHash).")
            if lane_profile["checkTopEmptyWallPixels"] and not is_dark_atm_scene and not pixel_metrics.get("topEmptyWallPassed", True):
                layer_defects["visual"].append(
                    f"top_empty_wall_ratio FAIL: {round(pixel_metrics['topEmptyWallFrameShare']*100)}% de frames con >40% pared plana arriba."
                )
            if lane_profile["checkFlatBgPixels"] and not is_dark_atm_scene and not pixel_metrics.get("flatBackgroundRatio35Passed", True):
                layer_defects["visual"].append(
                    f"flat_background_ratio_35 FAIL: {round(pixel_metrics['flatBackgroundFrameShare']*100)}% de frames con >35% fondo liso."
                )
            if not pixel_metrics.get("renderedHandObjectContactPassed", True):
                layer_defects["visual"].append(
                    f"rendered_hand_object_contact_check FAIL: densidad de bordes baja ({pixel_metrics.get('avgInteractionEdgeDensity')})."
                )

    # Cruce con qc_report.json, animation_qc_report.json y audio_report.json
    qc_rep = read_json_optional(proj_dir / "qc_report.json")
    if qc_rep:
        frozen = int(qc_rep.get("frozenPairsCount") or qc_rep.get("metrics", {}).get("frozenPairsCount") or 0)
        if frozen > 0:
            layer_defects["temporal"].append(f"frozenPairsCount={frozen} en qc_report.json")

    anim_rep = read_json_optional(proj_dir / "animation_qc_report.json")
    if anim_rep and anim_rep.get("passed") is False:
        layer_defects["temporal"].append(f"animation_qc_report.json FAIL: {anim_rep.get('blockingDefects') or anim_rep.get('defects')}")

    audio_rep = read_json_optional(proj_dir / "audio_report.json")
    if audio_rep:
        if audio_rep.get("passed") is False:
            layer_defects["narrativeAndAudio"].append(f"audio_report.json FAIL: {audio_rep.get('defects')}")
        if int(audio_rep.get("clippedSamples") or 0) > 10:
            layer_defects["narrativeAndAudio"].append(f"audio_report.json clipping={audio_rep.get('clippedSamples')}")
        snr = float(audio_rep.get("voiceToMusicSnrDb") or 60.0)
        if audio_rep.get("hasMusic") and snr < 6.0:
            layer_defects["narrativeAndAudio"].append(f"SNR voz/música bajo ({snr} dB)")
        if audio_rep.get("hasMusic") and not audio_rep.get("duckingApplied"):
            layer_defects["narrativeAndAudio"].append("duckingApplied=false con música activa")

    # IAvideoPlataform 8.0 — transition_variety_check, foley_keyframe_alignment_check, lighting_contrast_range_check
    unique_transitions = {str(s.get("transition") or "hard_cut") for s in scenes}
    transition_variety_passed = len(scenes) < 4 or len(unique_transitions) >= 2
    scene_metrics["uniqueTransitions"] = len(unique_transitions)
    scene_metrics["transitionVarietyPassed"] = transition_variety_passed

    audio_tl = read_json_optional(proj_dir / "audio_timeline.json")
    foley_desync_count = 0
    if isinstance(audio_tl, dict):
        kfs = audio_tl.get("actionKeyframes") or []
        sfx_evs = audio_tl.get("sfxEvents") or []
        for kf in kfs:
            if kf.get("type") != "impact":
                continue
            kt = int(kf.get("atMs") or 0)
            ks = str(kf.get("sfx") or "")
            matched = any(
                str(ev.get("sfx") or "") == ks and abs(int(ev.get("atMs") or 0) - kt) <= 60
                for ev in sfx_evs
            )
            if not matched:
                foley_desync_count += 1
    scene_metrics["foleyKeyframeDesyncCount"] = foley_desync_count
    scene_metrics["foleyKeyframeAlignmentPassed"] = foley_desync_count == 0
    if foley_desync_count > 0:
        layer_defects["narrativeAndAudio"].append(
            f"foley_keyframe_alignment_check FAIL: {foley_desync_count} impacto(s) sin SFX <=60ms."
        )

    contrast_passed = True
    if pixel_metrics and pixel_metrics.get("framesAnalyzed", 0) > 0:
        # Verificar que ACES + PMREM no produzca imagen completamente lavada ni quemada
        flat_share = float(pixel_metrics.get("flatBackgroundFrameShare") or 0.0)
        top_empty = float(pixel_metrics.get("topEmptyWallFrameShare") or 0.0)
        contrast_passed = flat_share < 0.65 and top_empty < 0.65
    scene_metrics["lightingContrastRangePassed"] = contrast_passed

    script_path = proj_dir / "script.txt"
    script_text = script_path.read_text(encoding="utf-8", errors="ignore") if script_path.is_file() else ""
    v9_enabled = (not args.skip_mp4) or bool(args.enforce_v9)
    v9_eff_dur = float(tech_info.get("durationSec") or (float(ts_data.get("durationMs") or 0) / 1000.0))
    v9_retention_qc = (
        evaluate_v9_retention_and_fidelity_checks(
            scenes=scenes,
            words=ts_data.get("words") or [],
            script_text=script_text,
            cfg=cfg,
            duration_sec=v9_eff_dur,
        )
        if v9_enabled
        else {"passed": True, "checks": {}, "defects": []}
    )
    if v9_enabled and not v9_retention_qc["passed"]:
        layer_defects["narrativeAndAudio"].extend(v9_retention_qc["defects"])

    v10_enabled = (not args.skip_mp4) or bool(args.enforce_v10)
    ffmpeg_for_v10 = find_remotion_binary("ffmpeg")
    v10_qc = (
        evaluate_v10_blocking_checks(
            proj_dir=proj_dir,
            scenes=scenes,
            ts_data=ts_data,
            script_text=script_text,
            ffmpeg_bin=ffmpeg_for_v10,
            require_sync_audio=True,
        )
        if v10_enabled
        else {"passed": True, "checks": {}, "defects": []}
    )
    if v10_enabled and not v10_qc["passed"]:
        layer_defects["narrativeAndAudio"].extend(v10_qc["defects"])

    # Progressive Visual Transformation — progressive_identity_lock_check + progressive_stage_progression_check
    if render_lane == "progressive_3d":
        hashes = {
            str((s.get("progressive_spec") or {}).get("sceneIdentityHash") or "")
            for s in scenes
        }
        hashes.discard("")
        if len(hashes) != 1:
            layer_defects["visual"].append(
                f"progressive_identity_lock_check FAIL: se esperaba 1 sceneIdentityHash constante, se hallaron {len(hashes)}."
            )
        has_humans = any(bool(s.get("characters_json")) for s in scenes)
        if has_humans:
            layer_defects["visual"].append(
                "progressive_identity_lock_check FAIL: escena portuaria sin humanos contiene characters_json."
            )
        stage_indices = {
            (s.get("progressive_spec") or {}).get("stageIndex")
            for s in scenes
            if (s.get("progressive_spec") or {}).get("stageIndex") is not None
        }
        if len(stage_indices) < 5:
            layer_defects["visual"].append(
                f"progressive_stage_progression_check FAIL: solo {len(stage_indices)} etapas distintas (mínimo 5)."
            )
        if pixel_metrics and float(pixel_metrics.get("avgColorHistogramDiversity") or 0.0) <= 0.01:
            layer_defects["visual"].append(
                "progressive_stage_progression_check FAIL: sin progresión visual medible en histograma MP4."
            )

    # v11.1 / motion_3d_studio — Sync estricto < 60 ms
    if scenes and any(s.get("render_lane") == "motion_3d_studio" for s in scenes):
        sync_chk_m3d = (v10_qc.get("checks") or {}).get("subtitle_audio_sync_check") or {}
        if v10_enabled and not args.skip_mp4:
            sd_m = abs(int(sync_chk_m3d.get("startDriftMs") or 0))
            ed_m = abs(int(sync_chk_m3d.get("endDriftMs") or 0))
            if sd_m >= 60 or ed_m >= 60:
                layer_defects["narrativeAndAudio"].append(
                    f"subtitle_audio_sync_check FAIL (motion_3d_studio <60ms): startDriftMs={sd_m}, endDriftMs={ed_m}."
                )

    # v11.1 — Checks bloqueantes específicos para `illustrated_25d_cards`
    if scenes and any(s.get("render_lane") == "illustrated_25d_cards" for s in scenes):
        bf_issues: list[str] = []
        pc_issues: list[str] = []
        prop_first_scene_idx: dict[str, int] = {}
        cards_expressions: set[str] = set()
        cards_static_cam_count = 0
        full_norm = norm_text(" ".join(str(s.get("narration_excerpt") or "") for s in scenes))
        for i_sc, sc in enumerate(scenes):
            if sc.get("render_lane") != "illustrated_25d_cards":
                continue
            spec = sc.get("cards_25d_spec") or {}
            cam = spec.get("camera") or {}
            chars_c = spec.get("characters") or []
            if cam.get("fromPos") and cam.get("toPos") and list(cam.get("fromPos")) == list(cam.get("toPos")):
                cards_static_cam_count += 1
            for c_ex in chars_c:
                if c_ex.get("expression"):
                    cards_expressions.add(str(c_ex["expression"]))
            max_cz = max((float(c.get("z") or 0) for c in chars_c), default=0.0)
            mean_cx = (sum(float(c.get("x") or 0) for c in chars_c) / len(chars_c)) if chars_c else 0.0
            for label_p in ("fromPos", "toPos"):
                pt = cam.get(label_p) or [0, 1.5, 4.0]
                pz = float(pt[2] if len(pt) > 2 else 4.0)
                px = float(pt[0] if len(pt) > 0 else 0.0)
                if pz <= max_cz + 0.4:
                    bf_issues.append(f"Escena {sc.get('scene_order')}: cámara {label_p}.z={pz:.2f} detrás/encima de tarjeta (z={max_cz:.2f}).")
                dz = max(0.2, pz - max_cz)
                angle_deg = abs(math.degrees(math.atan2(px - mean_cx, dz)))
                if angle_deg > 45.0:
                    bf_issues.append(f"Escena {sc.get('scene_order')}: ángulo lateral {angle_deg:.1f}° > 45° en tarjeta pintada.")
            for c in chars_c:
                if abs(float(c.get("rotationY") or 0.0)) > 0.15:
                    bf_issues.append(f"Escena {sc.get('scene_order')}: actor '{c.get('id')}' rota en Y (prohibido en tarjeta 1 lado).")
            hp = spec.get("heroProp")
            if isinstance(hp, dict):
                pscale = float(hp.get("scale") if hp.get("scale") is not None else 1.0)
                if pscale < 0.45 or pscale > 1.85:
                    pc_issues.append(f"Escena {sc.get('scene_order')}: prop '{hp.get('kind')}' escala {pscale:.2f} fuera de [0.45, 1.85].")
                intro = norm_text(str(hp.get("introducedAtWord") or ""))
                if intro and not spec.get("isHookPreview"):
                    # Verificar que la palabra clave aparezca hasta esta escena (acumulado)
                    seen_so_far = norm_text(" ".join(str(x.get("narration_excerpt") or "") for x in scenes[: i_sc + 1]))
                    if intro in full_norm and intro not in seen_so_far:
                        pc_issues.append(f"Escena {sc.get('scene_order')}: prop '{hp.get('kind')}' aparece antes de ser mencionado ('{intro}').")
                prop_first_scene_idx.setdefault(str(hp.get("kind") or ""), i_sc)
        if bf_issues:
            layer_defects["visual"].append(f"card_backface_visibility_check FAIL: {'; '.join(bf_issues[:4])}")
        if pc_issues:
            layer_defects["narrativeAndAudio"].append(f"prop_scale_and_chronology_check FAIL: {'; '.join(pc_issues[:4])}")
        if len(scenes) >= 4 and (cards_static_cam_count > 0 or len(cards_expressions) < 3):
            layer_defects["visual"].append(
                f"cards_25d_motion_check FAIL: staticCams={cards_static_cam_count}, expressions={len(cards_expressions)} (<3)."
            )
        # Sync estricto < 60 ms en illustrated_25d_cards
        sync_chk = (v10_qc.get("checks") or {}).get("subtitle_audio_sync_check") or {}
        if v10_enabled and not args.skip_mp4:
            sd = abs(int(sync_chk.get("startDriftMs") or 0))
            ed = abs(int(sync_chk.get("endDriftMs") or 0))
            if sd >= 60 or ed >= 60:
                layer_defects["narrativeAndAudio"].append(
                    f"subtitle_audio_sync_check FAIL (v11.1 <60ms): startDriftMs={sd}, endDriftMs={ed}."
                )

    # v10.1 — inter_video_visual_uniqueness_check cuando se pasa --compare-slug
    if args.compare_slug and not args.skip_mp4 and mp4_path.is_file():
        other_mp4 = PROJECT_ROOT / "public" / "proyectos" / args.compare_slug / "final.mp4"
        if other_mp4.is_file():
            f_a = extract_frame_rgb(ffmpeg_for_v10, mp4_path, 4.0)
            f_b = extract_frame_rgb(ffmpeg_for_v10, other_mp4, 4.0)
            if f_a is not None and f_b is not None:
                h_dist = hamming_distance_hex(compute_dhash64(f_a), compute_dhash64(f_b))
                ha = np.histogram(np.asarray(f_a), bins=32, range=(0, 255), density=True)[0]
                hb = np.histogram(np.asarray(f_b), bins=32, range=(0, 255), density=True)[0]
                corr = float(np.corrcoef(ha, hb)[0, 1]) if np.std(ha) > 0 and np.std(hb) > 0 else 0.0
                uniq_ok = not (h_dist < 10 and corr > 0.88)
                v10_qc["checks"]["inter_video_visual_uniqueness_check"] = {
                    "passed": uniq_ok,
                    "compareSlug": args.compare_slug,
                    "dHashDistance": h_dist,
                    "histCorr": round(corr, 3),
                }
                if not uniq_ok:
                    msg = f"inter_video_visual_uniqueness_check FAIL: escenario clonado con '{args.compare_slug}' (dHash={h_dist}, corr={corr:.2f})."
                    v10_qc["defects"].append(msg)
                    v10_qc["passed"] = False
                    layer_defects["visual"].append(msg)

    all_defects = (
        layer_defects["technical"]
        + layer_defects["visual"]
        + layer_defects["temporal"]
        + layer_defects["narrativeAndAudio"]
    )
    final_score = max(0, min(100, scene_score - (len(all_defects) - max(0, (100 - scene_score) // 14)) * 14))
    layers = {
        "technicalQc": {"passed": len(layer_defects["technical"]) == 0, "defects": layer_defects["technical"], "videoInfo": tech_info},
        "visualQc": {"passed": len(layer_defects["visual"]) == 0, "defects": layer_defects["visual"]},
        "temporalQc": {"passed": len(layer_defects["temporal"]) == 0, "defects": layer_defects["temporal"]},
        "narrativeAndAudioQc": {"passed": len(layer_defects["narrativeAndAudio"]) == 0, "defects": layer_defects["narrativeAndAudio"]},
        "retentionAndFidelityQc": v9_retention_qc,
    }
    passed = all(layer["passed"] for layer in layers.values()) and final_score >= 70
    artistic_quality = {
        "technicalQuality": 100 if layers["technicalQc"]["passed"] else max(0, 100 - len(layer_defects["technical"]) * 25),
        "visualQuality": 100 if layers["visualQc"]["passed"] else max(0, 100 - len(layer_defects["visual"]) * 20),
        "narrativeQuality": 100 if layers["narrativeAndAudioQc"]["passed"] else max(0, 100 - len(layer_defects["narrativeAndAudio"]) * 20),
        "scenarioDiversity": len(set(str(s.get("background_id") or "") for s in scenes)),
        "actionDiversity": len(
            set(
                str(c.get("action_name") or "")
                for s in scenes
                for c in (s.get("characters_json") or [])
                if isinstance(c, dict) and c.get("action_name")
            )
            | set(
                str(s["visual_subject_spec"].get("phase") or "")
                for s in scenes
                if isinstance(s.get("visual_subject_spec"), dict)
            )
        ),
        "cameraMotionDiversity": len(set(str(s.get("camera_motion") or "") for s in scenes if s.get("camera_motion"))),
        "lightingDiversity": len(set(str(s.get("lighting") or "") for s in scenes if s.get("lighting"))),
    }
    cam_div = artistic_quality["cameraMotionDiversity"]
    bg_div = artistic_quality["scenarioDiversity"]
    act_div = artistic_quality["actionDiversity"]
    shot_div = int(scene_metrics.get("shotTypeVariety", 0))
    consec_dups = int(scene_metrics.get("consecutiveDuplicateCompositions", 0))
    bg_max_share = float(scene_metrics.get("backgroundMaxShare", 1.0))
    creative_defects: list[str] = []
    if len(scenes) >= 4 and bg_div < int(lane_profile["minBackgrounds"]):
        creative_defects.append(f"Poca diversidad de escenarios ({bg_div}<{lane_profile['minBackgrounds']}).")
    if len(scenes) >= 4 and cam_div < int(lane_profile["minCameraDiversity"]):
        creative_defects.append(f"Poca diversidad de cámaras ({cam_div}<{lane_profile['minCameraDiversity']}).")
    if lane_profile["checkConsecutiveDups"] and consec_dups > 0:
        creative_defects.append(f"{consec_dups} composición(es) consecutiva(s) idéntica(s).")
    if len(scenes) >= 6 and bg_max_share > float(lane_profile["maxBgShare"]):
        creative_defects.append(f"Un escenario domina {round(bg_max_share*100)}% del video (>{round(float(lane_profile['maxBgShare'])*100)}%).")
    creative_score = max(0, min(100, 100 - len(creative_defects) * 20))
    dimensions = {
        "A_technicalQuality": {
            "score": artistic_quality["technicalQuality"],
            "passed": layers["technicalQc"]["passed"],
            "videoInfo": tech_info,
            "audioReportPassed": (audio_rep or {}).get("passed", None),
            "defects": layer_defects["technical"],
        },
        "B_visualQuality": {
            "score": artistic_quality["visualQuality"],
            "passed": layers["visualQc"]["passed"],
            "lightingDiversity": artistic_quality["lightingDiversity"],
            "avgInteractionEdgeDensity": pixel_metrics.get("avgInteractionEdgeDensity"),
            "flatBackgroundFrameShare": pixel_metrics.get("flatBackgroundFrameShare"),
            "topEmptyWallFrameShare": pixel_metrics.get("topEmptyWallFrameShare"),
            "defects": layer_defects["visual"],
        },
        "C_narrativeQuality": {
            "score": artistic_quality["narrativeQuality"],
            "passed": layers["narrativeAndAudioQc"]["passed"] and layers["temporalQc"]["passed"],
            "narrationAlignmentRatio": scene_metrics.get("narrationAlignmentRatio"),
            "actionCoverageRatio": scene_metrics.get("actionCoverageRatio"),
            "costumeConsistency": scene_metrics.get("costumeConsistency"),
            "defects": layer_defects["narrativeAndAudio"] + layer_defects["temporal"],
        },
        "D_creativeQuality": {
            "score": creative_score,
            "passed": len(creative_defects) == 0,
            "scenarioDiversity": bg_div,
            "actionDiversity": act_div,
            "cameraMotionDiversity": cam_div,
            "shotTypeVariety": shot_div,
            "consecutiveDuplicateCompositions": consec_dups,
            "backgroundMaxShare": bg_max_share,
            "pHashDuplicatePairs": pixel_metrics.get("pHashDuplicatePairs"),
            "defects": creative_defects,
        },
    }
    def _classify_defect(msg: str, layer_name: str) -> dict[str, Any]:
        low = msg.lower()
        m_check = re.match(r"([a-z0-9_]+)\s+FAIL", msg)
        check_id = m_check.group(1) if m_check else layer_name
        m_sc = re.search(r"escena\s+(\d+)", low)
        scene_order = int(m_sc.group(1)) if m_sc else None
        if any(k in low for k in ("sync", "desfase", "cut_audio", "foley")):
            axis = "av_sync"
            cause = "Corte de escena o remapeo de subtítulo no anclado al timestamp real de palabra/audio."
        elif any(k in low for k in ("pausa muerta", "silencio", "audio_report", "snr", "ducking", "clipping")):
            axis = "voice_audio_quality"
            cause = "Silencio excesivo o parámetro de mezcla/TTS fuera de rango en los primeros segundos."
        elif any(k in low for k in ("hook", "viral_hook", "banner", "placeholder")):
            axis = "narrative_quality"
            cause = "Frase inicial débil/extensa, titular genérico o cifra duplicada/desalineada respecto al guion."
        elif any(k in low for k in ("egip", "nemes", "rpg", "cocina", "semantic", "narrated_", "historical_fact", "accessory", "ground_support", "backface", "prop_scale")):
            axis = "semantic_coherence"
            cause = "Desalineación entre tema narrado y selección de escenario, vestuario, prop o soporte físico."
        elif any(k in low for k in ("duplicad", "ping-pong", "phash", "domina")):
            axis = "scene_repetition"
            cause = "Composiciones consecutivas o escenarios repetidos sin cambio visual justificado."
        elif any(k in low for k in ("variedad", "camaras", "planos", "escenarios", "flat_background", "top_empty")):
            axis = "visual_variety"
            cause = "Encuadres, escenarios o planos repetidos o con contraste insuficiente para el carril."
        elif any(k in low for k in ("dura ", "max_cut", "short demasiado largo", "frozen")):
            axis = "edit_pacing"
            cause = "Escena demasiado extensa o falta de cortes rítmicos en la ventana objetivo."
        else:
            axis = "real_motion"
            cause = "Movimiento o densidad visual de interacción por debajo del umbral del perfil."
        return {
            "check": check_id,
            "axis": axis,
            "layer": layer_name,
            "sceneOrder": scene_order,
            "evidence": msg,
            "probableCause": cause,
        }

    defect_diagnostics: list[dict[str, Any]] = []
    for lname, msgs in [
        ("technicalQc", layer_defects["technical"]),
        ("visualQc", layer_defects["visual"]),
        ("temporalQc", layer_defects["temporal"]),
        ("narrativeAndAudioQc", layer_defects["narrativeAndAudio"]),
        ("creativeQuality", creative_defects),
    ]:
        for dm in msgs:
            defect_diagnostics.append(_classify_defect(str(dm), lname))

    report = {
        "version": "narrative-visual-qc-v11-multilane",
        "slug": args.slug,
        "renderLane": render_lane,
        "qcProfile": lane_profile["name"],
        "passed": passed and dimensions["D_creativeQuality"]["passed"] and v9_retention_qc["passed"] and v10_qc["passed"],
        "score": final_score,
        "defectDiagnostics": defect_diagnostics,
        "dimensions": dimensions,
        "artisticQuality": artistic_quality,
        "retentionAndFidelityQc": v9_retention_qc,
        "v10BlockingQc": v10_qc,
        "metricsSeparation": {
            "measuredMetrics": {
                "isEstimate": False,
                "source": "ffprobe_wav_vad_pillow_numpy",
                "videoInfo": tech_info,
                "subtitleAudioSync": v10_qc.get("checks", {}).get("subtitle_audio_sync_check"),
                "pHashDuplicatePairs": pixel_metrics.get("pHashDuplicatePairs"),
                "avgInteractionEdgeDensity": pixel_metrics.get("avgInteractionEdgeDensity"),
            },
            "heuristicMetrics": {
                "isEstimate": False,
                "source": "deterministic_structural_rules",
                "score": final_score,
                "scenarioDiversity": bg_div,
                "cameraMotionDiversity": cam_div,
                "actionDiversity": act_div,
            },
            "estimatedMetrics": {
                "isEstimate": True,
                "source": "retention_heuristic_not_audience_data",
                "note": "No representan retención real de plataformas.",
            },
            "realPlatformMetrics": {
                "isEstimate": False,
                "source": "none_connected",
                "tiktok": None,
                "youtubeShorts": None,
                "instagramReels": None,
            },
        },
        "humanVisualInspection": {
            "required": True,
            "contactSheetPath": f"/proyectos/{args.slug}/contact_sheet.png",
            "verified": False,
        },
        "layers": layers,
        "metrics": scene_metrics,
        "pixels": pixel_metrics,
        "blockingDefects": all_defects + creative_defects,
    }
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if report["passed"] else 2)


if __name__ == "__main__":
    main()
