import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const PYTHON_BIN = process.platform === "win32" ? "python" : "python3";

function runQcWithFixture(slug, files) {
  const dir = path.join(ROOT, "public", "proyectos", slug);
  fs.mkdirSync(dir, { recursive: true });
  try {
    for (const [name, content] of Object.entries(files)) {
      fs.writeFileSync(
        path.join(dir, name),
        typeof content === "string" ? content : JSON.stringify(content, null, 2),
        "utf8"
      );
    }
    const res = spawnSync(
      PYTHON_BIN,
      ["scripts/qc_narrative_visual.py", "--slug", slug, "--skip-mp4", "--enforce-v10"],
      { cwd: ROOT, encoding: "utf8", windowsHide: true }
    );
    const reportPath = path.join(dir, "narrative_visual_qc.json");
    const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, "utf8")) : null;
    return { status: res.status, stdout: res.stdout, stderr: res.stderr, report };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("qc_narrative_visual.py extract_numbers parses 1.3M, 28 800, 28.800 and -18 °C cleanly", () => {
  const py = [
    "import sys, json",
    "sys.path.insert(0, 'scripts')",
    "import qc_narrative_visual as q",
    "out = {",
    "  'm': q.extract_numbers('1.3M SEMILLAS'),",
    "  'space_k': q.extract_numbers('28 800 LATIDOS/HORA'),",
    "  'dot_k': q.extract_numbers('late 28.800 veces por hora'),",
    "  'temp': q.extract_numbers('-18 °C'),",
    "  'dec': q.extract_numbers('0.3 segundos'),",
    "}",
    "print(json.dumps(out))",
  ].join("\n");
  const res = spawnSync(PYTHON_BIN, ["-c", py], { cwd: ROOT, encoding: "utf8", windowsHide: true });
  assert.equal(res.status, 0, res.stderr);
  const parsed = JSON.parse(res.stdout);
  assert.deepEqual(parsed.m, [1.3]);
  assert.deepEqual(parsed.space_k, [28800]);
  assert.deepEqual(parsed.dot_k, [28800]);
  assert.deepEqual(parsed.temp, [18]);
  assert.deepEqual(parsed.dec, [0.3]);
});

test("qc_narrative_visual.py blocks Egypt fallback on non-Egypt history across lanes (exit 2)", () => {
  const { status, report } = runQcWithFixture("_tmp_qc_multilane_egypt_leak", {
    "project_config.json": { genre: "historia", topic: "La imprenta de Gutenberg en Alemania" },
    "script.txt": "En 1440 Gutenberg creó los tipos móviles que cambiaron Europa para siempre.",
    "scenes.json": [
      {
        scene_order: 1,
        start_ms: 0,
        end_ms: 1500,
        render_lane: "clean_3d",
        background_id: "stage3d_egypt_pyramid_site",
        shot_type: "wide",
        camera_motion: "dolly_in",
        banner_text: "IMPRENTA EN 1440",
        narration_excerpt: "En 1440 Gutenberg creó los tipos móviles.",
        characters_json: [{ id: "hemiunu", x: 50, outfit: "egyptian_architect", hair_style: "nemes", rig_type: "modular_forge_3d", action_name: "point_explain", hand_contact_verified: true }],
      },
      {
        scene_order: 2,
        start_ms: 1500,
        end_ms: 3500,
        render_lane: "clean_3d",
        background_id: "stage3d_world_city",
        shot_type: "medium",
        camera_motion: "pan_right",
        banner_text: "CAMBIO EN EUROPA",
        narration_excerpt: "Que cambiaron Europa para siempre.",
        characters_json: [{ id: "elena_cronista", x: 48, outfit: "suit", hair_style: "bun", rig_type: "modular_forge_3d", action_name: "converse", hand_contact_verified: true }],
      },
    ],
  });
  assert.equal(status, 2);
  assert.equal(report.renderLane, "clean_3d");
  assert.equal(report.qcProfile, "clean_3d_strict");
  assert.equal(report.v10BlockingQc.checks.accessory_temporal_consistency_check.passed, false);
});

test("qc_narrative_visual.py enforces progressive_3d identity lock & stage progression (exit 2 vs exit 0)", () => {
  const bad = runQcWithFixture("_tmp_qc_multilane_prog_bad", {
    "project_config.json": { genre: "educativo", topic: "Barco pesquero en puerto" },
    "script.txt": "Este barco cambia en 6 capas sin mover la cámara ni el casco.",
    "scenes.json": [0, 1, 2].map((i) => ({
      scene_order: i + 1,
      start_ms: i * 1500,
      end_ms: (i + 1) * 1500,
      render_lane: "progressive_3d",
      background_id: "progressive_harbor",
      shot_type: "wide",
      camera_motion: "static",
      banner_text: `ETAPA ${i + 1}`,
      narration_excerpt: `Capa ${i + 1} del barco.`,
      progressive_spec: { sceneIdentityHash: `hash_${i}`, stageIndex: i },
      characters_json: [],
    })),
  });
  assert.equal(bad.status, 2);
  assert.equal(bad.report.renderLane, "progressive_3d");
  assert.equal(bad.report.qcProfile, "progressive_3d_identity_locked");
  const badJoined = JSON.stringify(bad.report);
  assert.ok(badJoined.includes("progressive_identity_lock_check"));
  assert.ok(badJoined.includes("progressive_stage_progression_check"));

  const ok = runQcWithFixture("_tmp_qc_multilane_prog_ok", {
    "project_config.json": { genre: "educativo", topic: "Barco pesquero en puerto" },
    "script.txt": "Este barco cambia en 6 capas sin mover la cámara.",
    "scenes.json": [0, 1, 2, 3, 4, 5].map((i) => ({
      scene_order: i + 1,
      start_ms: i * 1500,
      end_ms: (i + 1) * 1500,
      render_lane: "progressive_3d",
      background_id: "progressive_harbor",
      shot_type: "wide",
      camera_motion: "static",
      banner_text: `CAPA ${i + 1}`,
      narration_excerpt: `Mejora ${i + 1} del barco.`,
      progressive_spec: { sceneIdentityHash: "locked_abc123", stageIndex: i },
      characters_json: [],
    })),
  });
  assert.equal(ok.status, 0, JSON.stringify(ok.report?.blockingDefects));
  assert.equal(ok.report.renderLane, "progressive_3d");
  assert.equal(ok.report.passed, true);
});

test("qc_narrative_visual.py illustrated_25d_cards blocks backface camera and emits lane profile", () => {
  const bad = runQcWithFixture("_tmp_qc_multilane_cards_bad", {
    "project_config.json": { genre: "historia", topic: "Error del pegamento Post-it" },
    "script.txt": "Un error creó 50 mil millones de notas amarillas.",
    "scenes.json": [
      {
        scene_order: 1,
        start_ms: 0,
        end_ms: 1500,
        render_lane: "illustrated_25d_cards",
        background_id: "world_cards25d_lab",
        shot_type: "medium",
        camera_motion: "push_in_lento",
        banner_text: "ERROR DE 50B",
        narration_excerpt: "Un error creó 50 mil millones de notas.",
        characters_json: [{ id: "spencer", x: 50, y: 72, z_depth: 0.2, speaking: true }],
        cards_25d_spec: {
          worldKind: "lab",
          camera: { fromPos: [0, 1.5, -1.0], toPos: [0, 1.5, -1.0], fromLook: [0, 1.2, 0], toLook: [0, 1.2, 0] },
          characters: [{ id: "spencer", role: "inventor", x: 0, z: 0.2, expression: "neutral" }],
        },
      },
      {
        scene_order: 2,
        start_ms: 1500,
        end_ms: 3500,
        render_lane: "illustrated_25d_cards",
        background_id: "world_cards25d_office",
        shot_type: "wide",
        camera_motion: "dolly_out",
        banner_text: "OFICINA SECRETA",
        narration_excerpt: "Notas amarillas.",
        characters_json: [{ id: "spencer", x: 50, y: 72, z_depth: 0.2, speaking: true }],
        cards_25d_spec: {
          worldKind: "office",
          camera: { fromPos: [0, 1.5, 5.2], toPos: [0, 1.5, 4.9], fromLook: [0, 1.2, 0], toLook: [0, 1.2, 0] },
          characters: [{ id: "spencer", role: "inventor", x: 0, z: 0.2, expression: "happy" }],
        },
      },
    ],
  });
  assert.equal(bad.status, 2);
  assert.equal(bad.report.renderLane, "illustrated_25d_cards");
  assert.equal(bad.report.qcProfile, "illustrated_25d_cards_narrative");
  assert.ok(JSON.stringify(bad.report).includes("card_backface_visibility_check"));
  assert.ok(Array.isArray(bad.report.defectDiagnostics) && bad.report.defectDiagnostics.length > 0);
  for (const diag of bad.report.defectDiagnostics) {
    assert.ok(diag.check && diag.axis && diag.evidence && diag.probableCause);
  }
});
