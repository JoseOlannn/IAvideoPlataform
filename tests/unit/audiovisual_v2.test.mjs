import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  AudioMemory,
  auditSfxSequence,
  computeProjectAudioDiversity,
} from "../../src/lib/audiovisual/audioMemory.mjs";
import { buildAudioTimeline } from "../../src/lib/audiovisual/audioStorytelling.mjs";
import { ENDING_IDS, planEnding } from "../../src/lib/audiovisual/endingDirector.mjs";
import { OPENING_IDS, planOpening } from "../../src/lib/audiovisual/openingDirector.mjs";
import {
  EMOTION_PROFILES,
  HONEST_EDGE_TTS_LIMITATION,
  planVoicePerformance,
  SPANISH_VOICE_CATALOG,
} from "../../src/lib/audiovisual/voiceDirector.mjs";
import { normalizeVisualStyle, VISUAL_STYLES } from "../../src/lib/command-center/core.mjs";

test("OpeningDirector ofrece 8 arquetipos distintos y evita repetir con AudioMemory", () => {
  assert.equal(OPENING_IDS.length, 8);
  const mem = new AudioMemory();
  const o1 = planOpening({ genre: "ciencia", topic: "Sonido levitando objetos", memory: mem });
  assert.equal(o1.skipTitleCard, true);
  assert.equal(o1.avoidInstitutionalIntro, true);
  assert.equal(o1.frame0Impact.atMs, 0);
  mem.recordProject({ slug: "v1", openingType: o1.type, musicGenre: "ciencia" });

  const o2 = planOpening({ genre: "ciencia", topic: "Otro experimento de ondas", memory: mem });
  assert.notEqual(o2.type, o1.type);
});

test("VoiceDirector expone catálogo español real, lock de voz y nota honesta de Edge TTS", () => {
  assert.ok(SPANISH_VOICE_CATALOG.length >= 14);
  assert.equal(Object.keys(EMOTION_PROFILES).length, 8);
  assert.match(HONEST_EDGE_TTS_LIMITATION, /mstts:express-as/i);

  const mem = new AudioMemory();
  const vp1 = planVoicePerformance({ genre: "documental", genderPreference: "male", memory: mem });
  assert.equal(vp1.gender, "male");
  assert.equal(vp1.voiceLocked, true);
  assert.equal(vp1.capabilities.supportsNativeSsmlEmotion, false);
  mem.recordProject({ slug: "d1", voiceId: vp1.voiceId, musicGenre: "documental" });

  const vp2 = planVoicePerformance({ genre: "terror", genderPreference: "female", memory: mem });
  assert.equal(vp2.gender, "female");
  assert.notEqual(vp2.voiceId, vp1.voiceId);
});

test("EndingDirector cubre 6 cierres contextuales y varía según AudioMemory", () => {
  assert.equal(ENDING_IDS.length, 6);
  const mem = new AudioMemory();
  const e1 = planEnding({ genre: "misterio", topic: "Estación eco", memory: mem });
  mem.recordProject({ slug: "m1", endingType: e1.type, musicGenre: "misterio" });
  const e2 = planEnding({ genre: "misterio", topic: "Túnel oculto", memory: mem });
  assert.notEqual(e2.type, e1.type);
});

test("AudioMemory audita repeticiones consecutivas y respeta narrativeRequired", () => {
  const badAudit = auditSfxSequence([
    { sfx: "whoosh", atMs: 100 },
    { sfx: "whoosh", atMs: 900 },
  ]);
  assert.equal(badAudit.consecutiveRepeats, 1);
  assert.ok(badAudit.violations.length >= 1);

  const allowedAudit = auditSfxSequence([
    { sfx: "heartbeat", atMs: 100, narrativeRequired: true },
    { sfx: "heartbeat", atMs: 900, narrativeRequired: true },
  ]);
  assert.equal(allowedAudit.consecutiveRepeats, 0);

  const tmpFile = path.join(os.tmpdir(), `iav_audio_mem_${Date.now()}.json`);
  try {
    const mem = new AudioMemory(tmpFile);
    mem.recordProject({
      slug: "p1",
      openingType: "cold_open",
      endingType: "final_revelation",
      voiceId: "es-MX-JorgeNeural",
      musicGenre: "ciencia",
      ambientBed: "laboratorio",
      sfxIds: ["sonar_pulse", "crystal_ping"],
    });
    const div = computeProjectAudioDiversity(
      {
        slug: "p2",
        openingType: "mystery_tease",
        endingType: "cliffhanger_suspense",
        voiceId: "es-MX-DaliaNeural",
        musicGenre: "terror",
        ambientBed: "estacion_abandonada",
        sfxIds: ["metal_creak", "distant_whisper"],
      },
      mem
    );
    assert.equal(div.uniquenessPct, 100);
    assert.equal(div.combinationNovel, true);
    assert.equal(fs.existsSync(tmpFile), true);
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});

test("AudioStorytelling construye curva musical dinámica y SFX estéreo sin spam consecutivo", () => {
  const scenes = [
    { scene_order: 1, start_ms: 0, end_ms: 3000, background_id: "lab", banner_text: "ONDA ESTACIONARIA", camera_motion: "push_in_lento", characters_json: [{ x: 25, pose: "pointing", expression: "curious" }] },
    { scene_order: 2, start_ms: 3000, end_ms: 6000, background_id: "lab", banner_text: "DESCUBRE EL NODO", camera_motion: "zoom_in", characters_json: [{ x: 75, pose: "thinking", expression: "shocked" }] },
    { scene_order: 3, start_ms: 6000, end_ms: 11000, background_id: "lab", banner_text: "PRESIÓN ACÚSTICA", camera_motion: "orbit_drift", characters_json: [{ x: 50, pose: "hands_up", expression: "happy" }] },
    { scene_order: 4, start_ms: 11000, end_ms: 13200, background_id: "lab", banner_text: "MÁXIMA RESONANCIA", camera_motion: "zoom_in", characters_json: [{ x: 60, pose: "pointing", expression: "shocked" }] },
    { scene_order: 5, start_ms: 13200, end_ms: 15000, background_id: "lab", banner_text: "LEVITACIÓN REAL", camera_motion: "dolly_out", characters_json: [{ x: 40, pose: "idle", expression: "proud" }] },
  ];
  const opening = planOpening({ genre: "ciencia", preferredOpening: "visual_experiment" });
  const ending = planEnding({ genre: "ciencia", preferredEnding: "final_revelation" });
  const voice = planVoicePerformance({ genre: "ciencia", preferredVoice: "es-ES-AlvaroNeural" });
  const tl = buildAudioTimeline({
    slug: "test-av2",
    scenes,
    openingPlan: opening,
    endingPlan: ending,
    voicePlan: voice,
    genre: "ciencia",
    ambientBed: "laboratorio",
  });

  assert.equal(tl.disableAutoTransitionWhoosh, true);
  assert.equal(tl.disableAutoBannerHit, true);
  assert.equal(tl.sfxAudit.consecutiveRepeats, 0);
  const discoveryPoint = tl.musicCurve.find((p) => p.section === "discovery");
  const climaxPoint = tl.musicCurve.find((p) => p.section === "climax");
  assert.ok(discoveryPoint && discoveryPoint.intensity < 0.4);
  assert.ok(climaxPoint && climaxPoint.intensity > 0.9);
  assert.ok(tl.sfxEvents.some((e) => Math.abs(e.pan) > 0.05));
});

test("audio_engine.py sintetiza 9 géneros musicales distintos y 12 categorías SFX estéreo", () => {
  const py = `
import json, sys
sys.path.insert(0, "scripts")
import audio_engine as ae
import numpy as np

assert len(ae.MUSIC_GENRES) == 9, len(ae.MUSIC_GENRES)
assert len(ae.SFX_CATEGORIES) == 12, len(ae.SFX_CATEGORIES)

sigs = {}
for g in ae.MUSIC_GENRES:
    st, d = ae.synth_music_bed(ae.SAMPLE_RATE * 4, g)
    assert st.shape == (ae.SAMPLE_RATE * 4, 2)
    assert float(np.max(np.abs(st))) > 0.05
    sigs[g] = round(float(np.mean(np.abs(np.fft.rfft(st[:, 0])))), 3)

# Verificar que los 9 géneros NO tienen la misma firma espectral
assert len(set(sigs.values())) >= 7, sigs

# Verificar 1 SFX real por cada una de las 12 categorías + paneo estéreo
for cat, items in ae.SFX_CATEGORIES.items():
    s_left = ae.synth_sfx(items[0], pan=-0.8, pitch_factor=0.95)
    s_right = ae.synth_sfx(items[0], pan=0.8, pitch_factor=1.08)
    assert s_left.ndim == 2 and s_left.shape[1] == 2
    assert float(np.max(np.abs(s_left))) > 0.01
    if items[0] not in ("whoosh", "jet_flyby"):
        assert float(np.mean(np.abs(s_left[:, 0]))) > float(np.mean(np.abs(s_left[:, 1]))), cat
        assert float(np.mean(np.abs(s_right[:, 1]))) > float(np.mean(np.abs(s_right[:, 0]))), cat

print(json.dumps({"genres": len(ae.MUSIC_GENRES), "categories": len(ae.SFX_CATEGORIES), "uniqueSpectra": len(set(sigs.values()))}))
`;
  const res = spawnSync("python", ["-c", py], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  const parsed = JSON.parse(res.stdout.trim());
  assert.equal(parsed.genres, 9);
  assert.equal(parsed.categories, 12);
  assert.ok(parsed.uniqueSpectra >= 7);
});

test("Command Center 6.0 incluye los 10 nuevos estilos de animación en código", () => {
  const expected = [
    "soft-clay-3d",
    "flat-cartoon",
    "blueprint",
    "riso-print",
    "pixel-16bit",
    "ink-silhouette",
    "rubber-hose",
    "ascii",
    "cardboard-cutout",
    "low-poly-90s",
  ];
  for (const id of expected) {
    assert.ok(VISUAL_STYLES[id], `Falta estilo ${id}`);
  }
  assert.equal(normalizeVisualStyle("soft_clay_3d"), "soft-clay-3d");
  assert.equal(normalizeVisualStyle("low_poly_90s"), "low-poly-90s");
  assert.equal(normalizeVisualStyle("cianotipo"), "blueprint");
  assert.equal(normalizeVisualStyle("risografia"), "riso-print");
});
