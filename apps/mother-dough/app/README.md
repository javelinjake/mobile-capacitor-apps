This app is the starter template for new React mobile apps.

Copy it with `pnpm create:app`. Existing apps do not inherit later template edits. Shared code belongs in `packages/*`.

## Identity

`app.meta.ts` feeds the web manifest, `capacitor.config.ts`, and `pnpm native:configure`.

## Run

```bash
pnpm dev
pnpm cap:dev:android
pnpm cap:dev:ios
pnpm test:e2e         # the full suite, on your machine
pnpm test:e2e:smoke   # the @smoke happy paths, as CI runs them
```

`ios/` and `android/` are added with `cap add` and are not committed in the template until you generate them.

## Offline demo

`features/notes` persists creates through the outbox. The in-memory API (`notes.mock.ts`) upserts on the client id;
`notes.live.ts` sends the same writes to the api app (`apps/<slug>/api`, Payload + Better Auth), whose `notes`
collection is an `ownedCollection` with an idempotent create. Build a real feature the same way: a collection or a
`defineAction` on the api, a `*.live.ts` and a `*.mock.ts` with the same signatures in the app, and the handler
idempotent on the server as well.

## Before a store release

- `store-notes/<version>.md` for each version (see `store-notes/README.md`). A prod release refuses to start without it.
- `VITE_PRIVACY_URL` and `VITE_TERMS_URL` in `.env.production` (see `.env.example`). Settings links to them under
  About, and a prod release refuses to build without them.

## Offline playtest build

`VITE_DATA_MODE=mock VITE_MOCK_PERSIST=1` (with `VITE_ALLOW_MOCK_BUILD=1` for a native build) keeps the mock's data in
localStorage, so it survives the app being closed. See "Test APKs" in the repo's `AGENTS.md`.
