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
export declare const PRICING: Record<string, Price>;
/** Longest-prefix price lookup; null when the model family isn't in the table. */
export declare function priceForModel(model: string): Price | null;
export declare const CACHE_READ = 0.1;
export declare const CACHE_WRITE_5M = 1.25;
export declare const CACHE_WRITE_1H = 2;
/** Single canonical USD→ZAR rate for cost display across apps. */
export declare const USD_TO_ZAR = 18.5;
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
export declare function cost(model: string, tokens: TokenCounts): Cost;
