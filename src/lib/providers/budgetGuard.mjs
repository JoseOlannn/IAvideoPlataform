/**
 * P2 — BudgetGuard & Deterministic Provider Cache (Costo $0 por defecto).
 * Bloquea llamadas a APIs externas de pago cuando exceden `maxBudgetUsd` o falta API key,
 * cachea respuestas por SHA-256 (`cacheHit: true` -> $0.00) y registra costos reales en disco.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * @typedef {Object} CostLedgerEntry
 * @property {string} stage
 * @property {string} provider
 * @property {number} units
 * @property {number} unitCostUsd
 * @property {number} totalUsd
 * @property {boolean} cacheHit
 * @property {string} [cacheKey]
 * @property {string} at
 */

/**
 * @param {string} provider
 * @param {unknown} payload
 * @returns {string}
 */
export function computeProviderCacheKey(provider, payload) {
  return crypto
    .createHash("sha256")
    .update(`${provider}:${JSON.stringify(payload ?? {})}`)
    .digest("hex");
}

export class BudgetGuard {
  /**
   * @param {{
   *   slug: string,
   *   maxBudgetUsd?: number,
   *   costsPath?: string | null,
   *   cacheDir?: string | null,
   * }} options
   */
  constructor(options) {
    this.slug = String(options.slug || "unnamed");
    this.maxBudgetUsd = Math.max(0, Number(options.maxBudgetUsd ?? 0));
    this.costsPath = options.costsPath || null;
    this.cacheDir = options.cacheDir || null;
    /** @type {CostLedgerEntry[]} */
    this.entries = [];
    this.spentUsd = 0;

    if (this.costsPath && fs.existsSync(this.costsPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.costsPath, "utf8"));
        if (Array.isArray(parsed.entries)) {
          this.entries = parsed.entries;
          this.spentUsd = Number(
            this.entries.reduce((acc, e) => acc + Number(e.totalUsd || 0), 0).toFixed(6)
          );
        }
      } catch {
        this.entries = [];
        this.spentUsd = 0;
      }
    }
  }

  /**
   * Consulta si existe resultado cacheado por SHA-256.
   * @param {string} cacheKey
   * @returns {string | null}
   */
  getCachedPath(cacheKey) {
    if (!this.cacheDir) return null;
    const candidate = path.join(this.cacheDir, `${cacheKey}.json`);
    return fs.existsSync(candidate) ? candidate : null;
  }

  /**
   * Guarda un artefacto de proveedor en caché local determinista.
   * @param {string} cacheKey
   * @param {Record<string, any>} data
   * @returns {string | null}
   */
  saveCached(cacheKey, data) {
    if (!this.cacheDir) return null;
    fs.mkdirSync(this.cacheDir, { recursive: true });
    const target = path.join(this.cacheDir, `${cacheKey}.json`);
    fs.writeFileSync(
      target,
      JSON.stringify({ ...data, cacheKey, savedAt: new Date().toISOString() }, null, 2),
      "utf8"
    );
    return target;
  }

  /**
   * Autoriza o bloquea un gasto estimado antes de invocar un proveedor externo.
   * @param {{ provider: string, estimatedCostUsd: number, cacheKey?: string }} params
   */
  checkSpend({ provider, estimatedCostUsd, cacheKey }) {
    if (cacheKey && this.getCachedPath(cacheKey)) {
      return {
        allowed: true,
        cacheHit: true,
        fallbackToLocal: false,
        estimatedCostUsd: 0,
        reason: "cache_hit",
      };
    }
    const cost = Math.max(0, Number(estimatedCostUsd || 0));
    if (cost === 0) {
      return {
        allowed: true,
        cacheHit: false,
        fallbackToLocal: false,
        estimatedCostUsd: 0,
        reason: "free_provider",
      };
    }
    const projected = Number((this.spentUsd + cost).toFixed(6));
    if (projected > this.maxBudgetUsd + 1e-9) {
      return {
        allowed: false,
        cacheHit: false,
        fallbackToLocal: true,
        estimatedCostUsd: cost,
        reason: `Presupuesto excedido (${provider}: $${projected.toFixed(4)} > $${this.maxBudgetUsd.toFixed(4)})`,
      };
    }
    return {
      allowed: true,
      cacheHit: false,
      fallbackToLocal: false,
      estimatedCostUsd: cost,
      reason: "within_budget",
    };
  }

  /**
   * Registra un evento de costo real (o $0 en cacheHit / local) en el ledger.
   * @param {{
   *   stage: string,
   *   provider: string,
   *   units?: number,
   *   unitCostUsd?: number,
   *   cacheHit?: boolean,
   *   cacheKey?: string,
   * }} entry
   */
  record({ stage, provider, units = 1, unitCostUsd = 0, cacheHit = false, cacheKey }) {
    const safeUnits = Math.max(0, Number(units || 0));
    const safeUnitCost = cacheHit ? 0 : Math.max(0, Number(unitCostUsd || 0));
    const totalUsd = Number((safeUnits * safeUnitCost).toFixed(6));
    /** @type {CostLedgerEntry} */
    const item = {
      stage,
      provider,
      units: safeUnits,
      unitCostUsd: safeUnitCost,
      totalUsd,
      cacheHit: Boolean(cacheHit),
      ...(cacheKey ? { cacheKey } : {}),
      at: new Date().toISOString(),
    };
    this.entries.push(item);
    this.spentUsd = Number(
      this.entries.reduce((acc, e) => acc + Number(e.totalUsd || 0), 0).toFixed(6)
    );

    if (this.costsPath) {
      fs.mkdirSync(path.dirname(this.costsPath), { recursive: true });
      fs.writeFileSync(
        this.costsPath,
        JSON.stringify(
          {
            slug: this.slug,
            currency: "USD",
            maxBudgetUsd: this.maxBudgetUsd,
            totalUsd: this.spentUsd,
            entries: this.entries,
          },
          null,
          2
        ),
        "utf8"
      );
    }
    return item;
  }

  getSummary() {
    const totalEvents = this.entries.length;
    const cacheHits = this.entries.filter((e) => e.cacheHit).length;
    return {
      slug: this.slug,
      maxBudgetUsd: this.maxBudgetUsd,
      spentUsd: this.spentUsd,
      remainingUsd: Number(Math.max(0, this.maxBudgetUsd - this.spentUsd).toFixed(6)),
      totalEvents,
      cacheHits,
      cacheHitRatePct: totalEvents > 0 ? Math.round((cacheHits / totalEvents) * 100) : 0,
    };
  }
}
