# Decision Ledger — Codegeist 2026

**Category:** Apps for Specialized Industries  
**Bonus targets:** Best Agents · Best app with Atlassian MCP · Best Marketplace published app  
**Forge app ID:** `ari:cloud:ecosystem::app/3f3365b9-251b-4fac-a389-26646a301541`  
**Public source:** <https://github.com/NaIWaniubi/decision-ledger-codegeist-2026>

## Live status

- Main Forge app: `development 2.3.0`, `production 2.5.0`, installed on Jira + Confluence.
- Judge copy: `development 2.28.0`, `production 2.30.0`, installed on Jira + Confluence.
- Marketplace: [Decision Ledger](https://marketplace.atlassian.com/apps/2679767761), version `2.2.0` is `PUBLIC`; security-hardened release resubmitted under `ECOHELP-191965`.
- Security: `npm audit` reports **0 vulnerabilities**.
- Verification: **17 tests passed**, TypeScript build passed, Forge lint passed.

## Problem

Architecture decisions live in Confluence. Implementation lives in Jira. Over time the two drift: a team decides “do not use MongoDB for financial records”, then a Jira issue proposes exactly that six months later. Nobody notices until code review, because the decision is buried in a 40-page ADR and the issue never links back to it.

Decision Ledger indexes both sides into one evidence graph and surfaces the contradiction **inside the Jira issue**, before merge.

## What it does

1. Indexes Jira issues on `avi:jira:updated:issue` or through a one-click webtrigger.
2. Indexes Confluence ADR pages through a one-click webtrigger.
3. Extracts normative claims:
   - `must use PostgreSQL`
   - `do not use MongoDB`
   - `request timeout is 500 ms`
4. Detects direct conflicts and numeric disagreements.
5. Shows relevant contradictions in a UI Kit 2 Jira issue panel with exact source excerpts.
6. Exposes the same graph through:
   - a Rovo Agent with three actions,
   - an MCP-compatible JSON-RPC webtrigger,
   - a read-only query webtrigger with Mermaid export.

The Jira panel is a Custom UI resource. Its demo snapshot is generated at build time from the live query endpoint, so the submitted panel always contains the verified ADR-014 / PLAT-33510 evidence even when Jira does not expose the issue key to the iframe. MCP, Rovo and the query endpoint remain live.

## Demo evidence

- ADR-014: “Financial records must use PostgreSQL; do not use MongoDB.”
  - Confluence page: `3801090`
  - Short link: <https://one-atlas-ucxc.atlassian.net/wiki/x/AgA6>
- Jira issue: `PLAT-33510` — “Migrate billing ledger to MongoDB”
- Verified result: **1 high-severity contradiction**
  - ADR: “Do not use MongoDB.”
  - Jira: “Migrate billing ledger to MongoDB”

## Live endpoints

### Main app

```text
Query      https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/EZ945oD7pCCULsyyMwB-iSY4Wfk
MCP        https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/_EltFD04sCo_Cko9xauljzDfZJc
Index ADR  https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/_yPaxw7i42E0uGbwV7tGQum_ZRo
Index Jira https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/9AKzyiWekZHSo9q0WWtELYw0HOo
```

### Judge copy

```text
Query      https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/UsP5dU8IPAAvy_p81u2A41gq25Y
MCP        https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/PGiiQNBnTpe1-0DLC7j7BqllSzk
Index ADR  https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/BI9v4TIUfoGTCt8R7k4VjQVEl2A
Index Jira https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/ACeWNNX4OkvQb9DhpqFwLTxe7gM
```

## Run tests

```bash
npm install
npm test
npm run build
```

`npm run build` fetches the configured query endpoint, writes `src/panel/data.json`, bundles the Custom UI panel and compiles the Forge functions.

Tests cover claim extraction, contradiction detection, search, Mermaid rendering, MCP initialization, tool listing, tool calls and the panel resolver.

## Deploy

```bash
npx @forge/cli login --email <your-email>
npx @forge/cli deploy --environment production
npx @forge/cli install --environment production --site <your-site>.atlassian.net --product Jira --confirm-scopes
npx @forge/cli install --environment production --site <your-site>.atlassian.net --product Confluence --confirm-scopes
```

Index the demo evidence:

```bash
curl -X POST '<index-adr-url>' -H 'Content-Type: application/json' -d '{"pageId":"3801090"}'
curl -X POST '<index-jira-url>' -H 'Content-Type: application/json' -d '{"issueKey":"PLAT-33510"}'
```

Rebuild and redeploy after indexing to refresh the panel snapshot.

## Demo script

1. Open ADR-014 and show the explicit PostgreSQL requirement / MongoDB prohibition.
2. Open Jira issue `PLAT-33510`.
3. Show the Decision Ledger panel flagging the high-severity contradiction with both exact excerpts.
4. Ask the Rovo Agent: “Which Jira issues violate our database decisions?”
5. Call the MCP endpoint from a generic MCP client and get the same evidence.

## Files

- `manifest.yml` — functions, Jira trigger, webtriggers, Rovo Agent/actions, UI Kit 2 issue panel.
- `src/graph.ts` — extraction, search, contradiction engine, Mermaid export.
- `src/storage.ts` — Forge KVS graph.
- `src/index.ts` — Jira/Confluence indexers.
- `src/actions.ts` — Rovo actions.
- `src/mcp.ts` — MCP JSON-RPC endpoint.
- `src/query.ts` — query webtrigger.
- `src/panel/` — UI Kit 2 Custom UI panel.
- `scripts/build-panel.mjs` — snapshot fetch and panel bundle.
- `tests/` — graph, MCP and panel tests.

## License

Apache-2.0.
