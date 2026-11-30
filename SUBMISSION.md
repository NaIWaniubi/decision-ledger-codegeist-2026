# Decision Ledger — submission record

## Event

- Event: Codegeist 2026
- Category: Apps for Specialized Industries
- Bonus targets: Best Agents; Best app with Atlassian MCP; Best Marketplace published app
- Team/vendor: Alight Lab

## Live identifiers

- Forge app ID: `ari:cloud:ecosystem::app/3f3365b9-251b-4fac-a389-26646a301541`
- Marketplace app ID: `2679767761`
- Marketplace listing: <https://marketplace.atlassian.com/apps/2679767761>
- Public source: <https://github.com/NaIWaniubi/decision-ledger-codegeist-2026>
- Demo Atlassian site: `one-atlas-ucxc.atlassian.net`
- Privacy: <https://raw.githubusercontent.com/NaIWaniubi/decision-ledger-codegeist-2026/main/PRIVACY.md>
- Terms: <https://raw.githubusercontent.com/NaIWaniubi/decision-ledger-codegeist-2026/main/TERMS.md>

## Delivery status

- Main Forge `development`: version `2.3.0` deployed.
- Main Forge `production`: version `2.5.0` deployed and installed on Jira + Confluence.
- Judge copy `development`: version `2.28.0` deployed.
- Judge copy `production`: version `2.30.0` deployed and installed on Jira + Confluence.
- Marketplace version `2.2.0`: `PUBLIC`.
- Marketplace security-hardened release: resubmitted for Atlassian review, ticket `ECOHELP-191965`.
- Privacy & Security questionnaire: submitted; support ticket `ECOHELP-191786`.
- Judge installation link and test steps: `JUDGE-ACCESS.md`.

## Verification

```text
17 tests passed, 0 failed
TypeScript build passed
Forge manifest lint passed
npm audit: 0 vulnerabilities
```

Verified live:

- Main production query returns the ADR-014 / PLAT-33510 graph.
- Main production MCP `find_contradictions` returns the same high-severity conflict.
- Judge production query and MCP return the same evidence.
- Jira issue panel renders the conflict with both exact excerpts.
- Confluence index and Jira index webtriggers return successful indexing responses.

## Demo path

1. Open ADR-014: “Financial records must use PostgreSQL; do not use MongoDB.”
2. Open Jira issue `PLAT-33510`: “Migrate billing ledger to MongoDB”.
3. The UI Kit 2 Jira issue panel flags the high-severity contradiction with both exact excerpts.
4. Ask the Rovo Agent which Jira issues violate the database decisions.
5. Call the MCP webtrigger from a generic MCP client and retrieve the same evidence graph.

## Product evidence

- UI Kit 2 Jira issue panel with exact source excerpts.
- Rovo Agent with three actions: search decisions, find contradictions, explain decision.
- MCP-compatible JSON-RPC webtrigger.
- Read-only query endpoint with Mermaid export.
- Build-time panel snapshot generated from the live query endpoint.
- Clean single-commit public repository.

## Live endpoints

```text
Main query      https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/EZ945oD7pCCULsyyMwB-iSY4Wfk
Main MCP        https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/_EltFD04sCo_Cko9xauljzDfZJc
Main index ADR  https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/_yPaxw7i42E0uGbwV7tGQum_ZRo
Main index Jira https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/9AKzyiWekZHSo9q0WWtELYw0HOo
Judge query     https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/UsP5dU8IPAAvy_p81u2A41gq25Y
Judge MCP       https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/PGiiQNBnTpe1-0DLC7j7BqllSzk
```
