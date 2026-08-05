const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  PRICING,
  priceForModel,
  cost,
  USD_TO_ZAR,
  CACHE_READ,
} = require("../dist/index.js");

test("longest-prefix match resolves dated snapshots to their family", () => {
  assert.deepEqual(priceForModel("claude-haiku-4-5-20251001"), PRICING["claude-haiku-4"]);
  assert.deepEqual(priceForModel("claude-opus-4-8"), PRICING["claude-opus-4"]);
  assert.deepEqual(priceForModel("claude-opus-5"), PRICING["claude-opus-5"]);
  assert.deepEqual(priceForModel("claude-sonnet-5"), PRICING["claude-sonnet-5"]);
});

test("gpt-4o-mini wins over the shorter gpt-4o prefix", () => {
  assert.equal(priceForModel("gpt-4o-mini").in, 0.15);
  assert.equal(priceForModel("gpt-4o").in, 2.5);
});

test("future point releases within a family price without a table edit", () => {
  assert.deepEqual(priceForModel("claude-opus-5-1"), PRICING["claude-opus-5"]);
  assert.deepEqual(priceForModel("claude-sonnet-5-20270301"), PRICING["claude-sonnet-5"]);
});

test("unknown family returns null / unknown cost, never a substitute price", () => {
  assert.equal(priceForModel("claude-zephyr-7"), null);
  assert.equal(priceForModel("some-other-model"), null);
  const c = cost("claude-zephyr-7", { inputTokens: 1000, outputTokens: 100 });
  assert.deepEqual(c, { usd: 0, zar: 0, unknown: true });
});

test("cost() base math", () => {
  const c = cost("claude-sonnet-4-6", { inputTokens: 1_000_000, outputTokens: 1_000_000 });
  assert.equal(c.unknown, false);
  assert.equal(c.usd, 3 + 15);
  assert.equal(c.zar, 18 * USD_TO_ZAR);
});

test("cost() cache tiers and long context", () => {
  const c = cost("claude-sonnet-5", {
    inputTokens: 1_000_000,
    outputTokens: 0,
    cacheReadTokens: 1_000_000,
    longContext: true,
  });
  // long-context input rate 6, cache read at 0.1x that
  assert.equal(c.usd, 6 + 6 * CACHE_READ);
});
