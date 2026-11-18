# LittleWorld repository instructions

- Use **pnpm exclusively** for dependency installation and project commands. Use the version pinned in `package.json`.
- Keep `pnpm-lock.yaml` as the only dependency lockfile. Do not generate npm or Yarn lockfiles.
- Install with `pnpm install --frozen-lockfile`; use `pnpm run <script>` and `pnpm exec <tool>`.
- Keep the application frontend-only, following `docs/blueprint/`. No backend or database is part of the MVP.
- Use app-styled reusable controls from `src/components/ui` everywhere. Keep raw interactive HTML and headless-library imports inside these primitives; retain semantic HTML, accessible names, keyboard support, and focus management.
- Do not use browser alert/confirm/prompt dialogs, native dropdown/range/picker UI, native validation bubbles, or `title` tooltips. Use app-owned UI and inline feedback; forms must use `noValidate` and app validation. Browser/OS fullscreen and permission surfaces remain browser-owned.
- Use `Text`/`Heading` and the semantic roles in `src/styles/typography.css`. Keep font families, weights, sizes, line heights, and tracking in that system rather than adding per-page overrides. Preserve the user's root text size.
- Fonts are checked-in, same-origin WOFF2 assets with licenses and pinned hashes in `public/fonts`. Normal builds must not download fonts. Use `pnpm run fonts:build` only for explicit font regeneration; preserve the derivative naming and font/offline budgets.
- The user-authorized optional Windows prototype lives in `desktop/`. It wraps the same static React build with WebView2, adds no server/database, and makes no registry-policy changes. Use the pnpm `desktop:*` scripts with the pinned project-local SDK. Its native guard handles Windows/function/lock/modifier and other delivered system keys; ordinary typing/navigation keeps the existing DOM path. Keep Escape, accessible controls and shape movement intact. Distinguish native policy checks, injected-key verification, and physical-keyboard acceptance evidence.
