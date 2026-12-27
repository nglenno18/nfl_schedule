# Spotlight Tour Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Replace the tour's separate script column with an interactive, responsive spotlight walkthrough of the actual Stadium Season app.

**Architecture:** Use the existing isolated iframe and a parent-owned overlay that can sit above even nested native dialogs. The frame navigates the actual app and reports clipped viewport target rectangles with request tokens; the parent positions a non-blocking mask and popup next to the visible highlight, docking on small viewports.

**Tech Stack:** Existing vanilla JS, CSS, browser DOM and postMessage with same-origin/source validation, Node smoke tests.

**Spec:** docs/superpowers/specs/2026-12-26-spotlight-tour-design.md

## Global Constraints
- Only the actual live app in a memory-only preview; no user-data changes, no imitation screen, no text-only pages.
- 16 approved script steps without parentheses; review wording changes remain outside live tour copy.
- Back, Next, Exit, Copy link; map-backed welcome and responsive placement; keyboard and reduced-motion support.
- Preserve existing unrelated application features. No new dependencies or merge/deploy without explicit authorization.

## Review Focus
- Preview iframe starts with a fresh version even after multiple deployments; share URL remains public and unversioned.
- Target offscreen, clipped, missing, or in top-layer dialog; never cover the target with the popup or trap the user.
- Scrolling, resizing or stale navigation results must not retain a stale highlight; validate frame origin, source and active request.
- Walkthrough remains usable without available postseason data, and projected years and venue updates remain truthful.
- Real saved user selections, authentication and shared plans remain untouched, even after exit or a rapid Next/Back.

### Task 1: Script and navigation
Files: js/intro.js, js/tour-preview.js, js/playoff-league.js only if needed, scripts/test-intro.mjs.
Interfaces: TOUR_STEPS entries contain step key, title, popup text; TOUR_COMMANDS contains the same keys. Frame replies with the current request, truthful status and clipped target rect or null.
- [x] Add failing assertions for 16 steps, no parentheses, every step has a preview, all command keys match; test versioned preview link and clean share link.
- [x] Run node scripts/test-intro.mjs; expect red for new steps.
- [x] Implement the approved copy and actual navigation/target lookup, including initial map, individual header controls, stable playoff team selection, Denver and Game Plan interactions; version iframe URL from loaded manifest. Ensure target refresh on scroll, resize, rerender; avoid polling forever. Check current projected years and fallback for unavailable views.
- [x] Run smoke tests and syntax check; expect green. Commit task.

### Task 2: Spotlight presentation and verification
Files: js/intro.js, css/style.css, new js/tour-layout.js if helpful, scripts/test-intro.mjs, index.html.
Interfaces: placeCallout(viewport, clippedTarget, popupSize) yields a clamped popup location that prefers a non-overlapping placement; parent creates four noninteractive mask pieces surrounding target, or clears spotlight on unavailable target. Use frame-relative rectangles translated to parent coordinates.
- [x] Add failing assertions for target and missing target placement, narrow viewport, overflow/clamping, frame-origin guards, stale request, and versioned iframe navigation. Run tests red.
- [x] Implement full-screen real app, anchored popup with focus handling, thick visible outline, view-safe placement, responsive docking and navigation; clear masks on exit, respect reduced motion, keep Copy link and manual fallback. The popup cannot intercept pointer events intended for the target.
- [x] Stamp assets; run node scripts/test-intro.mjs, test-shared-import.mjs, test-gameday.mjs, test-network-ui.mjs, test-networks.cjs and node scripts/stamp-assets.js --check. Run JS syntax checks. Inspect diff for security and regressions; report any browser checks pending.
- [ ] Commit tested changes, open PR, wait for owner merge/deploy approval. Verify live visual behavior after authorized deploy.

## Checkpoint
Branch tour/spotlight-walkthrough, base 1f3c7b08e17c02f2e28c2b483ce3f8eb3f041cc1; isolated cloud checkout nfl_schedule-tour-spotlight. Default inline execution, targeted tests. Product changes implemented in isolated checkout, targeted RED→GREEN tests for script, versioned frame links, geometry, stale messages, recentering, future Denver games and privacy; shared import, Game Day, network UI and network matching checks green. Whole-branch independent review addressed seasonal availability, actual action highlights, stadium-card anchor, responsive recentering, future/neutral-venue filtering. Browser rendering and physical mobile test pending because local browser executable is unavailable. Latest main changed only AGENTS.md; reconcile by using its tree and preserving plan branch history. Integration and deployment await owner authorization.
