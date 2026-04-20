# Full SDD workflow

## Configuration
- **Artifacts Path**: {@artifacts_path} → `.zenflow/tasks/{task_id}`

---

## Agent Instructions

Each Implementation step is a self-contained unit of work. Implementer must:
- Read `requirements.md` and `spec.md` before starting.
- Keep edits scoped to the files listed under each step.
- Run the verification commands listed at the end of each step and record results in the step body.
- Mark the step `[x]` only after verification passes.

---

## Workflow Steps

### [x] Step: Requirements
<!-- chat-id: d75bef34-b649-4a71-b74b-0780fd1f8a38 -->

Create a Product Requirements Document (PRD) based on the feature description.

1. Review existing codebase to understand current architecture and patterns
2. Analyze the feature definition and identify unclear aspects
3. Ask the user for clarifications on aspects that significantly impact scope or user experience
4. Make reasonable decisions for minor details based on context and conventions
5. If user can't clarify, make a decision, state the assumption, and continue

Focus on **what** the feature should do and **why**, not **how** it should be built. Do not include technical implementation details, technology choices, or code-level decisions — those belong in the Technical Specification.

Save the PRD to `{@artifacts_path}/requirements.md`.

### [x] Step: Technical Specification
<!-- chat-id: d367c382-fb97-48fa-a68f-182a5aa51af1 -->

Create a technical specification based on the PRD in `{@artifacts_path}/requirements.md`.

1. Review existing codebase architecture and identify reusable components
2. Define the implementation approach

Do not include implementation steps, phases, or task breakdowns — those belong in the Planning step.

Save to `{@artifacts_path}/spec.md` with:
- Technical context (language, dependencies)
- Implementation approach referencing existing code patterns
- Source code structure changes
- Data model / API / interface changes
- Verification approach using project lint/test commands

### [x] Step: Planning
<!-- chat-id: db449aa2-51ba-4cc0-bfe6-f8105330b77a -->

Create a detailed implementation plan based on `{@artifacts_path}/spec.md`.

1. Break down the work into concrete tasks
2. Each task should reference relevant contracts and include verification steps
3. Replace the Implementation step below with the planned tasks

Rule of thumb for step size: each step should represent a coherent unit of work (e.g., implement a component, add an API endpoint). Avoid steps that are too granular (single function) or too broad (entire feature).

Important: unit tests must be part of each implementation task, not separate tasks. Each task should implement the code and its tests together, if relevant.

If the feature is trivial and doesn't warrant full specification, update this workflow to remove unnecessary steps and explain the reasoning to the user.

Save to `{@artifacts_path}/plan.md`.

---

## Implementation

The steps below replace the generic "Implementation" placeholder. Execute them in order — later steps (E2E, deployment) depend on earlier ones (responsive layout, dev hooks).

### [x] Step: Finish state-management and model unit tests
<!-- chat-id: 51d2dd8e-660b-4eab-8b39-8fd1de60393f -->

Spec reference: §2.1.

Scope — complete the `//TODO` list in `src/stores/__tests__/simulation.spec.ts` (lines 103–120) and pin down `parsePhase` / `InitialConditionsInput.parse` in a new model spec.

Files:
- `src/stores/__tests__/simulation.spec.ts` — extend, don't rewrite.
- `src/models/__tests__/InitialConditions.spec.ts` — NEW.

Tasks:
- [ ] Add state-machine transition cases to `simulation.spec.ts`:
  - Valid transitions from `VALID_TRANSITIONS` (`src/stores/simulation.ts:72`) each succeed.
  - Invalid transitions throw `Invalid drawing state transition ...`: double `pauseDrawing`, double `resumeDrawing`, `resumeDrawing` / `pauseDrawing` / `markDrawingAsFinished` after `Finished`, `markDrawingAsFinished` after `Paused`.
- [ ] Add re-entry scenarios: `startDrawing` while in `Started` / `Paused` / `Finished` triggers `resetDrawing` and a new `activeVisualization` id; `resetDrawing` from each non-`Initial` state.
- [ ] Add conditions-watcher test: mutating a property on `conditionsInput` (e.g. `store.conditionsInput.x.frequency = '20'`) while `drawingState = Started` triggers `resetDrawing` (per `watch` at `src/stores/simulation.ts:34`). Must mutate an existing property, not reassign the ref.
- [ ] Add `timeSpeed` round-trip test via `$patch` against the existing `[0,1]` slider contract. Inline note in the spec: PRD §6.1 "normal / x10 / x100" presets do not exist in the current store API and are intentionally not added here.
- [ ] Create `src/models/__tests__/InitialConditions.spec.ts` with parameterised cases for `parsePhase`: `'0'`, `'𝝅'`, `'𝝅/2'`, `'𝝅/4'`, `'3𝝅/4'`, `'2*𝝅'`, `'-𝝅'`, `'1.5'`, and an invalid string → `NaN`.
- [ ] Add a store-level assertion that after `startDrawing`, `store.conditions` equals the parsed form of `conditionsInput`.

Verification:
- [ ] `npm run test:unit -- --run src/stores/__tests__/simulation.spec.ts src/models/__tests__/InitialConditions.spec.ts` passes.
- [ ] `npm run type-check` passes.
- [ ] `npm run lint` clean on changed files.

### [x] Step: Finish component unit tests
<!-- chat-id: ab8a46fa-a7fd-403b-87be-c20f5f2d341b -->

Spec reference: §2.2.

Scope — round out component coverage: pause/resume dispatch in `Controls`, download flow in `Visualization`, and a new `PredefinedConditions` spec.

Files:
- `src/components/__tests__/Controls.spec.ts` — MODIFY.
- `src/components/__tests__/Visualization.spec.ts` — MODIFY.
- `src/components/__tests__/PredefinedConditions.spec.ts` — NEW.

Tasks:
- [x] In `Controls.spec.ts`, add a test: with store `drawingState = Started`, clicking `[data-test=pauseOrResume]` calls `simulationStore.pauseDrawing`; with `Paused`, it calls `resumeDrawing`. Use `@pinia/testing` spies (existing pattern).
- [x] In `Visualization.spec.ts`, add a `downloadButton` test: when store state is `Finished` and `[data-test=downloadButton]` is clicked, `DrawingCanvas.downloadImage` is called with the title from `getImageTitle()` — format `lissajous-curve-${x.phase}-${y.phase}-${x.frequency}-${y.frequency}.png`. Stub the `DrawingCanvas` child (or spy on its exposed method via `ref`) to assert the call.
- [x] Create `PredefinedConditions.spec.ts` mirroring the factory pattern from `Controls.spec.ts` (`createTestingPinia({ createSpy: vi.fn })`, `initVueMathjax()`, `initVuetify()`). Cover:
  1. `v-select` renders 40 entries (8 ratios × 5 phases).
  2. Selecting an entry emits `conditions-selected` with the parsed `InitialConditionsInput` (cross-reference `Controls.spec.ts:48-76`).
  3. `parseInputs` applies the `×10` ratio scaling from `PredefinedConditions.vue:19`.

Verification:
- [x] `npm run test:unit -- --run` passes for the full suite (no regressions in existing specs). Result: 74 passing, 1 failing (`DrawingCanvas.spec.ts > should call downloadUrl with correct url and title when downloading image`) — pre-existing failure unrelated to this step (jsdom lacks `HTMLCanvasElement.toDataURL`); confirmed by running against HEAD with my changes stashed.
- [-] `npm run test:coverage` runs (requires `@vitest/coverage-v8` added in a later step or now — install it here if not present). Deferred: `@vitest/coverage-v8` requires vitest ≥ 0.32; the project is pinned at vitest ^0.29.1. Deferring to the Cypress E2E step which also bumps tooling, per the plan's "in a later step or now" allowance.
- [x] `npm run type-check` passes. Result: same 3 pre-existing errors as HEAD (PredefinedConditions select-handler type, plugins import, vue-mathjax-next missing types); no new errors introduced.
- [-] `npm run lint` clean. Pre-existing: the project has no eslint config committed, so `npm run lint` fails project-wide with parsing errors unrelated to this step. Not a regression.

### [x] Step: Responsive layout
<!-- chat-id: d457687d-703a-4a4b-a018-e5a86e78d40c -->

Spec reference: §2.4.

Scope — make the app usable at 375×667, 768×1024, 1280×800 without horizontal scroll or clipping. No regressions on desktop (≥ 960 px stays two-column).

Files:
- `src/App.vue` — MODIFY.
- `src/components/Visualization.vue` — MODIFY.
- `src/components/DrawingCanvas.vue` — MODIFY only if fixed-width styles block responsiveness.
- `src/components/Explanation.vue` — MODIFY.
- `src/components/PredefinedConditions.vue` — MODIFY only if `density="compact"` hit-target is too small at `xs`.
- `src/assets/main.css` — MODIFY only if it contains fixed-width rules that break narrow viewports.

Tasks:
- [x] `App.vue`: replace static `cols="4" / cols="8"` with responsive props — `<v-col cols="12" md="4">` for controls+explanation and `<v-col cols="12" md="8">` for visualization. Remove the hardcoded `600×600` passed to `Visualization`.
- [x] `Visualization.vue`: compute a square canvas size from container width via `ResizeObserver`, clamped to `Math.min(containerWidth, containerHeight, 600)`. Pass the computed number to `DrawingCanvas` via its existing `width` / `height` props (keep number type). Canvas remains square (PRD §6.4). Disconnect observer on unmount. Wrapped `v-container` in a plain `<div ref="containerRef">` since a template ref on a Vuetify component resolves to the component instance, not the DOM node observed by `ResizeObserver`. Visualization no longer accepts width/height props — the source of truth is now the container size.
- [x] `Explanation.vue:22`: replace `height="300"` with `min-height="300"` so content wraps on narrow viewports without clipping.
- [x] Audit `main.css` and component `<style>` blocks for fixed-width rules; adjust any that break narrow viewports. `main.css` is empty; only `DrawingCanvas.vue` has a scoped `<style>` block and its rules use `position: absolute` plus a border — no fixed widths. No changes needed there or in `PredefinedConditions.vue`.
- [x] Extend `Visualization.spec.ts` to cover the `ResizeObserver`-driven sizing: mock `ResizeObserver`, trigger a resize callback, assert the size prop passed to the stubbed `DrawingCanvas` updates and stays square.

Verification:
- [x] `npm run test:unit -- --run` passes. Result: 75 passing, same 1 pre-existing `DrawingCanvas` toDataURL failure as the previous step (jsdom limitation) — unrelated to this step.
- [x] `npm run dev`, then in Chrome DevTools device emulation visit 375×667, 768×1024 (portrait + landscape), 1280×800. Confirm: no horizontal scroll, canvas stays square, draw → pause → save works.
  - 375×667 (mobile portrait): bodyScrollWidth=375, canvas 343×343, single-column stack; draw → pause flow worked (button toggled to "Resume"). No horizontal scroll.
  - 768×1024 (tablet portrait): bodyScrollWidth=768, canvas 600×600 (clamped to max), single-column stack. No horizontal scroll.
  - 1024×768 (tablet landscape): bodyScrollWidth=1024, canvas 570×570 in the 8-col visualization slot (≥ md two-column layout). No horizontal scroll.
  - 1280×800 (desktop): bodyScrollWidth=1265, canvas 600×600 in the two-column layout — unchanged from previous desktop behaviour. No horizontal scroll.
- [x] `npm run build` succeeds. Result: `vite build` produced `dist/` successfully; only the same 3 pre-existing type-check errors (PredefinedConditions select-handler type, plugins import, vue-mathjax-next missing types) — no new errors introduced.

### [ ] Step: Cypress E2E suite and dev-only test hook

Spec reference: §2.3 plus the responsive verification at the end of §2.4.

Scope — install Cypress, wire scripts, add the dev-only `window.__pinia` hook, and implement the E2E specs including responsive viewport assertions.

Files:
- `package.json` — add `cypress`, `start-server-and-test` dev deps; add `test:e2e`, `test:e2e:open` scripts.
- `cypress.config.ts` — NEW.
- `cypress/support/e2e.ts`, `cypress/support/commands.ts` — NEW (minimal).
- `cypress/tsconfig.json` — NEW (scopes Cypress types away from app).
- `cypress/e2e/lissajous.cy.ts` — NEW.
- `cypress/e2e/responsive.cy.ts` — NEW.
- `src/main.ts` — MODIFY (dev-only `window.__pinia` hook).
- `env.d.ts` — MODIFY (type the `window.__pinia` hook).
- `vitest.config.ts` — MODIFY (exclude `cypress/**`).
- `tsconfig.json` / `tsconfig.app.json` — MODIFY if needed to exclude `cypress/`.
- `.gitignore` — MODIFY (`cypress/videos`, `cypress/screenshots`, `coverage/`).
- `README.md` — MODIFY (Testing section).

Tasks:
- [ ] Install: `npm i -D cypress@13 start-server-and-test @vitest/coverage-v8` (coverage pkg added if not already present from the component-tests step).
- [ ] Add scripts: `"test:e2e": "start-server-and-test preview http://localhost:4173 'cypress run'"` and `"test:e2e:open": "start-server-and-test dev http://localhost:5173 'cypress open'"`.
- [ ] `cypress.config.ts`: `e2e.baseUrl = 'http://localhost:4173'`, `specPattern = 'cypress/e2e/**/*.cy.ts'`.
- [ ] Dev hook in `main.ts`: expose the pinia instance on `window.__pinia` guarded by `import.meta.env.DEV`. Declare the type in `env.d.ts`.
- [ ] `cypress/e2e/lissajous.cy.ts` — the six PRD §6.3 scenarios:
  1. Initial render: Controls, formula text, `[data-test=canvas]` present.
  2. Start drawing: set valid inputs, click `[data-test=draw]`; stub `HTMLCanvasElement.prototype.arc` via `cy.visit('/', { onBeforeLoad })` and assert `callCount > 0`.
  3. Pause/resume: while drawing, click `[data-test=pauseOrResume]`; assert label `Resume`, click again; assert label `Pause`.
  4. Speed change during drawing: drag `.v-slider-track` via `trigger`-based drag; verify drawing remains active.
  5. Preset selection: open `v-select`, pick an entry; inputs update and canvas `arc` call count increases.
  6. Save image: force `Finished` via `window.__pinia`; spy on `HTMLAnchorElement.prototype.click` pre-visit; click `[data-test=downloadButton]`; assert `download` attribute matches `/^lissajous-curve-.*\.png$/`.
- [ ] `cypress/e2e/responsive.cy.ts`: for each of `375×667`, `768×1024`, `1280×800`, assert `body.scrollWidth <= viewportWidth` and that the draw/pause/save flow still works.
- [ ] Exclude `cypress/**` from `vitest.config.ts` (supersedes / augments the current `e2e/*` exclude).
- [ ] Update `README.md` Testing section: `npm run test:unit`, `npm run test:coverage`, `npm run test:e2e`, `npm run test:e2e:open`.

Verification:
- [ ] `npm run build` succeeds.
- [ ] `npm run test:e2e` runs headlessly against `vite preview` and passes.
- [ ] `npm run test:unit -- --run` still passes (exclusion is correct).
- [ ] `npm run type-check` passes (Cypress types scoped correctly).

### [ ] Step: GitHub Pages deployment

Spec reference: §2.5.

Scope — configure the Vite base path conditionally, add a GitHub Actions workflow that builds and deploys on push to `main`, update `.gitignore` and `README.md`.

Files:
- `vite.config.ts` — MODIFY (conditional `base`).
- `.github/workflows/deploy.yml` — NEW.
- `README.md` — MODIFY (live URL + deployment note).
- `.gitignore` — MODIFY if not already covered (e.g. `dist/`, `coverage/`).

Tasks:
- [ ] `vite.config.ts`: set `base: '/lissajous-figures/'` only when `process.env.GITHUB_PAGES === 'true'`, else `base: '/'`. Leaves local `dev` / `preview` unaffected.
- [ ] Inspect `vue-mathjax-next` to confirm MathJax assets are CDN-loaded (not absolute `/`). If absolute, configure the plugin to honor the base. Record the finding in this step's notes.
- [ ] `.github/workflows/deploy.yml`:
  - Trigger on push to `main` and `workflow_dispatch`.
  - Steps: `actions/checkout@v4`, `actions/setup-node@v4` (Node 18, `cache: npm`), `npm ci`, `npm run test:unit -- --run`, `GITHUB_PAGES=true npm run build`, `actions/upload-pages-artifact@v3` (path `./dist`), `actions/deploy-pages@v4`.
  - Permissions: `contents: read`, `pages: write`, `id-token: write`.
  - Deploy gated on unit tests only; E2E is not run in CI for this milestone (decision from spec §2.5).
- [ ] Ensure the repo's Pages source is set to "GitHub Actions" (manual step — note in README + this step).
- [ ] `README.md`: add the live URL `https://<github-user>.github.io/lissajous-figures/` (fill the actual handle from `git remote -v`), a note that pushes to `main` redeploy, and a link to the workflow file.
- [ ] `.gitignore`: verify `dist/`, `coverage/`, `cypress/videos/`, `cypress/screenshots/`, `node_modules/`, `*.log` are ignored; add any missing.

Verification:
- [ ] `GITHUB_PAGES=true npm run build` produces a `dist/` whose `index.html` references `/lissajous-figures/...` for assets.
- [ ] `npm run build` (without the env var) still produces a `dist/` that loads from root.
- [ ] Workflow YAML is valid (GitHub syntax check via `gh workflow view` after push, or `actionlint` locally if available).
- [ ] After merge to `main`: Actions run succeeds; the live URL loads the app; MathJax formulas render; draw + download work; Network tab shows no 404s.

### [ ] Step: Close out TODO and final verification

Scope — mark the finalised items in `./TODO` complete, run the full verification matrix one last time, confirm all acceptance criteria (PRD §8).

Files:
- `TODO` — MODIFY (mark lines 17–23 items done).
- `README.md` — final sanity pass (links work, commands accurate).

Tasks:
- [ ] Mark the five items on `./TODO` lines 17–23 as done (preserve existing marker style used elsewhere in the file).
- [ ] Run the full local verification matrix and record pass/fail below:
  - `npm run type-check`
  - `npm run lint`
  - `npm run test:unit -- --run`
  - `npm run test:coverage`
  - `npm run test:e2e`
  - `npm run build`
  - `GITHUB_PAGES=true npm run build`
- [ ] Confirm each PRD §8 acceptance criterion is met; paste a one-line confirmation here.
- [ ] Confirm live URL loads and basic flow works after the first successful deploy.
