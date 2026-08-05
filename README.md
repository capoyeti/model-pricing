# @visibleprojects/model-pricing

Canonical LLM pricing for Visible Projects / Clever Assets apps (Athena/tabono, 24Krazee, devpulse). One hand-maintained table, family-prefix matched.

## Why

Every app kept its own model→price table, and every one broke differently when a new model shipped: silent R0, or worse, silently priced as a different model. This package fixes both failure modes:

- **Family-prefix resolution** — `priceForModel("claude-opus-5-1-20270101")` resolves to the `claude-opus-5` family via longest-prefix match. Dated snapshots and point releases price correctly with zero edits; only a genuinely new family or a price change needs a new row.
- **Unknown is loud** — `cost()` returns `{ usd: 0, zar: 0, unknown: true }` for an unpriced model. Consumers must surface `unknown` (flag the row, alert, log). Never substitute another model's price.

## Usage

```ts
import { cost, priceForModel, USD_TO_ZAR } from "@visibleprojects/model-pricing";

const c = cost("claude-opus-5", { inputTokens: 20_000, outputTokens: 2_000 });
if (c.unknown) alertUnpricedModel(model);
record(c.usd, c.zar);
```

Install without registry auth — but **never use the `github:` shorthand**: npm
(and dependabot's lockfile regeneration under pnpm) records it as `git+ssh`,
which fails on build machines without GitHub SSH keys (Vercel etc.).

```json
// npm repos (24Krazee, devpulse) — release tarball, plain HTTPS + integrity hash
"@visibleprojects/model-pricing": "https://github.com/capoyeti/model-pricing/archive/refs/tags/v0.1.0.tar.gz"

// pnpm repos (tabono) — explicit git+https (pnpm resolves it to a codeload tarball)
"@visibleprojects/model-pricing": "git+https://github.com/capoyeti/model-pricing.git#v0.1.0"
```

## Updating prices

1. Edit `src/index.ts` (`PRICING` table, or `USD_TO_ZAR`).
2. `npm test` (builds + runs node:test).
3. Commit `src/` **and** `dist/` (dist is committed so git installs need no build step).
4. Tag a new version (`git tag v0.x.y && git push --tags`) and bump the ref in each consumer.

Consumers: tabono `apps/web` (estimateCostZar fallback), 24Krazee `webapp` (assistant usage logging), devpulse `apps/spend` (Anthropic usage estimator).
