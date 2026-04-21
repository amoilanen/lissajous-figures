# Technical Specification: Finalize Lissajous Figures Project

Derived from `requirements.md`. Covers the five remaining `TODO` items: state-management unit tests, component unit tests, Cypress E2E suite, responsive layout, and GitHub Pages deployment.

## 1. Technical context

- **Language / framework:** TypeScript 4.8, Vue 3.2 (`<script setup>`, composition API only), Pinia 2.
- **UI library:** Vuetify 3 (grid + components); MathJax via `vue-mathjax-next`.
- **Build / dev:** Vite 4, `@vitejs/plugin-vue`.
- **Unit tests:** Vitest 0.29 with `jsdom`, `@vue/test-utils` 2.4, `@pinia/testing` 0.1. Config in `vitest.config.ts` already excludes `e2e/*`.
- **Coverage:** add `@vitest/coverage-v8` as dev dependency (v0.29-compatible; existing script `test:coverage` already assumes it).
- **E2E tests (new):** Cypress 13.x (last version still supporting Node 18, which `@types/node` pins us to). Runs against `vite preview` built output and (for dev) `vite` dev server.
- **Deployment:** GitHub Actions workflow publishing `dist/` to GitHub Pages via the `actions/deploy-pages` official action (Pages source = "GitHub Actions").
- **Node / package manager:** Node 18, npm (lockfile present).

No change to Vite / Vitest / Vue / Vuetify / Pinia versions is introduced.

## 2. Implementation approach

### 2.1 State-management unit tests (`src/stores/__tests__/simulation.spec.ts`)

Extend the existing spec (do not rewrite). Add tests for the scenarios already listed as `//TODO` comments (lines 103–120) plus the specific behaviours called out in PRD §6.1:

- **State-machine coverage:** for each valid transition (per `VALID_TRANSITIONS` in `src/stores/simulation.ts:72`) assert the transition succeeds; for each invalid transition assert `setDrawingState` throws `Invalid drawing state transition ...`. The targeted illegal transitions are: double `pauseDrawing`, double `resumeDrawing`, `resumeDrawing`/`pauseDrawing`/`markDrawingAsFinished` after `Finished`, `markDrawingAsFinished` after `Paused` (not in valid list).
- **Re-entry scenarios:** `startDrawing` while `Started` / `Paused` / `Finished` — verifies `resetDrawing` + new `activeVisualization` id. `resetDrawing` from each non-`Initial` state.
- **Conditions watcher:** mutating `conditionsInput` (e.g. setting `conditionsInput.x.frequency = '20'`) while `drawingState` is `Started` triggers `resetDrawing` (per `watch` in `src/stores/simulation.ts:34`). Note: the watcher observes the reactive reference value, so tests must mutate an existing property, not replace the ref.
- **Input parsing (pinning `parsePhase`):** parameterised cases for `'0'`, `'𝝅'`, `'𝝅/2'`, `'𝝅/4'`, `'3𝝅/4'`, `'2*𝝅'`, `'-𝝅'`, plain numeric `'1.5'`, invalid string → `NaN`. Put these in a new `src/models/__tests__/InitialConditions.spec.ts` (directory exists — see `Bash ls` output) — they belong to the model, not the store. The store spec additionally asserts that after `startDrawing`, `store.conditions` equals the parsed form.
- **Speed:** `timeSpeed` mutation round-trips through `$patch`; the PRD's "normal / x10 / x100" refers to user-perceivable speeds — currently the store exposes a single `timeSpeed` ∈ [0,1] slider. Spec must note this mismatch and confine the test to the existing slider contract (no new presets invented). Document in `plan.md` as a call-out for the implementer.

No mocks of `AsyncUtils.delay` are needed — `startDrawing` awaits `delay(0)`, which resolves in the same tick under `jsdom` + fake timers are unnecessary.

### 2.2 Component unit tests (`src/components/__tests__/*.spec.ts`)

- **Controls.spec.ts:** already broad. Add one test covering `pauseOrResumeDrawing` dispatch: with store `drawingState = Started`, clicking `[data-test=pauseOrResume]` calls `simulationStore.pauseDrawing`; with `Paused`, it calls `resumeDrawing`. Use `@pinia/testing` spies (pattern already in file).
- **DrawingCanvas.spec.ts:** existing file covers it — no new cases required unless gaps surface when running coverage; `downloadImage` flow (`getCanvas(...).toDataURL` + `downloadUrl`) should be verified by spying on `document.createElement` / `HTMLAnchorElement.prototype.click` (or by mocking `@/utils/DownloadUtils`).
- **Explanation.spec.ts:** existing smoke coverage is sufficient — no behaviour beyond static render.
- **Visualization.spec.ts:** existing file exercises canvas interaction. Add a `downloadButton` test: when the store is in `Finished` state and the user clicks `[data-test=downloadButton]`, the exposed `DrawingCanvas.downloadImage` is called with the title built by `getImageTitle()` (format `lissajous-curve-${x.phase}-${y.phase}-${x.frequency}-${y.frequency}.png`). Use a `ref` stub on `canvasRef` via `mount` + `attachTo` or by mocking the child `DrawingCanvas` component.
- **PredefinedConditions.spec.ts (NEW):** mount with Vuetify + MathJax plugins (mirror `Controls.spec.ts:20-28`). Tests:
  1. Renders `v-select` containing the expected 40 predefined entries (8 ratios × 5 phases).
  2. Selecting an entry emits `conditions-selected` with the parsed `InitialConditionsInput` (cross-check with the existing Controls-level assertion at `Controls.spec.ts:48-76`).
  3. `parseInputs` produces expected ratio → frequency scaling (`×10`, per `PredefinedConditions.vue:19`).

All new specs use the same factory pattern as `Controls.spec.ts`: `createTestingPinia({ createSpy: vi.fn })`, `initVueMathjax()`, `initVuetify()`.

### 2.3 Cypress end-to-end tests

New top-level directory `cypress/` (excluded by `vitest.config.ts:11`'s `e2e/*`; rename that pattern to include `cypress/*` or add explicit `cypress/**` — safer to add explicit entry). Files:

- `cypress.config.ts` — `e2e` config with `baseUrl: 'http://localhost:4173'` (Vite preview default) and `specPattern: 'cypress/e2e/**/*.cy.ts'`. Use `vite preview --port 4173` for CI; `vite` (port 5173) acceptable for interactive `cypress open`.
- `cypress/support/e2e.ts`, `cypress/support/commands.ts` — minimal.
- `cypress/e2e/lissajous.cy.ts` — single spec containing the six PRD scenarios (§6.3):
  1. **Initial render:** visit `/`, assert Controls form, formula text ("Lissajous curve"), and `[data-test=canvas]` are present.
  2. **Start drawing:** set valid numeric + `𝝅`-based inputs (using `cy.get('input').type()` — note the `𝝅` character must be typed via `{selectall}{backspace}` then explicit unicode; easier to use Vuetify's internal model via `cy.window()` + store, but prefer DOM interaction). Click `[data-test=draw]`; assert the canvas receives drawing calls by stubbing `HTMLCanvasElement.prototype.arc` before visit (via `cy.visit('/', { onBeforeLoad })`) and asserting `callCount > 0` after a short wait.
  3. **Pause / resume:** while drawing, click `[data-test=pauseOrResume]`; assert text changes to `Resume`; click again; assert `Pause`.
  4. **Change speed during drawing:** drag `.v-slider-track` (Cypress supports native drag via `trigger` pattern). Verify that drawing remains active (store-level assertion via `cy.window().its('__pinia')`, or DOM-level: pause/resume button remains enabled).
  5. **Preset selection:** open `v-select`, choose e.g. "1:2 𝝅/2 0"; assert the four input fields update and drawing starts (canvas `arc` call count increases).
  6. **Save image:** click `[data-test=downloadButton]` once drawing is `Finished`. Because forcing "Finished" is slow, either (a) pre-populate store via `cy.window().then(w => w.__pinia.state.value.simulationStore.drawingState = 'Finished')` (requires exposing the pinia instance on `window` in dev only — acceptable test hook), or (b) stub `findCommonPeriod` via a query param / test flag. Recommended: add a one-line dev hook in `main.ts` guarded by `import.meta.env.DEV` that puts the pinia instance on `window.__pinia`. Verify the download: spy on `HTMLAnchorElement.prototype.click` before visit and assert invoked with `download` attribute matching `/^lissajous-curve-.*\.png$/`.

Scripts added to `package.json`:
- `"test:e2e": "start-server-and-test preview http://localhost:4173 'cypress run'"` — uses `start-server-and-test` (new dev dep) to spawn `vite preview` and run Cypress headlessly against the production build.
- `"test:e2e:open": "start-server-and-test dev http://localhost:5173 'cypress open'"` — interactive against dev server.
- `"preview"` already defined; add `"preview:ci": "vite preview --port 4173"` if the default port differs from what Vite produces (Vite preview default is 4173, so `preview` is fine).

README.md gains a "Testing" section documenting `npm run test:unit`, `npm run test:coverage`, `npm run test:e2e`, and `npm run test:e2e:open`.

### 2.4 Responsive layout

The layout today (`src/App.vue`) hardcodes `cols="4"` / `cols="8"` for side-by-side and a fixed canvas of 600×600. Changes:

- **`src/App.vue`:** replace static cols with Vuetify responsive props — e.g. `<v-col cols="12" md="4">` (controls+explanation) and `<v-col cols="12" md="8">` (visualization). At `md` and above (≥ 960 px) the layout stays two-column; below that (phone, portrait tablet) it stacks. This covers the three PRD breakpoints: phone (stack), 768 tablet portrait (stack), 1280 laptop (side-by-side).
- **Canvas sizing:** stop passing fixed `600×600` from `App.vue`. Compute the canvas side from its container width using a `ResizeObserver` inside `Visualization.vue`, clamped to `min(containerWidth, containerHeight, 600)` with a small padding. Pass the computed size to `DrawingCanvas` via reactive props — existing props signature (`width`, `height` as numbers) is preserved. The canvas remains square, so Lissajous curves are not stretched (PRD §6.4).
- **Touch targets:** Vuetify's default button/slider sizes already meet ≥44 px on touch; verify by viewing in Chrome DevTools device emulation. No CSS overrides expected, but if `density="compact"` on `PredefinedConditions.vue:61` produces a too-small hit-target at phone width, switch to default density at `xs` via Vuetify's `useDisplay()` composable.
- **No horizontal overflow:** audit `src/assets/main.css` (read during implementation) and the `<style>` blocks of `Controls.vue` + `DrawingCanvas.vue` for any fixed-width rules that break narrow viewports.
- **Explanation card height:** `Explanation.vue:22` sets `height="300"` — change to `min-height="300"` (or remove) so text wraps correctly on narrow viewports without being clipped.

Verification: Cypress `cy.viewport(375, 667)`, `cy.viewport(768, 1024)`, `cy.viewport(1280, 800)` snapshots asserting no element exceeds viewport width (`cy.get('body').then($b => expect($b[0].scrollWidth).to.be.lte(375))`) are added to `cypress/e2e/responsive.cy.ts`.

### 2.5 Deployment to GitHub Pages

- **Vite base path:** set `base: '/lissajous-figures/'` in `vite.config.ts` only when building for Pages. Use `process.env.GITHUB_PAGES === 'true'` (set by the workflow) to toggle, so `npm run dev` / local `preview` continue working with `/`.
- **MathJax asset:** `vue-mathjax-next` loads MathJax scripts — verify it uses relative / CDN paths, not absolute `/`. If it uses `/`, configure it via its plugin options to honor the base. (Confirm during implementation by inspecting `node_modules/vue-mathjax-next` — likely CDN-based, no action needed.)
- **SPA index:** app is client-rendered from `index.html` only — no 404 fallback routing needed (no vue-router).
- **GitHub Actions workflow:** `.github/workflows/deploy.yml`:
  - Triggers on push to `main`.
  - Uses `actions/checkout@v4`, `actions/setup-node@v4` (Node 18), `npm ci`, `npm run test:unit -- --run`, `npm run test:e2e` (optional, may gate or not — see note), `GITHUB_PAGES=true npm run build`, then `actions/upload-pages-artifact@v3` + `actions/deploy-pages@v4`.
  - Pages source in repo settings: "GitHub Actions".
  - Decision: gate deploy on unit tests only (E2E adds 2–3 min and flaky Cypress in CI is out of scope for a one-shot finalization milestone). The E2E suite remains runnable via `npm run test:e2e` locally. Record this choice in the plan.
- **README.md:** add a section with the live URL `https://<github-user>.github.io/lissajous-figures/` (placeholder — fill the user's actual handle during implementation) and a note that pushing to `main` redeploys.

## 3. Source-code structure changes

```
.github/workflows/deploy.yml          (NEW)
cypress.config.ts                     (NEW)
cypress/
  e2e/
    lissajous.cy.ts                   (NEW)
    responsive.cy.ts                  (NEW)
  support/
    e2e.ts                            (NEW)
    commands.ts                       (NEW)
  tsconfig.json                       (NEW — scopes Cypress types away from app)
src/
  App.vue                             (MODIFIED — responsive grid, no fixed canvas size)
  main.ts                             (MODIFIED — dev-only window.__pinia hook)
  components/
    Explanation.vue                   (MODIFIED — min-height instead of height)
    Visualization.vue                 (MODIFIED — ResizeObserver-based square sizing)
    PredefinedConditions.vue          (POSSIBLY MODIFIED — density at xs)
    __tests__/
      PredefinedConditions.spec.ts    (NEW)
      Controls.spec.ts                (MODIFIED — pause/resume dispatch test)
      Visualization.spec.ts           (MODIFIED — downloadButton test)
  models/__tests__/
    InitialConditions.spec.ts         (NEW — parsePhase + *.parse coverage)
  stores/__tests__/
    simulation.spec.ts                (MODIFIED — finish the //TODO list)
README.md                             (MODIFIED — live URL + test instructions)
package.json                          (MODIFIED — cypress, start-server-and-test, @vitest/coverage-v8; test:e2e scripts)
vite.config.ts                        (MODIFIED — conditional base)
vitest.config.ts                      (MODIFIED — exclude cypress/**)
.gitignore                            (MODIFIED — cypress/videos, cypress/screenshots, coverage/)
tsconfig.json / tsconfig.app.json     (POSSIBLY MODIFIED — exclude cypress/)
```

## 4. Data model / API / interface changes

No production data-model changes.

Test / dev-only surface:
- `window.__pinia` exposed in `main.ts` guarded by `import.meta.env.DEV` (and `import.meta.env.MODE === 'test'` if needed) — consumed only by Cypress. Typed in `env.d.ts`.
- `DrawingCanvas` and `Visualization` component props unchanged (width/height remain numbers). The *source* of those numbers moves from a literal in `App.vue` to a `ResizeObserver`-derived ref inside `Visualization.vue`; `DrawingCanvas` sees no interface change.

Public user-facing URL: `https://<user>.github.io/lissajous-figures/` (documented in README, not stored as config).

## 5. Verification approach

Existing and new commands, to be run from project root:

- `npm run type-check` — `vue-tsc` must succeed including the new spec files.
- `npm run lint` — ESLint with `--fix`; no warnings or errors in new code.
- `npm run test:unit -- --run` — Vitest headless; all specs (existing + new) must pass.
- `npm run test:coverage` — generates a coverage report; target is qualitative (every component and every store action/getter exercised), not a numeric threshold (per PRD §9).
- `npm run test:e2e` — `start-server-and-test` boots `vite preview`, runs Cypress headlessly; all specs must pass against the production build.
- `npm run build` — succeeds locally and in CI (typed, no missing assets).
- **Responsive smoke in a real browser:** `npm run dev`, open at 375×667, 768×1024, 1280×800 via Chrome DevTools device emulation. Confirm: no horizontal scroll, canvas remains square, controls tappable, draw/pause/save flow works. Record results in the plan's Implementation step.
- **Deployment verification:** after merging, open the GitHub Actions run, then the live URL. Confirm: app renders, MathJax formulas render, draw + download work, no 404s in the Network tab.

All verification commands are discoverable from `package.json` scripts; no custom tooling is introduced.
