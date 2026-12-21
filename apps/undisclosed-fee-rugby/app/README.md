Undisclosed Fee: Rugby. The rugby union edition of Undisclosed Fee: the same daily quiz, with rugby's questions, words
and green.

The game is not here. Its screens are `@ld/undisclosed-fee-client` (`apps/undisclosed-fee/client`), its rules and this
edition's words are `@ld/undisclosed-fee-core` (`editions/rugby.ts`), and its server is `@ld/undisclosed-fee-server`.
This folder is the app's identity (`app.meta.ts`), theme, native projects and store notes; the questions are in
`../content` and the api in `../api`. Product notes: `docs/products/undisclosed-fee/HANDOVER.md`.

## Run

```bash
pnpm --filter @ld/app-undisclosed-fee-rugby dev                       # on the mock: plays offline with computer mates
VITE_DATA_MODE=live pnpm --filter @ld/app-undisclosed-fee-rugby dev   # against the api (pnpm --filter @ld/api-undisclosed-fee-rugby dev)
pnpm --filter @ld/app-undisclosed-fee-rugby test:unit
pnpm --filter @ld/app-undisclosed-fee-rugby test:e2e                  # a day's play on the mock
```

Both editions' apis use port 3001 on this computer, so run one at a time.

`app.meta.ts` feeds the web manifest, `capacitor.config.ts` and `pnpm native:configure`. Settings in `.env.example`.
`pnpm --filter @ld/app-undisclosed-fee-rugby brand:build` redraws the icons from the shared logo.

## Releases

Each version needs `store-notes/<version>.md` (see `store-notes/README.md`) and, for production, `VITE_PRIVACY_URL`
and `VITE_TERMS_URL` (shown in Settings under About). See `docs/native-release.md`.
