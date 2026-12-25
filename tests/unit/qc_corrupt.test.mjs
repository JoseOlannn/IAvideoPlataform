import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("qc_video.py rechaza un MP4 corrupto con código 2 y passed=false", () => {
  const slug = "qc-corrupt-test";
  const dir = path.join(process.cwd(), "public", "proyectos", slug);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  try {
    fs.writeFileSync(path.join(dir, "final.mp4"), Buffer.from("NOT_A_VALID_MP4_STREAM"));
    const res = spawnSync(
      "python",
      ["scripts/qc_video.py", "--slug", slug, "--aspect-ratio", "9:16"],
      { cwd: process.cwd(), shell: false, encoding: "utf8", windowsHide: true }
    );
    assert.equal(res.status, 2, `Esperado exit 2, recibido ${res.status}: ${res.stdout}`);
    const report = JSON.parse(fs.readFileSync(path.join(dir, "qc_report.json"), "utf8"));
    assert.equal(report.passed, false);
    assert.ok(report.scores && typeof report.scores.technical === "number", "Debe incluir 7 puntuaciones");
    assert.equal(report.scores.subtitles, 0);
    assert.ok(Array.isArray(report.defects) && report.defects.length > 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
