/**
 * IAvideoPlataform 8.0 — Speech Beat Director (12 Principios · Actuación por voz).
 * Analiza `timestamps.json` para extraer énfasis de actuación deterministas:
 * - Palabras tras pausa (> 220 ms)
 * - Cifras/datos numéricos (/\d/)
 * - Signos de exclamación o pregunta (¡!¿?)
 * - Coincidencia con palabras clave del banner
 * También genera micro-sacadas oculares (1.1–2.3 s) para evitar mirada fija robótica.
 * 100% determinista (sin Math.random), costo $0.00.
 */

function hashUnit(seedStr) {
  let h = 2166136261;
  const s = String(seedStr || "beat");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function normWord(w) {
  return String(w || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * @param {Array<{ word: string, startMs: number, endMs: number }>} words
 * @param {number} sceneStartMs
 * @param {number} sceneEndMs
 * @param {string} [bannerText]
 */
export function extractSpeechBeats(words, sceneStartMs, sceneEndMs, bannerText = "") {
  const safeWords = Array.isArray(words)
    ? words.filter((w) => w && Number.isFinite(w.startMs) && Number.isFinite(w.endMs))
    : [];
  const startMs = Number(sceneStartMs || 0);
  const endMs = Math.max(startMs + 300, Number(sceneEndMs || startMs + 2500));
  const durationMs = endMs - startMs;

  const bannerTokens = new Set(
    String(bannerText || "")
      .split(/\s+/)
      .map(normWord)
      .filter((t) => t.length >= 4)
  );

  const inScene = safeWords.filter((w) => w.endMs >= startMs && w.startMs <= endMs);
  /** @type {Array<{ offsetMs: number, durationMs: number, kind: "head_nod"|"brow_lift"|"hand_chop"|"lean_in", intensity: number, word: string }>} */
  const beats = [];

  for (let i = 0; i < inScene.length; i += 1) {
    const w = inScene[i];
    const prev = i > 0 ? inScene[i - 1] : null;
    const raw = String(w.word || "");
    const tok = normWord(raw);
    const gapMs = prev ? Math.max(0, w.startMs - prev.endMs) : 0;

    let kind = null;
    let intensity = 0;

    if (/\d/.test(raw)) {
      kind = "hand_chop";
      intensity = 0.95;
    } else if (/[¡!¿?]/.test(raw)) {
      kind = "brow_lift";
      intensity = 0.85;
    } else if (gapMs > 220) {
      kind = i % 2 === 0 ? "lean_in" : "head_nod";
      intensity = 0.78;
    } else if (tok.length >= 4 && bannerTokens.has(tok)) {
      kind = "head_nod";
      intensity = 0.88;
    } else if (i === 0 && durationMs >= 800) {
      kind = "head_nod";
      intensity = 0.65;
    }

    if (kind) {
      const offsetMs = Math.max(0, Math.round(w.startMs - startMs));
      const last = beats[beats.length - 1];
      if (!last || offsetMs - last.offsetMs >= 320) {
        beats.push({
          offsetMs,
          durationMs: Math.min(520, Math.max(240, Math.round((w.endMs - w.startMs) * 1.45))),
          kind,
          intensity,
          word: raw,
        });
      }
    }
  }

  // Fallback determinista para escenas sin palabras explícitas
  if (beats.length === 0 && durationMs >= 600) {
    beats.push({
      offsetMs: Math.round(durationMs * 0.25),
      durationMs: 360,
      kind: "head_nod",
      intensity: 0.6,
      word: "",
    });
  }

  // Micro-sacadas oculares deterministas cada 1.1 - 2.3 s
  /** @type {Array<{ offsetMs: number, gazeX: number, gazeY: number }>} */
  const saccades = [];
  let cursorMs = 0;
  let step = 0;
  while (cursorMs < durationMs) {
    const r1 = hashUnit(`${startMs}:${step}:gx`);
    const r2 = hashUnit(`${startMs}:${step}:gy`);
    const r3 = hashUnit(`${startMs}:${step}:dt`);
    saccades.push({
      offsetMs: cursorMs,
      gazeX: Number(((r1 - 0.5) * 0.34).toFixed(3)),
      gazeY: Number(((r2 - 0.5) * 0.22).toFixed(3)),
    });
    cursorMs += Math.round(1100 + r3 * 1200);
    step += 1;
  }

  return { beats, saccades };
}

function easeAnticipatePulse(u) {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.16) {
    // Anticipación leve opuesta
    return -0.22 * Math.sin((u / 0.16) * Math.PI);
  }
  if (u < 0.48) {
    // Golpe / acento con overshoot suave
    const k = (u - 0.16) / 0.32;
    return Math.sin(k * Math.PI * 0.5) * 1.14;
  }
  // Settle elástico
  const k = (u - 0.48) / 0.52;
  return 1.14 * Math.pow(1 - k, 2) * Math.cos(k * Math.PI * 0.5);
}

/**
 * Evalúa la señal de actuación en un instante local de la escena.
 * @param {{ beats?: Array<any>, saccades?: Array<any> } | null | undefined} timeline
 * @param {number} localTimeSec
 */
export function evaluateSpeechBeatAtTime(timeline, localTimeSec) {
  const result = {
    headNod: 0,
    browLift: 0,
    handChop: 0,
    leanIn: 0,
    saccadeX: 0,
    saccadeY: 0,
    blinkOnBeat: false,
  };
  if (!timeline) return result;

  const tMs = Math.max(0, Number(localTimeSec || 0) * 1000);
  const beats = Array.isArray(timeline.beats) ? timeline.beats : [];
  for (const b of beats) {
    const dt = tMs - b.offsetMs;
    if (dt >= 0 && dt <= b.durationMs) {
      const u = dt / Math.max(1, b.durationMs);
      const val = easeAnticipatePulse(u) * (b.intensity ?? 0.8);
      if (b.kind === "head_nod") result.headNod += val;
      else if (b.kind === "brow_lift") result.browLift += val;
      else if (b.kind === "hand_chop") result.handChop += val;
      else if (b.kind === "lean_in") result.leanIn += val;
      if (dt < 110 && (b.kind === "brow_lift" || b.kind === "lean_in")) {
        result.blinkOnBeat = true;
      }
    }
  }

  const saccades = Array.isArray(timeline.saccades) ? timeline.saccades : [];
  if (saccades.length > 0) {
    let active = saccades[0];
    for (const s of saccades) {
      if (s.offsetMs <= tMs) active = s;
      else break;
    }
    result.saccadeX = active.gazeX || 0;
    result.saccadeY = active.gazeY || 0;
  }

  result.headNod = Math.max(-0.4, Math.min(1.2, result.headNod));
  result.browLift = Math.max(-0.4, Math.min(1.2, result.browLift));
  result.handChop = Math.max(-0.4, Math.min(1.2, result.handChop));
  result.leanIn = Math.max(-0.3, Math.min(1.0, result.leanIn));
  return result;
}
