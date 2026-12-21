Pixel Pitch: a pixel-art football club game. Open packs, build a squad, play a league and cups on a timer, grow a
stadium and join a crew.

The rules are in `../core` (pure functions shared with the api, so the app's previews and the server's results always
agree), the server in `../api`, the art in `../art`. Product notes: `docs/products/pixel-pitch/`.

## Run

```bash
pnpm --filter @ld/app-pixel-pitch dev                        # on the mock: plays offline, nothing else to run
VITE_DATA_MODE=live pnpm --filter @ld/app-pixel-pitch dev    # against the api (pnpm --filter @ld/api-pixel-pitch dev)
pnpm --filter @ld/app-pixel-pitch test:unit
pnpm --filter @ld/app-pixel-pitch test:e2e                   # the full suite on the mock
```

`app.meta.ts` feeds the web manifest, `capacitor.config.ts` and `pnpm native:configure`. Settings in `.env.example`.

## How it is built

- The server decides every outcome: packs, rewards, purchases and match results are `@ld/backend` actions, each
  idempotent on the key the client sends. The app previews with the same `core` functions.
- The `*.mock.ts` files in `src/features/game/api` run the same core rules in the browser, for development, tests and
  the offline playtest build (`VITE_MOCK_PERSIST=1`, see "Test APKs" in the repo's `AGENTS.md`), which has playtest
  tools in Settings.
- `replays.html` is a development-only page for looking at match replays on their own (open `/replays.html` under
  `dev`). It is not part of the app or its production build.

## Releases

Each version needs `store-notes/<version>.md` (see `store-notes/README.md`). See `docs/native-release.md`.
