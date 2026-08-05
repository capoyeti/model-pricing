/**
 * Canonical LLM pricing for Visible Projects / Clever Assets apps.
 *
 * One table, family-prefix matched: a model id resolves to the LONGEST key it
 * starts with, so dated snapshots and point releases ("claude-opus-4-8",
 * "claude-haiku-4-5-20251001") price correctly with no table edit. A new row is
 * only needed for a genuinely new family or a price change.
 *
 * Contract for consumers: an unpriced model is NEVER silently costed — cost()
 * returns { unknown: true, usd: 0, zar: 0 } and the caller must surface it
 * (flag the row, alert, log). Do not substitute another model's price.
 *
 * Prices are USD per 1,000,000 tokens, from each provider's public price list.
 */

export type Price = {
  /** Base input rate (0–200k context) */
  in: number;
  /** Base output rate */
  out: number;
  /** Long-context (200k–1M input) input rate, where the model charges one */
  in200?: number;
  /** Long-context output rate */
  out200?: number;
};

export const PRICING: Record<string, Price> = {
  // ── Anthropic — current families ──────────────────────────────────────────
  "claude-fable-5": { in: 10, out: 50 },
  "claude-mythos-5": { in: 10, out: 50 },
  "claude-opus-5": { in: 5, out: 25 },
  "claude-opus-4": { in: 5, out: 25 }, // 4-8 / 4-7 / 4-6 / 4-5 / 4-1 / 4-0
  "claude-sonnet-5": { in: 3, out: 15, in200: 6, out200: 22.5 },
  "claude-sonnet-4": { in: 3, out: 15, in200: 6, out200: 22.5 }, // 4-6 / 4-5 / 4-0
  "claude-haiku-4": { in: 1, out: 5 }, // 200k context only; no long-context tier
  // ── Anthropic — legacy 3.x (retired/deprecated, kept for historical rows) ─
  "claude-3-opus": { in: 15, out: 75 },
  "claude-3-7-sonnet": { in: 3, out: 15 },
  "claude-3-5-sonnet": { in: 3, out: 15 },
  "claude-3-sonnet": { in: 3, out: 15 },
  "claude-3-5-haiku": { in: 0.8, out: 4 },
  "claude-3-haiku": { in: 0.25, out: 1.25 },
  // ── OpenAI ────────────────────────────────────────────────────────────────
  "gpt-4o-mini": { in: 0.15, out: 0.6 },
  "gpt-4o": { in: 2.5, out: 10 },
  // ── Google ────────────────────────────────────────────────────────────────
  "gemini-2.5-pro": { in: 1.25, out: 10 },
  "gemini-2.5-flash": { in: 0.15, out: 0.6 },
  // ── xAI ───────────────────────────────────────────────────────────────────
  "grok-2": { in: 2, out: 10 },
  // ── Perplexity ────────────────────────────────────────────────────────────
  "sonar-pro": { in: 3, out: 15 },
};

/** Longest-prefix price lookup; null when the model family isn't in the table. */
export function priceForModel(model: string): Price | null {
  let best: Price | null = null;
  let bestLen = -1;
  for (const [key, price] of Object.entries(PRICING)) {
    if (model.startsWith(key) && key.length > bestLen) {
      best = price;
      bestLen = key.length;
    }
  }
  return best;
}

// Cache-tier multipliers on the applicable input rate (Anthropic standard):
// read = 0.1x, 5-minute write = 1.25x, 1-hour write = 2.0x.
export const CACHE_READ = 0.1;
export const CACHE_WRITE_5M = 1.25;
export const CACHE_WRITE_1H = 2.0;

/** Single canonical USD→ZAR rate for cost display across apps. */
export const USD_TO_ZAR = 18.5;

export type TokenCounts = {
  inputTokens: number;
  outputTokens: number;
  /** Cache-read input tokens (0.1x input rate) */
  cacheReadTokens?: number;
  /** 5-minute cache-write input tokens (1.25x input rate) */
  cacheWrite5mTokens?: number;
  /** 1-hour cache-write input tokens (2x input rate) */
  cacheWrite1hTokens?: number;
  /** True when the request ran in the 200k–1M long-context tier */
  longContext?: boolean;
};

export type Cost = {
  usd: number;
  zar: number;
  /** True when the model family isn't in PRICING — surface this, never hide it */
  unknown: boolean;
};

/** Cost of a request. Unknown models return zeros with unknown: true. */
export function cost(model: string, tokens: TokenCounts): Cost {
  const price = priceForModel(model);
  if (!price) return { usd: 0, zar: 0, unknown: true };
  const long = tokens.longContext === true;
  const pin = (long && price.in200 != null ? price.in200 : price.in) / 1e6;
  const pout = (long && price.out200 != null ? price.out200 : price.out) / 1e6;
  const usd =
    tokens.inputTokens * pin +
    (tokens.cacheReadTokens ?? 0) * pin * CACHE_READ +
    (tokens.cacheWrite5mTokens ?? 0) * pin * CACHE_WRITE_5M +
    (tokens.cacheWrite1hTokens ?? 0) * pin * CACHE_WRITE_1H +
    tokens.outputTokens * pout;
  return { usd, zar: usd * USD_TO_ZAR, unknown: false };
}
