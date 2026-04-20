# lissajous-figures
Visualization of Lissajous figures https://en.wikipedia.org/wiki/Lissajous_curve, simulation of two dimensional harmonic motion

## Testing

- `npm run test:unit` — run the Vitest unit suite in watch mode.
- `npm run test:coverage` — run Vitest once and produce a coverage report.
- `npm run test:e2e` — run the Playwright E2E suite headlessly. The configured `webServer` builds the app with `VITE_E2E=true` and serves it via `vite preview` at `http://localhost:4173`.
- `npm run test:e2e:ui` — open the Playwright UI runner.

The E2E tests live in `tests/e2e/` and rely on a `window.__pinia` hook that is exposed only in dev mode or when the build is produced with `VITE_E2E=true`.
