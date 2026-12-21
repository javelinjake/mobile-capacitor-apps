Undisclosed Fee: a daily football transfer quiz. Five questions a day, 30 seconds each, one go. Every answer is a
signing whose fee depends on how many players gave it, so the rarer the right answer, the cheaper it is, and a wrong
or missing one is a £50m panic buy. The lowest spend wins the day; leagues of mates compare their windows on deadline
day.

The rules are in `../core` (shared with the api, so the app's previews and the server's results always agree), the
question bank in `../content`, the server in `../api`. Product notes: `docs/products/undisclosed-fee/reference/HANDOVER.md`.

## Run

```bash
pnpm --filter @ld/app-undisclosed-fee dev                       # on the mock: plays offline with computer mates
VITE_DATA_MODE=live pnpm --filter @ld/app-undisclosed-fee dev   # against the api (pnpm --filter @ld/api-undisclosed-fee dev)
pnpm --filter @ld/app-undisclosed-fee test:unit
pnpm --filter @ld/app-undisclosed-fee test:e2e                  # the main journey on the mock
```

`app.meta.ts` feeds the web manifest, `capacitor.config.ts` and `pnpm native:configure`. Settings in `.env.example`.

## How it is built

- Played online: the server serves each question, starts its clock and scores the answer, so nothing is queued
  offline. Every screen still opens from the cached copy (TanStack Query, persisted per user).
- No sign-up to play: the first launch makes a guest account. Settings offers saving it as an account.
- `src/lib/game/mock` runs the same core rules in the browser, for development, tests and the offline playtest build
  (`VITE_MOCK_PERSIST=1`, see "Test APKs" in the repo's `AGENTS.md`), which has playtest tools in Settings.

## Releases

Each version needs `store-notes/<version>.md` (see `store-notes/README.md`) and, for production, `VITE_PRIVACY_URL`
and `VITE_TERMS_URL` (shown in Settings under About). See `docs/native-release.md`.
