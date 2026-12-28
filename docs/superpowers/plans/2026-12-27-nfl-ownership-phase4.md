# NFL History & Time Machine — Ownership Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Add a cited, interactive ownership layer and reciprocal franchise connections to History & Time Machine.

**Architecture:** A small separately versioned static ownership catalog uses existing immutable franchise IDs and independent owner IDs. A pure model validates citations, dated holdings and transaction records, resolves historical identities and filters relationship data; a lazy-loaded History-local panel and geographic network reuse the existing projection and selected-year context. No mutations to schedules, franchise lineage or games.

**Tech Stack:** Vanilla ES modules, static JSON, Node assertions, existing SVG US map and CSS tokens, Python Playwright/Chromium.

**Spec:** docs/nfl-history-design.md, especially Phase 4 and TODO.md decisions 9C/10C.

## Global Constraints

- APFA/NFL from 1920 onward, including defunct teams; no other league's season/game imports.
- Start-inclusive/end-exclusive intervals with source date precision; no fabricated day, percentage, price or causal relationship. Partial evidence and competing claims clearly labeled.
- Default to controlling ownership; optional minority stakes, distinct community ownership. Owner type, owner identity, period, and stake filters.
- Only official franchise continuity joins franchise records. Ownership, merger, temporary combination and operations edges never merge records.
- Preserve modern schedule, saved data, five Time Machine modes, resume, deep links, navigation, tour, Game Day, Game Plan, sharing, rotation and sign-in. No ordinary schedule ownership-data requests.
- Phase 5/6 and PR #115 global navigation redesign are explicitly deferred. No merge or deployment without owner approval.
- Initial publication uses independently recorded factual claims and links, no copied tables/prose or unlicensed imagery; visible inventory of missing coverage, no implied complete ownership census.

## Review Focus

- Swap-day/year precision: neither the whole calendar year nor an unknown end proves simultaneous control.
- Dates with no records, unknown stake percentages and uncertain ownership: never coerce unknown to zero, or treat absent evidence as absence of ownership.
- Same-market connections, unmappable endpoints and historically inactive participants: preserve reciprocal list evidence and only draw supported market positions.
- Malformed data, failed network request, stale response on exiting History: isolate failure to the ownership layer, offer retry.
- Keyboard, narrow viewport, repeated layer toggles, and navigating back to the franchise journey: maintain accessible filters and existing playback.

## Task 1: Ownership catalog and model

**Files:** Create data/history/ownership.json, js/ownership-model.js, scripts/test-ownership.mjs, docs/history-ownership.md.

**Interfaces:** `validateOwnership(data, periods, moves)` rejects dangling owners/franchises, missing citations, invalid date precision/ranges, invalid known stakes and unsupported causal references. `filterHoldings(data, filters)` returns holdings matching type/owner/franchise, role, dates and minimum stake. `ownerConnections(data, holdings)` produces reciprocal links with simultaneous/successive/indeterminate evidence; `franchiseConnections(data, franchise)` returns transaction records in both directions. Use null for unknown stake, price or interval endpoints; preserve documented event precision and as-of limits.

- [ ] RED: test 1972 Rosenbloom/Irsay swap, same-year boundary, cross-franchise overlapping holdings, community ownership, null percentages, stake/date filters and reciprocal events; invalid citations, IDs, impossible dates, and unsupported relocation references fail validation.
- [ ] GREEN: research and register sources (official league/team/Hall, authoritative historical reporting); implement independent factual catalog plus model and coverage inventory across franchise IDs. Document observed facts separately from unresolved holdings and competing claims.
- [ ] Verify `node scripts/test-ownership.mjs`, existing `node scripts/test-history.mjs`; commit verified task.

## Task 2: History-local ownership explorer and map

**Files:** Create js/ownership.js; modify js/history.js, css/style.css, index.html via stamp script; create scripts/test-ownership-ui.py.

**Interfaces:** mount the ownership explorer on demand within History; use current historical catalog and city-area coordinates, provide callback to existing franchise journey navigation. Ownership layer is explicitly selected, not a sixth playback mode and not a global nav redesign.

- [ ] RED: browser acceptance starts in existing History, selects Ownership, sees controlling holdings including community, enables minority layer, selects owner/kind/stake/period; checks geographic and textual reciprocal links, source drawer, transaction details, empty and failure/retry states, return to franchise journey.
- [ ] GREEN: implement the panel and accessible geographic layer using current map base, labeled markers and distinct simultaneous versus successive/transaction connections; dated cards include purchase/sale/price/succession/unknown status and evidence. Link from a franchise journey to its ownership details. Provide accessible text-list equivalent, no fabricated location.
- [ ] Verify at 375 and 1280 px with Chromium, plus existing Phase 3 suite and asset stamp; commit verified task.

## Task 3: Integration, review, handoff

- [ ] Re-run all Node suites, existing schedule validator, history validator, playback index and asset stamp checks; run focused browser tests of History, ownership and relevant schedule/matchup flows. Compare canonical data and existing navigation against base.
- [ ] Review whole branch independently; fix material findings using RED/GREEN; record limits, source coverage, branch/test/PR status in TODO.md and docs/history-ownership.md. Confirm #115 stays deferred and Phases 5–6 remain unimplemented.
- [ ] Fetch latest main, reconcile nonoverlapping updates without replacing other work, verify again when necessary; open PR with numbered review checklist. Do not merge or deploy.
