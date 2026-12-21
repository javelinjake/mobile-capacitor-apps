# Muddle Club

(First called Roomsnug: the folder, packages and room server keep that slug. The bundle id is `uk.co.lewisdigital.muddleclub`.)

Party games for up to 12 players on their own phones. Thirteen games, from Quick Quiz and Doodle Relay to Hold My Tea
and Lost Property Office, listed in the lobby by kind: quick ones, out loud, draw and build, steady hands, all
together. Web first (a PWA), with Capacitor shells for the stores.

- Rules and the room protocol: `../core`. Themes, offers, question packs and each game's decks: `../content`. The
  realtime room (Cloudflare Worker and Durable Object): `../room`.
- `app.meta.ts` feeds the web manifest, `capacitor.config.ts` and `pnpm native:configure`.
- Every colour comes from a theme file (`../content/themes/*.json`) through the CSS variables set by
  `src/lib/theme/apply-theme.ts`. A lint rule bans colour values in `src`, and a test checks each theme's contrast.

## Adding a game

A game is a module, and the room reaches it only through the registry. Nothing else in the room changes.

1. Core: `../core/src/games/<kind>/` with `types.ts`, `config.ts` (every number), `rules.ts` (pure, no clock or
   `Math.random`) and `module.ts`. Add the kind to `GAME_KINDS`, the state and view unions, the config, the registry,
   its messages to `protocol.ts`, and a getter to `../core/tests/helpers.ts`. The conformance test then runs for it.
2. Content, if it has any: `../content/games/<kind>.json`, a schema in `../content/src/games.ts`, and a content test.
   Secret decks never reach a live build.
3. App: words in `src/config/games.ts`, screens in `src/pages/room/game-screens.tsx`, an icon in
   `src/components/boxlid/GameIcons.tsx`, the screens in `src/features/<kind>/`, and a pretend player in
   `src/lib/room/mock/brains/`. `tests/unit/games.spec.ts` plays every game to the end with pretend players.

A game that changes many times a second (a running score) marks those messages `quiet`: the room keeps the change
and sends it round on the game's beat (`wakeAt`), not on every message.

## Run

```bash
pnpm dev                 # mock mode: a practice room in the browser, with pretend players
pnpm test:e2e
```

Mock mode needs no server. A live build needs `VITE_DATA_MODE=live` and `VITE_ROOM_URL` (the room server). There is no
api, so no api address: on Vercel and in store builds only `VITE_ROOM_URL` (https) is required.
