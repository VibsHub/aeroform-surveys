# Third-Party Notices

This project is original code and original data (game logic, UI, 3D scene
construction, and all company research/content) unless noted otherwise
below. All third-party software is used under its published license, with
attribution here as required.

## Runtime dependencies

### three.js
- **Repository:** https://github.com/mrdoob/three.js
- **License:** MIT
- **Use:** Core 3D rendering engine — scene graph, WebGL renderer, geometries,
  materials, orthographic camera. All 3D models in this project (V, the
  bicycle, the four campuses, office interiors, department props) are
  built from three.js primitive geometries directly in this codebase; no
  third-party 3D model/asset files are used.

### nipplejs
- **Repository:** https://github.com/yoannmoinet/nipplejs
- **Author:** Yoann Moinet
- **License:** MIT
- **Use:** Powers the mobile analog joystick (`src/ui/Joystick.ts`). Used
  as-is via its public API (`nipplejs.create`), configured in `static`
  mode with a dead zone applied on top by this project
  (`src/game/constants.ts` → `JOYSTICK_DEADZONE`, checked in
  `src/ui/Joystick.ts`). No source code from nipplejs was copied or
  modified — it is used purely as an npm dependency.

## Build tooling (development-only, not shipped in the runtime bundle)

### Vite
- **Repository:** https://github.com/vitejs/vite
- **License:** MIT
- **Use:** Dev server and production bundler.

### TypeScript
- **Repository:** https://github.com/microsoft/TypeScript
- **License:** Apache-2.0
- **Use:** Static typing across the codebase.

### Playwright / @playwright/test
- **Repository:** https://github.com/microsoft/playwright
- **License:** Apache-2.0
- **Use:** Automated browser testing (`tests/game.spec.ts`).

## Assets

- **No external 3D models, textures, sprites, or images are used.** Every
  visual — V, the bicycle, all four campuses, office interiors, department
  desks, evidence icons, the minimap markers — is procedurally constructed
  from three.js primitive geometry and flat colors defined in this
  codebase (`src/game/World.ts`, `src/game/PlayerController.ts`,
  `src/game/OfficeManager.ts`).
- **No external audio files are used.** All sound effects are synthesized
  at runtime via the Web Audio API (`src/game/AudioManager.ts`) — plain
  oscillator tones, not samples — so there is nothing to license.
- **No Ace Attorney (Capcom) assets, sprites, music, fonts, or UI graphics
  are used or referenced.** The "objection," cross-examination, evidence-card,
  and tribunal presentation are original UI implementations
  (`src/ui/DialogueUI.ts`, `src/ui/EvidenceUI.ts`, `src/ui/QuizUI.ts`,
  `src/styles/main.css`) inspired only by the *interaction pattern*
  (present evidence to resolve a contradiction), not by any copyrighted
  visual or audio material.
- **Company names, logos-as-described-in-text, and facts** (Mitsubishi
  Chemical Group/America, PPG, Solenis, Celanese) are used descriptively
  for educational purposes, sourced from public information with citations
  stored in `src/data/sources.ts` and shown in-game via each office's
  "Research Notes" panel. This project does not use any company's actual
  logo artwork, brand fonts, or trademarked visual identity — campus and
  office visuals are original, thematically-inspired stylizations (e.g.,
  a generic three-diamond motif for Mitsubishi, colored swatches for PPG,
  a water tower for Solenis, hex silos for Celanese) built from primitive
  geometry, not reproductions of real branding.

## Repositories reviewed for inspiration (not code-copied)

The following categories of open-source projects were reviewed for
architectural inspiration during planning. None of their source code was
copied into this repository; where a library was actually adopted as a
dependency, it is listed above with full attribution.

- Three.js official examples (orthographic camera rigs, character
  controllers) — https://github.com/mrdoob/three.js/tree/dev/examples —
  MIT license, reviewed for the orthographic-camera-follow pattern used in
  `src/game/CameraController.ts` (no code copied — the implementation here
  is original).
- nipplejs (adopted directly — see above).

## License update process

If a future contributor adds a new dependency, 3D asset, texture, font, or
audio sample, add an entry to this file with: source URL, license name and
link, and a one-line description of what was used/adapted. Only
MIT / BSD / Apache-2.0 / CC0 / similarly permissive licenses should be
used; anything GPL/AGPL or "all rights reserved" requires explicit review
before inclusion.
