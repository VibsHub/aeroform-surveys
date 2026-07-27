# Aeroform Surveys — V's Field Guide to Client Account Management

A polished, mobile-friendly 3D educational adventure game teaching **Client
Account Management (CAM)** through four real chemical-sector companies:
**Mitsubishi Chemical Group / Mitsubishi Chemical America**, **PPG**,
**Solenis**, and **Celanese**.

You play as **V**, a young professional explorer who bicycles between four
distinct company campuses, enters realistic (non-courtroom) offices, talks
to guides at 8 department stations per company, collects evidence, and
finally takes the stand for a company-specific 15-question final review —
all framed with Ace-Attorney-*inspired* (not copied) dramatic beats:
objections, cross-examination, and a verdict screen.

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
```

```bash
npm run build      # production build -> dist/
npm run preview    # serve the production build locally on :4173
```

```bash
npm test           # Playwright suite (desktop + mobile viewport)
```

No backend, no paid APIs, no external asset downloads — everything runs
locally and the production build is fully static (deployable to any static
host; no absolute local paths are used anywhere in the codebase).

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | WASD or Arrow keys | Analog joystick, bottom-left (press, hold, drag — true analog, with a dead zone; multi-touch safe) |
| Interact | `E` or `Space` | **INTERACT** button, bottom-right of the joystick |
| Pause / Menu | `Esc` | ☰ button, top-right |

## Project structure

```
/index.html
/src/main.ts
/src/game/          Game.ts (orchestrator/state machine), World.ts, PlayerController.ts,
                     CameraController.ts, CollisionSystem.ts, InteractionSystem.ts,
                     CutsceneManager.ts, OfficeManager.ts, DialogueManager.ts,
                     QuizManager.ts, SaveManager.ts, AudioManager.ts, InputManager.ts,
                     constants.ts
/src/ui/             Joystick.ts, Minimap.ts, HUD.ts, DialogueUI.ts, EvidenceUI.ts,
                     QuizUI.ts, MenuUI.ts, DebugMenu.ts, ResearchNotesUI.ts
/src/data/           types.ts, sources.ts, companies.ts, questions.ts,
                     companies/{mitsubishi,ppg,solenis,celanese}.ts
/src/styles/         main.css
/public/assets/      (audio/cutscene folders present for future asset drops; see "On cutscene visuals" below)
/tests/              game.spec.ts (Playwright)
/scripts/            capture-screenshots.mjs (dev utility, not part of the shipped app)
```

Built with **Vite + TypeScript + three.js**, vanilla DOM for UI overlays
(no UI framework dependency), and plain CSS. See
`THIRD_PARTY_NOTICES.md` for the two runtime dependencies (three.js,
nipplejs) and their licenses.

## Architecture notes

- **State machine** (`Game.ts`): `loading → overworld ⇄ cutscene → office ⇄
  dialogue/quiz`. Only one state is "live" (updating + rendering) at a
  time; transitions explicitly freeze/unfreeze the player and swap which
  three.js `Scene` is rendered.
- **Aerial camera** (`CameraController.ts`): an orthographic camera at a
  fixed pitch that *translates* to follow the player but never rotates
  with the player's heading — this is what keeps the view stable while
  V's bicycle turns freely underneath it (Dota/strategy-game style).
- **Collision & entrances** (`CollisionSystem.ts`, `World.ts`): every
  building has a real circular collider (footprint) **and** a separate,
  explicit entrance *trigger* volume placed at the door, offset from the
  building's centre. The "Enter Office" button only ever appears when the
  player is inside that specific trigger, and the button's label and the
  company it opens are both derived from a closure over that trigger's own
  `companyId` (`Game.ts` → `registerOverworldEntrances`) — there is no
  code path where entering one company's trigger can open a different
  company's cutscene.
- **On cutscene visuals:** the spec asks for company-specific cutscene
  *images* with an explicit id→image mapping. This project deliberately
  does not use pre-rendered/generated photographic images for cutscenes.
  Instead, `CutsceneManager.ts` does a cinematic camera flythrough of the
  **same live 3D campus** the player just walked up to, with a text/lore
  overlay. This was a considered trade-off: it makes the "wrong company's
  picture" failure mode structurally impossible (the geometry rendered
  *is* the company, by construction) instead of relying on a filename
  mapping that could drift out of sync. `public/assets/cutscenes/` is
  still present and wired for future use if the team wants to drop in
  licensed static art later — see that folder for the expected shape.
- **Offices stay offices**: `OfficeManager.ts` builds a believable interior
  (floor, low walls, a central "account map" table, themed decor per
  company) with 8 department desks arranged around the room, a Research
  Notes kiosk, an exit, and a locked-until-ready "Final Review" door. There
  is no courtroom set — Ace Attorney influence is limited to dialogue
  framing, evidence cards, "Objection!" cross-examination beats, and the
  final quiz's dramatic presentation, all built from scratch
  (`src/ui/DialogueUI.ts`, `EvidenceUI.ts`, `QuizUI.ts`).
- **Data/presentation split**: all company facts, departments, teaching
  steps, evidence, and quiz questions live in `src/data/companies/*.ts` as
  plain typed data (`src/data/types.ts`). UI/game code never hard-codes
  company facts — it only renders whatever `CompanyData` it's given, which
  is what makes the 4-company replication possible.

## Research methodology

Research was performed via live web search on **2026-07-26**, prioritizing
official sources (company investor-relations pages, SEC filings, official
newsrooms) and cross-checking with reputable trade/financial press
(Reuters-tier sources where available; here specifically C&EN, Investing.com,
StockAnalysis.com, PR Newswire company releases, etc. — see per-source
`publisher` and `officialSource` flags).

Every factual claim in the game carries one or more `sourceIds` pointing
into `src/data/sources.ts`, which records: title, URL, publisher, the
**source's own date**, the **date we retrieved it**, a category, whether
it's an official vs. third-party source, and a confidence level
(`high`/`medium`/`low`). `isStale()` in that file flags anything more than
365 days old, and the in-game **Research Notes** panel (accessible from a
kiosk in every office) surfaces that staleness warning live.

Clearly-labeled hypotheses (e.g. "plausible Deloitte-style opportunity
areas") are stored as a separate `hypotheses` array per company
(`HypothesisItem.isHypothesis: true` is enforced in the type) and are never
presented as confirmed fact in dialogue, evidence, or quiz content.

**Known research limitations, stated plainly rather than glossed over:**
- **Solenis** is privately held (Platinum Equity) and does not file SEC
  reports — its financial figures in this dataset are explicitly labeled
  as lower-confidence estimates, and the game teaches this distinction
  directly as a CAM lesson (see the Solenis "Company Overview" department).
- Web-search-derived facts (as opposed to primary-source PDFs/filings we
  fetched directly) carry `medium` confidence by design; treat this dataset
  as a strong starting point for account planning, not a substitute for
  live client discovery — which is, not coincidentally, the game's own
  central lesson.
- To refresh the research later: update or add entries in
  `src/data/sources.ts` with a new `retrievedDate`, then update the
  relevant fields/citations in `src/data/companies/<company>.ts`, and bump
  each company's `lastUpdated`. Nothing is scraped at runtime — all facts
  are static data checked into the repo.

## Accessibility

- Full keyboard navigation (WASD/arrows to move, `E`/`Space` to interact,
  `Esc` to pause; all UI buttons are real `<button>` elements with focus
  states).
- Reduced-motion setting (Menu → "Reduce motion") disables the dialogue
  typewriter effect and respects `prefers-reduced-motion` in CSS.
- Text scale slider (Menu → "Text size").
- All interactive elements have accessible labels; no interaction depends
  on color alone (quiz correctness uses both color and a ✓/✗ prefix).

## Save data

Progress (completed companies/departments, discovered evidence, quiz
scores, settings, last position) is stored in `localStorage` under
`aeroform-surveys-save-v1`. Menu → "Reset" clears it. No server, no
account system.

## Developer debug menu

Menu → "Debug Menu" (or open the pause menu and click through) gives you:
teleport to any campus, open any cutscene directly, jump straight into any
office, mark all departments in a company complete, jump straight to a
company's final quiz, toggle collision/trigger volume wireframes, and clear
saved progress.

## Testing

`tests/game.spec.ts` runs against both a Desktop Chrome and a Mobile
Viewport (touch-enabled) Playwright project and covers: no console errors
on load, minimap visibility rules (shown outside, hidden in cutscenes/
offices, restored on return), keyboard movement, all four entrances
producing a correctly-labeled/correctly-mapped cutscene, Continue→office and
Stay→outside both working, office entry/exit, department completion
unlocking the tribunal, save persistence across reload, and — critically —
that the touch joystick supports diagonal drag movement and that releasing
it reliably stops the player (no stuck-input state).

Run `npm test` (starts its own preview server) or `npm run test:headed` to
watch it run.

## What's intentionally out of scope for this build

This is a large spec; the following were consciously deprioritized to keep
the shipped slice genuinely playable and tested rather than broad-and-thin:
- Licensed/generated photographic cutscene art (see "On cutscene visuals"
  above for the structural alternative actually shipped).
- Recorded/licensed audio (procedural Web Audio synthesis is used instead —
  zero licensing risk, but simpler than a real sound design pass).
- A CI pipeline definition (tests are written and passing locally; wiring
  them into a specific CI provider was left to the team's existing
  tooling preferences).
