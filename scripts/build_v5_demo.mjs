#!/usr/bin/env node
/**
 * Construye public/proyectos/living-engine-v5-demo/scenes.json (Motor 5.0 completo)
 * y _baseline_v4_props.json (misma narración/fondos en modo v4 para comparativa real Antes/Después).
 */
import fs from "node:fs";
import path from "node:path";
import { propagateNarrativeContinuity } from "../src/lib/storyboard/continuity.mjs";
import { runAnimationQc } from "../src/lib/validation/animationQc.mjs";

const dir = path.resolve("public/proyectos/living-engine-v5-demo");
const ts = JSON.parse(fs.readFileSync(path.join(dir, "timestamps.json"), "utf8"));
const totalMs = Math.max(12000, Number(ts.durationMs) || 24000);

// 5 escenas proporcionales a la narración real
const cuts = [
  0,
  Math.round(totalMs * 0.22),
  Math.round(totalMs * 0.38),
  Math.round(totalMs * 0.62),
  Math.round(totalMs * 0.82),
  totalMs,
];

const rawV5Scenes = [
  {
    scene_order: 0,
    start_ms: cuts[0],
    end_ms: cuts[1],
    background_id: "rancho",
    camera_motion: "tracking",
    transition: "hard_cut",
    effect_id: "none",
    shot_type: "wide",
    lighting: "neutral",
    banner_text: "CAMINAR -> CORRER",
    banner_style: "info",
    speech_bubble: null,
    props_json: [],
    is_approved: true,
    action_arc_id: "hero_run_arc",
    environment_animation: { clouds: true, vegetation: true, dynamic_lights: true, wind_strength: 1.2 },
    camera_target_id: "hero",
    characters_json: [
      {
        id: "hero",
        x: 16,
        y: 78,
        scale: 0.92,
        pose: "walking",
        expression: "neutral",
        outfit: "scientist",
        accessory: "glasses",
        age_stage: "adult",
        hair_style: "short",
        speaking: true,
        rig_mode: "v5",
        action_sequence: [
          { pose: "walking", from_ms: 0, to_ms: Math.round((cuts[1] - cuts[0]) * 0.48), move_to_x: 38, transition_frames: 6 },
          { pose: "running", from_ms: Math.round((cuts[1] - cuts[0]) * 0.48), to_ms: cuts[1] - cuts[0], move_to_x: 68, transition_frames: 6 },
        ],
      },
    ],
  },
  {
    scene_order: 1,
    start_ms: cuts[1],
    end_ms: cuts[2],
    background_id: "rancho",
    camera_motion: "tracking",
    transition: "cross_dissolve",
    effect_id: "none",
    shot_type: "medium",
    lighting: "warm",
    banner_text: "SALTO Y ATERRIZAJE",
    banner_style: "time",
    speech_bubble: null,
    props_json: [],
    is_approved: true,
    continue_from_prev: true,
    action_arc_id: "hero_run_arc",
    environment_animation: { clouds: true, vegetation: true, dynamic_lights: true, wind_strength: 1.45 },
    camera_target_id: "hero",
    characters_json: [
      {
        id: "hero",
        x: 24,
        y: 78,
        scale: 0.95,
        pose: "jumping",
        expression: "angry",
        expression_from: "neutral",
        expression_transition_frames: 8,
        outfit: "scientist",
        accessory: "glasses",
        age_stage: "adult",
        hair_style: "short",
        speaking: true,
        rig_mode: "v5",
        action_sequence: [
          { pose: "jumping", from_ms: 0, to_ms: Math.round((cuts[2] - cuts[1]) * 0.78), move_to_x: 66, jump_height: 210, transition_frames: 5 },
          { pose: "landing", from_ms: Math.round((cuts[2] - cuts[1]) * 0.78), to_ms: cuts[2] - cuts[1], move_to_x: 68, transition_frames: 5 },
        ],
      },
    ],
  },
  {
    scene_order: 2,
    start_ms: cuts[2],
    end_ms: cuts[3],
    background_id: "space_lab",
    camera_motion: "dolly_in",
    transition: "slide_left",
    effect_id: "floating_particles",
    shot_type: "medium",
    lighting: "cold",
    banner_text: "ABRIR PUERTA + AGARRAR",
    banner_style: "info",
    speech_bubble: "¡Una esfera imposible!",
    props_json: [],
    is_approved: true,
    action_arc_id: "orb_experiment_arc",
    environment_animation: { clouds: false, vegetation: false, dynamic_lights: true, wind_strength: 0.6 },
    camera_target_id: "hero",
    physics_objects_json: [
      { id: "lab_door", kind: "door", x: 74, y: 78, floor_y: 78, width: 145, height: 340, color: "#38BDF8" },
      { id: "orb", kind: "energy_orb", x: 64, y: 58, floor_y: 78, radius: 34, color: "#38BDF8", simulate: false },
    ],
    interactions_json: [
      { type: "open_door", actor_id: "hero", target_id: "lab_door", at_ms: 350, end_ms: 1700 },
      { type: "grab", actor_id: "hero", target_id: "orb", at_ms: 2100, end_ms: cuts[3] - cuts[2] },
    ],
    characters_json: [
      {
        id: "hero",
        x: 34,
        y: 78,
        scale: 0.96,
        pose: "opening_door",
        expression: "shocked",
        expression_from: "thinking",
        expression_transition_frames: 14,
        outfit: "scientist",
        accessory: "glasses",
        age_stage: "adult",
        hair_style: "short",
        speaking: true,
        rig_mode: "v5",
        action_sequence: [
          { pose: "opening_door", from_ms: 0, to_ms: 1850, move_to_x: 42, transition_frames: 7 },
          { pose: "grabbing", from_ms: 1850, to_ms: cuts[3] - cuts[2], move_to_x: 44, transition_frames: 7 },
        ],
      },
    ],
  },
  {
    scene_order: 3,
    start_ms: cuts[3],
    end_ms: cuts[4],
    background_id: "space_lab",
    camera_motion: "tracking",
    transition: "hard_cut",
    effect_id: "grid_pulse",
    shot_type: "medium",
    lighting: "dramatic",
    banner_text: "FÍSICA Y REBOTES",
    banner_style: "alert",
    speech_bubble: null,
    props_json: [],
    is_approved: true,
    continue_from_prev: true,
    action_arc_id: "orb_experiment_arc",
    environment_animation: { clouds: false, vegetation: false, dynamic_lights: true, wind_strength: 0.8 },
    camera_target_id: "orb",
    physics_objects_json: [
      { id: "orb", kind: "energy_orb", x: 36, y: 54, floor_y: 79, radius: 34, color: "#38BDF8", simulate: false },
    ],
    interactions_json: [
      { type: "throw", actor_id: "hero", target_id: "orb", at_ms: 480, origin_x: 46, origin_y: 52, vx: 330, vy: -760, gravity: 1520, restitution: 0.68, friction: 0.85 },
      { type: "character_react", actor_id: "hero", at_ms: 520, recoil_dir: -1, reaction_expression: "shocked" },
    ],
    particle_emitters_json: [
      { id: "fire_jet", type: "fire", x: 260, y: 1460, floorY: 1500, startSec: 0.6, lifetimeSec: 2.2, count: 14 },
    ],
    characters_json: [
      {
        id: "hero",
        x: 32,
        y: 78,
        scale: 0.94,
        pose: "throwing",
        expression: "shocked",
        expression_from: "proud",
        expression_transition_frames: 10,
        outfit: "scientist",
        accessory: "glasses",
        age_stage: "adult",
        hair_style: "short",
        speaking: true,
        rig_mode: "v5",
        action_sequence: [
          { pose: "throwing", from_ms: 0, to_ms: 950, move_to_x: 32, transition_frames: 5 },
          { pose: "reacting", from_ms: 950, to_ms: cuts[4] - cuts[3], move_to_x: 28, transition_frames: 7 },
        ],
      },
    ],
  },
  {
    scene_order: 4,
    start_ms: cuts[4],
    end_ms: cuts[5],
    background_id: "space_lab",
    camera_motion: "rack_focus",
    transition: "cross_dissolve",
    effect_id: "floating_particles",
    shot_type: "closeup",
    lighting: "warm",
    banner_text: "LIVING ENGINE 5.0",
    banner_style: "money",
    speech_bubble: "¡Experimento perfecto!",
    props_json: [],
    is_approved: true,
    continue_from_prev: true,
    action_arc_id: "orb_experiment_arc",
    environment_animation: { clouds: false, vegetation: false, dynamic_lights: true, wind_strength: 0.5 },
    physics_objects_json: [
      { id: "orb", kind: "energy_orb", x: 74, y: 74, floor_y: 79, radius: 34, color: "#FACC15", vx: -90, vy: -420, restitution: 0.62, friction: 0.85 },
    ],
    characters_json: [
      {
        id: "hero",
        x: 38,
        y: 78,
        scale: 1.02,
        pose: "waving",
        expression: "happy",
        expression_from: "shocked",
        expression_transition_frames: 12,
        outfit: "scientist",
        accessory: "glasses",
        age_stage: "adult",
        hair_style: "short",
        speaking: true,
        rig_mode: "v5",
        gaze_target: { x: 74, y: 66 },
      },
    ],
  },
];

const scenesV5 = propagateNarrativeContinuity(rawV5Scenes);
const qcReport = runAnimationQc({ scenes: scenesV5, captions: ts.words ?? [] });
fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenesV5, null, 2), "utf8");

const durationInFrames = Math.max(90, Math.ceil((totalMs / 1000) * 30));
const v5Props = {
  scenes: scenesV5,
  audioUrl: "/proyectos/living-engine-v5-demo/audio_mix.mp3",
  captions: ts.words ?? [],
  durationInFrames,
  aspectRatio: "9:16",
  subtitleStyle: "viral_yellow",
};
fs.writeFileSync(path.join(dir, "_render_props.json"), JSON.stringify(v5Props, null, 2), "utf8");

// Baseline v4: mismo audio, guion y locaciones pero rig v4, sin física, sin interacciones y cámara static
const scenesV4 = scenesV5.map((s) => ({
  ...s,
  camera_motion: "static",
  environment_animation: null,
  interactions_json: [],
  physics_objects_json: [],
  particle_emitters_json: [],
  characters_json: s.characters_json.map((c) => ({
    ...c,
    rig_mode: "v4",
    action_sequence: undefined,
    expression_from: undefined,
    gaze_target: undefined,
  })),
}));
const v4Props = { ...v5Props, scenes: scenesV4 };
fs.writeFileSync(path.join(dir, "_baseline_v4_props.json"), JSON.stringify(v4Props, null, 2), "utf8");

console.log(JSON.stringify({ totalMs, durationInFrames, qcReport }, null, 2));
