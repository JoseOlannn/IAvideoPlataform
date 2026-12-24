import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const SLUG = "e2e-factory-test";
const ROOT = process.cwd();
const DIR = path.join(ROOT, "public", "proyectos", SLUG);

test(
  "E2E real: edge-tts + loudnorm + SRT + Remotion MP4 + thumbnail + ffprobe QC",
  { timeout: 240_000 },
  () => {
    fs.rmSync(DIR, { recursive: true, force: true });
    fs.mkdirSync(DIR, { recursive: true });

    try {
      const scriptPath = path.join(DIR, "guion.txt");
      fs.writeFileSync(
        scriptPath,
        "Si la Tierra dejara de girar por un segundo, la inercia movería todo hacia el este.",
        "utf8"
      );

      // 1. Generar voz normalizada + timestamps + SRT
      const ttsRes = spawnSync(
        "python",
        ["scripts/generar_voz.py", "--slug", SLUG, "--text-file", scriptPath],
        { cwd: ROOT, shell: false, encoding: "utf8", windowsHide: true }
      );
      assert.equal(ttsRes.status, 0, ttsRes.stderr);
      const ttsJson = JSON.parse(ttsRes.stdout);
      assert.equal(ttsJson.normalized, true, "Debe normalizar audio con ffmpeg loudnorm");
      assert.ok(ttsJson.wordCount >= 10);
      assert.ok(fs.existsSync(path.join(DIR, "audio.mp3")));
      assert.ok(fs.existsSync(path.join(DIR, "timestamps.json")));
      assert.ok(fs.existsSync(path.join(DIR, "subtitles.srt")));

      const ts = JSON.parse(fs.readFileSync(path.join(DIR, "timestamps.json"), "utf8"));
      const scenes = [
        {
          scene_order: 0,
          start_ms: 0,
          end_ms: ts.durationMs,
          background_id: "space_lab",
          camera_motion: "zoom_in",
          transition: "fade",
          effect_id: "floating_particles",
          banner_text: "¿Y SI LA TIERRA FRENA?",
          callout_text: "1,670 KM/H",
          speech_bubble: "¡Agárrate fuerte!",
          is_approved: true,
          characters_json: [
            {
              id: "narrador",
              x: 50,
              y: 72,
              scale: 1.2,
              pose: "pointing",
              expression: "shocked",
              outfit: "casual",
              accessory: "glasses",
              speaking: true,
            },
          ],
        },
      ];
      fs.writeFileSync(path.join(DIR, "_scenes.json"), JSON.stringify(scenes), "utf8");

      // 2. Renderizar MP4 real y thumbnail.png usando Remotion CLI + pipeline_runner
      const initRes = spawnSync(
        process.execPath,
        [
          "scripts/pipeline_runner.mjs",
          "init",
          "--slug",
          SLUG,
          "--topic",
          "¿Qué pasaría si la Tierra dejara de girar?",
          "--aspect-ratio",
          "9:16",
        ],
        { cwd: ROOT, shell: false, encoding: "utf8", windowsHide: true }
      );
      assert.equal(initRes.status, 0, initRes.stderr);

      for (const stage of [
        "research",
        "script_generation",
        "storyboard",
        "scene_breakdown",
        "visual_config",
        "voice_narration",
        "subtitle_sync",
      ]) {
        const markRes = spawnSync(
          process.execPath,
          ["scripts/pipeline_runner.mjs", "mark", "--slug", SLUG, "--stage", stage, "--status", "completed"],
          { cwd: ROOT, shell: false, encoding: "utf8", windowsHide: true }
        );
        assert.equal(markRes.status, 0, markRes.stderr);
      }

      const resumeRes = spawnSync(
        process.execPath,
        ["scripts/pipeline_runner.mjs", "resume", "--slug", SLUG],
        { cwd: ROOT, shell: false, encoding: "utf8", windowsHide: true }
      );
      const qcDebug = fs.existsSync(path.join(DIR, "qc_report.json"))
        ? fs.readFileSync(path.join(DIR, "qc_report.json"), "utf8")
        : "(sin qc_report.json)";
      assert.equal(resumeRes.status, 0, `${resumeRes.stdout}\n${resumeRes.stderr}\nQC:\n${qcDebug}`);

      // 3. Validar artefactos y QC report real con ffprobe
      assert.ok(fs.existsSync(path.join(DIR, "final.mp4")));
      assert.ok(fs.existsSync(path.join(DIR, "thumbnail.png")));
      assert.ok(fs.existsSync(path.join(DIR, "publishing_package.json")));
      const qc = JSON.parse(fs.readFileSync(path.join(DIR, "qc_report.json"), "utf8"));
      assert.equal(qc.passed, true, JSON.stringify(qc.checks, null, 2));
      assert.equal(qc.ffprobe.width, 1080);
      assert.equal(qc.ffprobe.height, 1920);
      assert.equal(qc.ffprobe.fps, 30);
    } finally {
      fs.rmSync(DIR, { recursive: true, force: true });
    }
  }
);
