/**
 * Fase 7 — Audio Anti-Repetition & Sound Memory (Costo $0).
 * Registra aperturas, voces, géneros musicales, ambientes, SFX, cierres y combinaciones
 * entre proyectos para evitar monotonía sin sacrificar continuidad narrativa.
 */

import fs from "node:fs";
import path from "node:path";

/**
 * @typedef {Object} AudioMemoryEntry
 * @property {string} slug
 * @property {string} [genre]
 * @property {string} [openingType]
 * @property {string} [endingType]
 * @property {string} [voiceId]
 * @property {string} [musicGenre]
 * @property {string} [ambientBed]
 * @property {string[]} [sfxIds]
 * @property {string[]} [combinations]
 * @property {string} [timestamp]
 */

/**
 * @typedef {Object} AudioEvent
 * @property {string} sfx
 * @property {number} atMs
 * @property {boolean} [narrativeRequired]
 * @property {string} [narrativeReason]
 * @property {number} [sceneOrder]
 */

/**
 * @param {string} str
 * @returns {number}
 */
function stableHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * @param {string[]} candidates
 * @param {Record<string, number>} counts
 * @param {string | undefined} lastUsed
 * @param {string | undefined} preferredId
 * @param {string} seed
 * @returns {string}
 */
function selectBestCandidate(candidates, counts, lastUsed, preferredId, seed) {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return preferredId || "";
  }
  const scored = candidates.map((id) => {
    const usage = counts[id] || 0;
    const isLast = lastUsed && id === lastUsed ? 2.5 : 0;
    const preferBonus = preferredId && id === preferredId ? -0.45 : 0;
    const tieBreak = (stableHash(`${seed}:${id}`) % 100) / 10000;
    return { id, score: usage + isLast + preferBonus + tieBreak };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored[0].id;
}

export class AudioMemory {
  /**
   * @param {string | null} [filePath]
   */
  constructor(filePath = null) {
    this.filePath = filePath;
    /** @type {AudioMemoryEntry[]} */
    this.entries = [];
    if (filePath && fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (Array.isArray(parsed.entries)) {
          this.entries = parsed.entries;
        }
      } catch {
        this.entries = [];
      }
    }
  }

  /**
   * @param {AudioMemoryEntry} entry
   * @returns {AudioMemoryEntry}
   */
  recordProject(entry) {
    const normalized = {
      slug: String(entry.slug || "unnamed"),
      genre: entry.genre || "general",
      openingType: entry.openingType || "",
      endingType: entry.endingType || "",
      voiceId: entry.voiceId || "",
      musicGenre: entry.musicGenre || "",
      ambientBed: entry.ambientBed || "none",
      sfxIds: Array.from(new Set(Array.isArray(entry.sfxIds) ? entry.sfxIds : [])),
      combinations: Array.from(
        new Set(
          Array.isArray(entry.combinations)
            ? entry.combinations
            : [
                `${entry.openingType || "x"}|${entry.musicGenre || "x"}|${entry.endingType || "x"}`,
                `${entry.voiceId || "x"}|${entry.musicGenre || "x"}|${entry.ambientBed || "none"}`,
              ]
        )
      ),
      timestamp: entry.timestamp || new Date().toISOString(),
    };

    const existingIdx = this.entries.findIndex((e) => e.slug === normalized.slug);
    if (existingIdx >= 0) {
      this.entries[existingIdx] = normalized;
    } else {
      this.entries.push(normalized);
    }

    if (this.filePath) {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(
        this.filePath,
        JSON.stringify(
          {
            version: "audiovisual-2.0",
            updatedAt: new Date().toISOString(),
            entries: this.entries.slice(-80),
          },
          null,
          2
        ),
        "utf8"
      );
    }

    return normalized;
  }

  /**
   * @param {"openingType" | "endingType" | "voiceId" | "musicGenre" | "ambientBed" | "sfxIds"} bucket
   * @returns {Record<string, number>}
   */
  getCounts(bucket) {
    /** @type {Record<string, number>} */
    const counts = {};
    for (const entry of this.entries) {
      const value = entry[bucket];
      if (Array.isArray(value)) {
        for (const item of value) {
          counts[item] = (counts[item] || 0) + 1;
        }
      } else if (typeof value === "string" && value) {
        counts[value] = (counts[value] || 0) + 1;
      }
    }
    return counts;
  }

  /**
   * @param {"openingType" | "endingType" | "voiceId" | "musicGenre" | "ambientBed"} bucket
   * @returns {string | undefined}
   */
  getLastUsed(bucket) {
    for (let i = this.entries.length - 1; i >= 0; i -= 1) {
      const value = this.entries[i][bucket];
      if (typeof value === "string" && value) return value;
    }
    return undefined;
  }

  /**
   * Elige la opción menos repetida respetando continuidad narrativa si `options.narrativeRequired` es true.
   * @param {"openingType" | "endingType" | "voiceId" | "musicGenre" | "ambientBed"} bucket
   * @param {string[]} candidates
   * @param {string | undefined} [preferredId]
   * @param {{ narrativeRequired?: boolean, seed?: string }} [options]
   * @returns {string}
   */
  pickLeastUsed(bucket, candidates, preferredId = undefined, options = {}) {
    if (options.narrativeRequired && preferredId && candidates.includes(preferredId)) {
      return preferredId;
    }
    const counts = this.getCounts(bucket);
    const lastUsed = this.getLastUsed(bucket);
    return selectBestCandidate(
      candidates,
      counts,
      lastUsed,
      preferredId,
      options.seed || `${bucket}:${this.entries.length}`
    );
  }
}

/**
 * Audita una secuencia de SFX para detectar repeticiones consecutivas o spam.
 * @param {AudioEvent[]} events
 * @param {{ cooldownMs?: number }} [options]
 */
export function auditSfxSequence(events, options = {}) {
  const cooldownMs = Number(options.cooldownMs ?? 2400);
  const sorted = [...(Array.isArray(events) ? events : [])].sort(
    (a, b) => Number(a.atMs || 0) - Number(b.atMs || 0)
  );

  /** @type {Array<{ type: string, sfx: string, atMs: number, previousAtMs?: number, sceneOrder?: number }>} */
  const violations = [];
  /** @type {Record<string, number>} */
  const freq = {};
  /** @type {Record<string, number>} */
  const lastAt = {};
  let consecutiveRepeats = 0;

  for (let i = 0; i < sorted.length; i += 1) {
    const ev = sorted[i];
    const sfx = String(ev.sfx || "").trim().toLowerCase();
    if (!sfx) continue;
    const atMs = Number(ev.atMs || 0);
    freq[sfx] = (freq[sfx] || 0) + 1;

    if (!ev.narrativeRequired) {
      if (i > 0) {
        const prev = sorted[i - 1];
        const prevSfx = String(prev.sfx || "").trim().toLowerCase();
        if (prevSfx === sfx) {
          consecutiveRepeats += 1;
          violations.push({
            type: "consecutive_duplicate_sfx",
            sfx,
            atMs,
            previousAtMs: Number(prev.atMs || 0),
            sceneOrder: ev.sceneOrder,
          });
        }
      }
      if (lastAt[sfx] !== undefined && atMs - lastAt[sfx] < cooldownMs) {
        violations.push({
          type: "cooldown_violation",
          sfx,
          atMs,
          previousAtMs: lastAt[sfx],
          sceneOrder: ev.sceneOrder,
        });
      }
    }
    lastAt[sfx] = atMs;
  }

  const totalCount = Object.values(freq).reduce((sum, n) => sum + n, 0);
  const uniqueCount = Object.keys(freq).length;
  const maxFreq = totalCount > 0 ? Math.max(...Object.values(freq)) : 0;
  const maxSharePct = totalCount > 0 ? Number(((maxFreq / totalCount) * 100).toFixed(1)) : 0;

  return {
    consecutiveRepeats,
    maxSharePct,
    uniqueCount,
    totalCount,
    diversityRatio: totalCount > 0 ? Number((uniqueCount / totalCount).toFixed(3)) : 1,
    violations,
    frequencyBySfx: freq,
  };
}

/**
 * Evalúa qué tan diferente es la identidad sonora de un plan respecto al historial previo.
 * @param {AudioMemoryEntry} plan
 * @param {AudioMemory | null | undefined} memory
 */
export function computeProjectAudioDiversity(plan, memory) {
  const entries = memory?.entries?.filter((e) => e.slug !== plan.slug) ?? [];
  if (entries.length === 0) {
    return {
      comparedProjects: 0,
      uniquenessPct: 100,
      repeatedFields: [],
      combinationNovel: true,
    };
  }

  const latest = entries[entries.length - 1];
  /** @type {string[]} */
  const repeatedFields = [];
  if (plan.openingType && latest.openingType === plan.openingType) repeatedFields.push("openingType");
  if (plan.endingType && latest.endingType === plan.endingType) repeatedFields.push("endingType");
  if (plan.voiceId && latest.voiceId === plan.voiceId) repeatedFields.push("voiceId");
  if (plan.musicGenre && latest.musicGenre === plan.musicGenre) repeatedFields.push("musicGenre");
  if (plan.ambientBed && latest.ambientBed === plan.ambientBed) repeatedFields.push("ambientBed");

  const combo = `${plan.openingType || "x"}|${plan.musicGenre || "x"}|${plan.endingType || "x"}`;
  const combinationNovel = !entries.some((e) => (e.combinations || []).includes(combo));

  const sfxSet = new Set(plan.sfxIds || []);
  let maxOverlap = 0;
  for (const prev of entries) {
    const prevSet = new Set(prev.sfxIds || []);
    const union = new Set([...sfxSet, ...prevSet]);
    let inter = 0;
    for (const id of sfxSet) {
      if (prevSet.has(id)) inter += 1;
    }
    const overlap = union.size > 0 ? inter / union.size : 0;
    if (overlap > maxOverlap) maxOverlap = overlap;
  }

  const fieldUniqueness = (5 - repeatedFields.length) / 5;
  const sfxUniqueness = 1 - maxOverlap;
  const uniquenessPct = Math.round((fieldUniqueness * 0.65 + sfxUniqueness * 0.35) * 100);

  return {
    comparedProjects: entries.length,
    uniquenessPct: Math.max(0, Math.min(100, uniquenessPct)),
    repeatedFields,
    combinationNovel,
    maxSfxJaccardOverlap: Number(maxOverlap.toFixed(3)),
  };
}
