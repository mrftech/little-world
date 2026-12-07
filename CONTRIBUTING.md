# Contributing to LittleWorld

Thank you for helping. This app is for very young children, so calm and safe come first.

## Good first contributions

- **Bangla wording and pronunciation.** The names live in `src/domain/bangla.ts`. Open a
  "Name or voice correction" issue; you do not need to write code.
- Accessibility, small-screen layout and bug fixes.

For a new feature or world, please open an issue first so we can agree on it.

## Setup

Node 22.22 or newer and pnpm 11.6.0. Use pnpm only; keep `pnpm-lock.yaml` as the one lockfile.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

## Ground rules

- Frontend only: no backend, database, analytics, ads or runtime network services.
- Use the controls in `src/components/ui`. No browser `alert`/`confirm`/`prompt`, native
  pickers or `title` tooltips.
- Use `Text`, `Heading` and the type roles in `src/styles/typography.css`.
- No timers, scores or failure states in children's play.
- Everything must work with touch, mouse and keyboard, and respect reduced motion.

The full rules are in [AGENTS.md](AGENTS.md).

## Pull requests

1. Keep each pull request to one change.
2. Run `pnpm run typecheck`, `pnpm run lint`, `pnpm test` and `pnpm run build`.
   Run `pnpm run test:e2e` when behaviour changes.
3. Include screenshots for anything visible, on a phone-sized and a wide screen.

## Licensing of contributions

Code and documentation you contribute are licensed under the [MIT licence](LICENSE).
By contributing a picture or sound you confirm you have the right to give it, and you grant
the project owner permission to use and distribute it under [LICENSE-ASSETS.md](LICENSE-ASSETS.md).
Please do not add third-party media without saying where it came from and under what terms.
