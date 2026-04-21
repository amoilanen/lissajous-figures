# PRD: Finalize Lissajous Figures Project

## 1. Overview

The Lissajous Figures project is a Vue 3 + Vuetify web application that visualises two‑dimensional harmonic motion (Lissajous curves) on an HTML canvas. Most of the original feature backlog in `./TODO` has been completed. The remaining work, tracked on lines 17–23 of `./TODO`, is to finish the quality and delivery items so the project can be considered "done" and made available publicly.

This PRD scopes the remaining work as a single finalisation milestone covering **test coverage**, **responsive layout**, and **public deployment**.

## 2. Goals & Motivation

- **Quality confidence.** The app already has some Vitest coverage of `DrawingCanvas`, `Visualization`, `Explanation`, `Controls`, and the Pinia `simulation` store. Coverage should be rounded out so the core behaviours of the simulation (state management, user interactions, drawing lifecycle) are protected against regressions.
- **End‑to‑end confidence.** An end‑to‑end test suite should verify that the real user flows — entering parameters, starting a drawing, pausing/resuming, changing speed, selecting a preset, saving the image — work through the full stack in a real browser.
- **Reach.** The app should be usable on the screens real users have: modern iPhones, iPads, and older 15" laptop displays. Today the layout is designed only for a wide desktop viewport and becomes unusable on narrower screens.
- **Sharing.** The project should have a public URL so it can be linked from a portfolio, the README, or shared directly. GitHub Pages, served from this repository, is the preferred host because it does not require additional infrastructure.

## 3. In Scope

The following remaining TODO items must be completed:

1. **Unit tests for state management** (`./TODO` line 17).
2. **Unit tests for components using Vitest + Vue Test Utils** (`./TODO` line 18).
3. **End‑to‑end tests using Cypress** (`./TODO` line 19).
4. **Responsive layout** — works on iPad, iPhone, and smaller 15" older displays (`./TODO` line 21).
5. **Deployment to public hosting** — preferred target is GitHub Pages for this repository (`./TODO` line 23).

## 4. Out of Scope

- New simulation features, new physics, or changes to the maths behind Lissajous curves.
- Visual redesign beyond what is necessary to make the existing controls / canvas / formula explanation readable at the required screen sizes.
- Backend services, analytics, user accounts, persistence beyond what the app already does in memory / local state.
- Replacing the test runner, component library, or build tool. The existing Vitest + Vuetify + Vite setup is kept.

## 5. Users & Use Cases

- **Primary user:** someone viewing the deployed app on a desktop, laptop, tablet, or phone to explore Lissajous curves interactively. They should be able to enter parameters, start and stop the drawing, change speed, pick a preset, and save the image on any of the supported screen sizes.
- **Secondary user:** a contributor (the project owner) running `npm test` and the Cypress suite locally, or relying on them as a regression gate before deployment.

## 6. Functional Requirements

### 6.1 State‑management unit tests
- Cover the Pinia `simulation` store: initial state, every action that mutates state, every getter, and the behaviour when a user changes inputs while a drawing is running.
- Exercise parsing of textual inputs that include `pi`, `pi / 2`, `pi / 4`, etc., so the input‑normalisation logic is pinned down.
- Cover the speed presets ("normal", "x10", "x100") and the transitions between Draw / Stop / Resume states described on `./TODO` lines 11–13.

### 6.2 Component unit tests
- Each component under `src/components/` (`Controls`, `DrawingCanvas`, `Explanation`, `PredefinedConditions`, `Visualization`) has a Vitest + `@vue/test-utils` spec that verifies its observable behaviour: rendered output for representative props, emitted events on user interaction, and integration with the Pinia store through `@pinia/testing`.
- Existing specs are extended rather than rewritten where they already cover a component.
- `PredefinedConditions` gains a spec (it does not currently have one) that verifies selecting a preset updates the store with the expected parameters.
- Running `npm run test:unit` and `npm run test:coverage` succeeds locally without manual setup.

### 6.3 End‑to‑end tests
- A Cypress suite is added to the repository with at least these scenarios on a desktop viewport:
  - Load the app and see the controls, formula explanation, and empty canvas.
  - Enter valid numeric and `pi`‑based inputs and start a drawing; the canvas receives drawing calls.
  - Stop and resume a drawing, and verify the button label reflects the current state.
  - Change speed while a drawing is active and verify it continues at the new speed.
  - Pick a preset from `PredefinedConditions` and verify the inputs update and a drawing can start.
  - Save the image and verify a download is triggered.
- A script (e.g. `npm run test:e2e`) runs the suite headlessly. Documentation in `README.md` explains how to run it interactively.

### 6.4 Responsive layout
- The app is fully usable at three reference breakpoints without horizontal scrolling and without controls or canvas being clipped:
  - **Phone:** iPhone‑class viewport ~375×667 CSS px.
  - **Tablet:** iPad‑class viewport ~768×1024 CSS px (both orientations).
  - **Small laptop:** 1280×800 / 1366×768 (older 15" displays).
- On narrow viewports (phone / portrait tablet) the controls + formula explanation and the canvas stack vertically. On wider viewports they sit side by side as today.
- The drawing canvas scales to fit the available width while remaining square, so Lissajous curves are not stretched.
- Touch targets (buttons, inputs, preset chips) remain large enough to tap comfortably on a phone.

### 6.5 Deployment
- The production build is published on a public URL. GitHub Pages serving this repository is the preferred mechanism.
- The deployment is reproducible: a documented command or GitHub Actions workflow takes the repository from a fresh clone to a deployed site without manual steps beyond committing and pushing.
- The deployed build works with the Vite asset paths required by the hosting subpath (e.g. `https://<user>.github.io/lissajous-figures/`) — no broken JS/CSS/font/MathJax asset requests.
- The `README.md` is updated with a link to the live app and brief instructions on how deployment happens.

## 7. Non‑Functional Requirements

- **No regressions** in existing features listed as DONE/OK in `./TODO`.
- **Accessibility:** keep existing Vuetify accessible defaults; new responsive changes must not remove keyboard focus or labels.
- **Privacy:** the deployed build does not add third‑party trackers or analytics.
- **Performance:** the deployed bundle loads and becomes interactive on a typical phone connection in a reasonable time; no obvious regressions vs. today's dev build. Specific budgets are a technical‑spec concern.

## 8. Acceptance Criteria

- All items on `./TODO` lines 17–23 are marked complete.
- `npm run test:unit` passes and covers the store and every component under `src/components/`.
- The Cypress suite passes headlessly from a fresh clone using a documented command.
- The app is demonstrably usable — visually and interactively — on an iPhone‑class viewport, an iPad‑class viewport, and a 1280×800 laptop viewport.
- A public URL for the app is documented in `README.md` and loads the working build.

## 9. Open Questions & Assumptions

The following decisions were made without explicit user confirmation. They are reasonable defaults and can be revisited during the technical‑spec step.

- **Hosting target:** GitHub Pages for this repository, per the task description ("maybe GitHub Pages for this repo?"). Assumed acceptable.
- **E2E framework:** Cypress, because `./TODO` line 19 names it explicitly.
- **Coverage target:** round out coverage of public behaviours for the store and every component. No numeric coverage threshold is enforced — quality of the scenarios matters more than a percentage.
- **Responsive strategy:** use Vuetify's existing grid/breakpoint system rather than introducing a new CSS framework.
- **Deployment automation:** a GitHub Actions workflow that builds and publishes to the `gh-pages` branch (or Pages' built‑in "Deploy from a branch" / "GitHub Actions" source) is acceptable; specifics belong in the technical spec.
