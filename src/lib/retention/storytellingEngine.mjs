/**
 * IAvideoPlataform 9.0 — Intelligent Storytelling & Psychological Retention Engine.
 * Construye el arco narrativo completo y los 6 mecanismos psicológicos de retención:
 *   1. Open Loops (preguntas abiertas cerradas realmente antes del final, cero clickbait).
 *   2. Pattern Interrupts (variaciones motivadas para romper monotonía).
 *   3. Information Gaps (revelación progresiva de pistas).
 *   4. Visual Payoffs (recompensas visuales sincronizadas).
 *   5. Narrative Tension Curve (curva ascendente + respiro pre-clímax + pico + resolución).
 *   6. Delayed Reveal (reserva la revelación clave para el tramo final).
 */

const STOP_ES = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "a",
  "en", "con", "por", "para", "que", "qué", "y", "o", "pero", "si", "no", "es",
  "son", "fue", "era", "se", "su", "sus", "este", "esta", "estos", "estas",
  "como", "cuando", "donde", "todo", "toda", "mas", "más", "muy", "ya", "sin",
]);

function normTokens(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_ES.has(w));
}

function jaccard(a, b) {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const x of sa) {
    if (sb.has(x)) inter += 1;
  }
  return inter / new Set([...sa, ...sb]).size;
}

/**
 * Construye el arco narrativo y mecanismos psicológicos a partir del análisis de guion.
 * @param {{
 *   scriptAnalysis: ReturnType<import("./scriptAnalyzer.mjs").analyzeScriptNarrative>,
 *   genre?: string,
 *   topic?: string,
 * }} params
 */
export function buildStorytellingArc({ scriptAnalysis, genre = "ciencia", topic = "" }) {
  const beats = Array.isArray(scriptAnalysis?.beats) ? scriptAnalysis.beats : [];
  const n = Math.max(1, beats.length);
  const climaxIdx = Number(scriptAnalysis?.climax?.beatIndex ?? Math.max(0, Math.floor(n * 0.72)));
  const revealSet = new Set((scriptAnalysis?.reveals || []).map((r) => r.beatIndex));
  const tensionSet = new Set((scriptAnalysis?.tensionMoments || []).map((t) => t.beatIndex));
  const delayedRevealIdx = Math.min(n - 1, Math.max(Math.floor(n * 0.62), climaxIdx));

  const beatPlans = [];
  const openLoops = [];
  const patternInterrupts = [];
  const informationGaps = [];
  const visualPayoffs = [];
  const narrativeTensionCurve = [];

  // Open loop principal abierto en el hook y cerrado en delayedReveal/resolution
  const hookLoop = {
    id: "loop_primary",
    openedAtBeat: 0,
    questionOrPromise: scriptAnalysis?.narrativePromise?.statement || beats[0] || topic,
    closedAtBeat: delayedRevealIdx,
    isClickbait: !Boolean(scriptAnalysis?.narrativePromise?.fulfilledInEnding),
  };
  openLoops.push(hookLoop);

  let prevTokens = [];
  let flatStreak = 0;

  for (let i = 0; i < n; i += 1) {
    const text = beats[i] || "";
    const toks = normTokens(text);
    const noveltyGainScore =
      i === 0 ? 1.0 : Number(Math.max(0.15, 1 - jaccard(toks, prevTokens)).toFixed(2));
    prevTokens = toks;

    let narrativeRole = "progressive_development";
    if (i === 0) narrativeRole = "hook_impact";
    else if (i === 1 && n >= 4) narrativeRole = "conflict_escalation";
    else if (i === n - 1) narrativeRole = "payoff_resolution";
    else if (i === climaxIdx || i === delayedRevealIdx) narrativeRole = "climax";
    else if (revealSet.has(i)) narrativeRole = "partial_reveal";
    else if (tensionSet.has(i)) narrativeRole = "conflict_escalation";

    // Curva de tensión narrativa con respiro sutil antes del clímax
    let tension = 0.45;
    if (i === 0) tension = 0.78;
    else if (i === n - 1) tension = 0.56;
    else if (i === climaxIdx) tension = 0.96;
    else if (i === climaxIdx - 1 && n >= 5) tension = 0.58; // respiro pre-clímax
    else {
      const prog = i / Math.max(1, n - 1);
      tension = Number(Math.min(0.9, 0.48 + prog * 0.36 + (tensionSet.has(i) ? 0.1 : 0)).toFixed(2));
    }
    narrativeTensionCurve.push(tension);

    // Abrir loop secundario si aparece otra pregunta o misterio en el desarrollo
    if (i > 0 && i < n - 1 && /[¿?]/.test(text)) {
      openLoops.push({
        id: `loop_${i}`,
        openedAtBeat: i,
        questionOrPromise: text,
        closedAtBeat: Math.min(n - 1, i + 1),
        isClickbait: false,
      });
    }

    // Information gaps (progresión gradual)
    if (i < delayedRevealIdx && (revealSet.has(i) || i === 0 || i === 1)) {
      informationGaps.push({
        beatIndex: i,
        stage: i === 0 ? "tease" : revealSet.has(i) ? "partial_clue" : "escalating_clue",
        withholdsUntilBeat: delayedRevealIdx,
      });
    }

    // Visual payoffs en revelaciones, clímax y resolución
    let visualPayoff = null;
    if (i === delayedRevealIdx || i === climaxIdx || (revealSet.has(i) && i > 0)) {
      visualPayoff = {
        beatIndex: i,
        kind: i === delayedRevealIdx ? "main_reveal_payoff" : "partial_payoff",
        triggersCloseup: true,
        triggersKineticAccent: true,
        triggersRevealSfx: i === delayedRevealIdx || i === climaxIdx,
      };
      visualPayoffs.push(visualPayoff);
    }

    // Pattern interrupts justificados (nunca aleatorios)
    let patternInterrupt = null;
    if (i > 0 && Math.abs(tension - narrativeTensionCurve[i - 1]) < 0.08) {
      flatStreak += 1;
    } else {
      flatStreak = 0;
    }
    if (i === climaxIdx) {
      patternInterrupt = { beatIndex: i, interruptType: "sonic_drop", reason: "Pico de clímax" };
    } else if (revealSet.has(i) && i > 0) {
      patternInterrupt = { beatIndex: i, interruptType: "closeup_reaction", reason: "Revelación narrativa" };
    } else if (flatStreak >= 2 || (i > 0 && i % 3 === 0 && i < n - 1)) {
      const type =
        i % 2 === 0 ? "camera_shift" : genre === "comedia" ? "kinetic_accent" : "lighting_shift";
      patternInterrupt = {
        beatIndex: i,
        interruptType: type,
        reason: flatStreak >= 2 ? "Rompe monotonía narrativa" : "Cambio progresivo de energía",
      };
      flatStreak = 0;
    }
    if (patternInterrupt) patternInterrupts.push(patternInterrupt);

    const openLoopState =
      i === 0
        ? "opened"
        : i === delayedRevealIdx || i === n - 1
          ? "closed"
          : i < delayedRevealIdx
            ? "active"
            : "resolved";

    beatPlans.push({
      beatIndex: i,
      narrativeRole,
      tensionLevel: tension,
      noveltyGainScore,
      openLoopState,
      isDelayedReveal: i === delayedRevealIdx,
      patternInterrupt,
      visualPayoff,
      emotionalIntent:
        i === 0
          ? scriptAnalysis?.primaryHook?.first5SecondsPlan?.windows?.[0]?.emotion || "curiosidad"
          : i === climaxIdx
            ? "sorpresa"
            : i === n - 1
              ? "cierre"
              : tension >= 0.72
                ? "tension"
                : "interes",
    });
  }

  return {
    version: "storytelling-arc-9.0",
    genre,
    hookStrategy: scriptAnalysis?.primaryHook?.strategyId || "curiosity_hook",
    beatCount: n,
    delayedReveal: {
      beatIndex: delayedRevealIdx,
      statement: beats[delayedRevealIdx] || "",
    },
    openLoops,
    patternInterrupts,
    informationGaps,
    visualPayoffs,
    narrativeTensionCurve,
    beatPlans,
    hasProgressiveTension:
      Math.max(...narrativeTensionCurve) >= 0.85 &&
      new Set(narrativeTensionCurve.map((v) => Math.round(v * 10))).size >= 2,
  };
}

/**
 * Inyecta `retention_meta` en cada escena generada y aplica ajustes motivados de narrativa/luz/overlay.
 * @param {Array<Record<string, any>>} scenes
 * @param {ReturnType<typeof buildStorytellingArc>} storytellingArc
 * @param {ReturnType<import("./scriptAnalyzer.mjs").analyzeScriptNarrative>} scriptAnalysis
 */
export function enrichScenesWithStorytelling(scenes, storytellingArc, scriptAnalysis) {
  if (!Array.isArray(scenes) || scenes.length === 0) return [];
  const hookStrategy =
    scriptAnalysis?.primaryHook?.strategyId ||
    storytellingArc?.hookStrategy ||
    "curiosity_hook";
  const hookBanner = scriptAnalysis?.primaryHook?.hookBanner || null;
  const plans = storytellingArc?.beatPlans || [];
  const total = scenes.length;

  return scenes.map((sc, idx) => {
    const startMs = Number(sc.start_ms || 0);
    const isHookWindow = startMs < 5000 && idx <= 2;
    const planIdx = Math.min(
      Math.max(0, plans.length - 1),
      Math.floor((idx / Math.max(1, total)) * plans.length)
    );
    const bp = plans[planIdx] || {
      narrativeRole: idx === 0 ? "hook_impact" : idx === total - 1 ? "payoff_resolution" : "progressive_development",
      tensionLevel: idx === 0 ? 0.78 : 0.62,
      noveltyGainScore: 0.8,
      openLoopState: idx === 0 ? "opened" : idx === total - 1 ? "closed" : "active",
      patternInterrupt: null,
      visualPayoff: null,
      emotionalIntent: "curiosidad",
      isDelayedReveal: idx === total - 2,
    };

    const role =
      idx === 0
        ? "hook_impact"
        : startMs < 3200
          ? "hook_conflict"
          : startMs < 5000 && idx <= 2
            ? "hook_promise"
            : idx === total - 1
              ? "payoff_resolution"
              : bp.narrativeRole;

    const updated = {
      ...sc,
      banner_text:
        idx === 0 && hookBanner && String(sc.banner_text || "").length > 0
          ? hookBanner
          : sc.banner_text,
      narrative_goal: `${role} (tensión ${Math.round(bp.tensionLevel * 100)}%): ${sc.narrative_goal || sc.narration_excerpt || ""}`.slice(0, 180),
      retention_meta: {
        hookStrategy,
        isHookWindow,
        narrativeRole: role,
        tensionLevel: bp.tensionLevel,
        openLoopState: bp.openLoopState,
        patternInterrupt: bp.patternInterrupt ? bp.patternInterrupt.interruptType : null,
        visualPayoff: Boolean(bp.visualPayoff),
        isDelayedReveal: Boolean(bp.isDelayedReveal),
        informationGain: bp.noveltyGainScore,
        emotionalIntent: bp.emotionalIntent,
      },
    };

    // Ajustes narrativamente justificados (sin ruido aleatorio)
    if (bp.patternInterrupt?.interruptType === "lighting_shift" && role !== "hook_impact") {
      updated.lighting = sc.lighting === "cold" ? "dramatic" : sc.lighting === "golden_hour" ? "warm_torch" : sc.lighting;
    }
    if (bp.visualPayoff?.triggersKineticAccent && !updated.kinetic_overlay) {
      updated.kinetic_overlay = {
        impact_burst: role === "climax",
        speed_lines: role === "climax",
      };
    }
    return updated;
  });
}
