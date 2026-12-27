/**
 * Creative Evolution Engine — 1. Story Memory.
 * Registra historial por video y entre proyectos para evitar repetición innecesaria
 * sin penalizar la continuidad narrativa justificada (`continue_from_prev` / `action_arc_id`).
 */

import fs from "node:fs";
import path from "node:path";

const BUCKETS = [
  "actions",
  "choreographies",
  "compositions",
  "backgrounds",
  "proceduralAssets",
  "effects",
  "cameras",
  "transitions",
  "palettes",
];

function emptyBuckets() {
  /** @type {Record<string, Record<string, number>>} */
  const counts = {};
  /** @type {Record<string, string[]>} */
  const history = {};
  for (const b of BUCKETS) {
    counts[b] = {};
    history[b] = [];
  }
  return { counts, history };
}

export class StoryMemory {
  /**
   * @param {{ counts?: Record<string, Record<string, number>>, history?: Record<string, string[]>, signatures?: string[], projectsRecorded?: string[] }} [initial]
   */
  constructor(initial = {}) {
    const base = emptyBuckets();
    this.counts = base.counts;
    this.history = base.history;
    if (initial.counts) {
      for (const b of BUCKETS) {
        if (initial.counts[b]) this.counts[b] = { ...initial.counts[b] };
      }
    }
    if (initial.history) {
      for (const b of BUCKETS) {
        if (Array.isArray(initial.history[b])) this.history[b] = [...initial.history[b]];
      }
    }
    this.signatures = new Set(Array.isArray(initial.signatures) ? initial.signatures : []);
    this.projectsRecorded = Array.isArray(initial.projectsRecorded)
      ? [...initial.projectsRecorded]
      : [];
  }

  /** @param {string} bucket @param {string | null | undefined} key */
  _push(bucket, key) {
    if (!key || !this.counts[bucket]) return;
    const k = String(key);
    this.counts[bucket][k] = (this.counts[bucket][k] ?? 0) + 1;
    this.history[bucket].push(k);
  }

  /**
   * @param {Record<string, any>} scene
   * @param {{ justifiedContinuity?: boolean }} [opts]
   */
  recordScene(scene, opts = {}) {
    const justified = Boolean(opts.justifiedContinuity);
    if (!justified) {
      this._push("backgrounds", scene?.background_id);
      this._push("cameras", scene?.camera_motion);
      this._push("effects", scene?.effect_id);
      this._push("transitions", scene?.transition);
      this._push("compositions", scene?.composition_spec?.layout);
      this._push("palettes", scene?.composition_spec?.palette);
    }

    const chars = Array.isArray(scene?.characters_json) ? scene.characters_json : [];
    for (const ch of chars) {
      if (Array.isArray(ch.action_sequence) && ch.action_sequence.length > 0) {
        const choreoKey = ch.action_sequence.map((s) => s.pose).join("->");
        if (!justified) this._push("choreographies", choreoKey);
        for (const seg of ch.action_sequence) {
          this._push("actions", seg.pose);
        }
      } else if (ch.pose && !justified) {
        this._push("actions", ch.pose);
      }
    }

    const assets = Array.isArray(scene?.procedural_assets_json)
      ? scene.procedural_assets_json
      : [];
    for (const asset of assets) {
      if (!justified) {
        this._push("proceduralAssets", `${asset.category}:${asset.archetype}`);
      }
      if (asset.signature) this.signatures.add(String(asset.signature));
    }

    if (scene?.creative_signature) {
      this.signatures.add(String(scene.creative_signature));
    }
  }

  /** @param {string} slug */
  markProject(slug) {
    if (slug && !this.projectsRecorded.includes(slug)) {
      this.projectsRecorded.push(slug);
    }
  }

  /** @param {string} bucket @param {string} key */
  getUsageCount(bucket, key) {
    return this.counts[bucket]?.[String(key)] ?? 0;
  }

  /**
   * Penalización determinista combinando frecuencia global y recencia en la ventana.
   * @param {string} bucket
   * @param {string} key
   * @param {number} [windowSize]
   */
  getRecencyPenalty(bucket, key, windowSize = 6) {
    const k = String(key);
    const totalCount = this.getUsageCount(bucket, k);
    const list = this.history[bucket] ?? [];
    const recent = list.slice(Math.max(0, list.length - windowSize));
    let recentBonus = 0;
    for (let i = 0; i < recent.length; i += 1) {
      if (recent[i] === k) {
        const recencyWeight = (i + 1) / Math.max(1, recent.length);
        recentBonus += 2.2 * recencyWeight;
      }
    }
    return Number((totalCount * 1.1 + recentBonus).toFixed(3));
  }

  /** @param {string} sig */
  hasSignature(sig) {
    return this.signatures.has(String(sig));
  }

  getSummary() {
    /** @type {Record<string, number>} */
    const uniqueCounts = {};
    for (const b of BUCKETS) {
      uniqueCounts[b] = Object.keys(this.counts[b]).length;
    }
    return {
      projectsRecorded: this.projectsRecorded.length,
      uniqueCounts,
      totalSignatures: this.signatures.size,
    };
  }

  toJSON() {
    return {
      counts: this.counts,
      history: this.history,
      signatures: [...this.signatures],
      projectsRecorded: this.projectsRecorded,
    };
  }
}

export function createStoryMemory(initial = {}) {
  return new StoryMemory(initial);
}

/** @param {string} filePath */
export function loadStoryMemory(filePath) {
  if (!fs.existsSync(filePath)) return new StoryMemory();
  try {
    return new StoryMemory(JSON.parse(fs.readFileSync(filePath, "utf8")));
  } catch {
    return new StoryMemory();
  }
}

/** @param {string} filePath @param {StoryMemory} memory */
export function saveStoryMemory(filePath, memory) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(memory.toJSON(), null, 2), "utf8");
}
