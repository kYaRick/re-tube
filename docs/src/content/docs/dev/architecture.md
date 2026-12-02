---
title: Architecture
description: How the Re-Tube source is organized.
---

## 🛠️ Stack

| Task                 | Tool                                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| Runtime and packages | [Bun](https://bun.sh)                                                                          |
| Language             | TypeScript                                                                                     |
| Userscript build     | [Vite](https://vite.dev) + [vite-plugin-monkey](https://github.com/lisonge/vite-plugin-monkey) |
| Lint and format      | [Biome](https://biomejs.dev)                                                                   |
| Unit tests           | [Vitest](https://vitest.dev) + happy-dom                                                       |
| E2E tests            | [Playwright](https://playwright.dev) (Chromium and Firefox)                                    |
| Documentation        | [Astro Starlight](https://starlight.astro.build)                                               |
| Tasks                | [just](https://just.systems)                                                                   |

## 📁 Layout

```
src/
  core/        config, settings, presets, flags, runtime loop, DOM helpers
  ui/          settings panel, command palette, subscriptions window
  styles/      Fluent & classic layout theme CSS
  features/    feature contract directory (ready for stage 3 split)
  main.ts      entry point
legacy/        v2.9.0 single-file baseline kept for comparison tests
tests/         unit (Vitest), e2e (Playwright), and live checks
docs/          this site
```

## 🔄 Migration status

All features now run natively from TypeScript modules under `src/core/` and `src/ui/` via `src/main.ts`.
The `legacy/youtube-classic-plus.user.js` file stays as the v2.9.0 reference baseline for E2E comparison tests until each domain moves into `src/features/<name>/`.

## ⚙️ Runtime

1. At `document-start`, `initFlags()` locks YouTube experiment flags before YouTube reads them.
2. Settings load from `localStorage` via `loadSettings()` (migrations by `_v`) and apply root CSS classes.
3. A `MutationObserver` and a `ResizeObserver` schedule a debounced idle pass in `src/core/runtime.ts`.
4. Each step runs inside `try/catch`. Errors and per-step timings go to `collectDiagnostics()` without stopping other steps.

## 🎯 Selectors

YouTube CSS selectors currently live alongside their steps in `src/core/runtime.ts`, `src/core/config.ts`, and `src/ui/`. Centralizing them into `src/core/selectors.ts` with selector match counts in diagnostics is planned on the [roadmap](../../roadmap/).

## 📌 Rules

- Code, comments, setting names and hints are in English. Cyrillic is allowed only in recognition data (spam phrases, button labels, counter suffixes).
- Build DOM with `h()` and `icon()`. YouTube enforces Trusted Types, so `innerHTML` fails. A Biome plugin blocks it.
- Keep the `ytc-` class prefix and the `ytc:settings:v2` storage key. Changing them breaks saved settings.
