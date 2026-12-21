# Muddle Club room server

The realtime server for Muddle Club rooms: a Cloudflare Worker, and one Durable Object for each room.

The rules are not here. `@ld/roomsnug-core` has them, and its `RoomHost` handles every message. This package is the platform around it: the HTTP routes, WebSockets that hibernate, storage, the alarm, and three optional calls to a product api.

It is a plain Durable Object (`ctx.acceptWebSocket`), not PartyServer. `RoomHost` already does what PartyServer would add (connections, messages, broadcast), so PartyServer would only be a second layer to keep in step with the hibernation API.

## Run it

```bash
pnpm --filter @ld/roomsnug-room dev      # http://localhost:8787
```

Then start the app with `VITE_ROOM_URL=http://localhost:8787`.

`pnpm dev` needs no setup: it allows every origin, allows the development salt (`ALLOW_DEV_SALT=1`), and runs with no api (nobody is banned, nothing unlocks, effects are logged). To set real values locally, copy `.dev.vars.example` to `.dev.vars`. Rooms made in development are kept in `.wrangler/`; delete the folder to clear them.

```bash
pnpm --filter @ld/roomsnug-room test:unit          # code generation, the limiter, hashing, the salt, origins, the api calls
pnpm --filter @ld/roomsnug-room test:integration   # the Worker and room object inside workerd
pnpm --filter @ld/roomsnug-room build              # a dry-run bundle into dist/. Nothing is deployed.
```

## Settings

| Name | Secret | What it is |
| --- | --- | --- |
| `ALLOWED_ORIGINS` | no | Comma separated origins that may call the server. `*` allows all and is for development. The native apps are `capacitor://localhost` (iOS) and `https://localhost` (Android). Not set: no web page is allowed. |
| `DEVICE_SALT` | yes | Mixed into every device hash. Changing it forgets every ban and kick. Required: without it the server answers every request with `503 { error: 'not-configured' }`. |
| `ALLOW_DEV_SALT` | no | `1` lets the server use a built-in development salt when `DEVICE_SALT` is not set. Only `pnpm dev` passes it; never set it on a deployed server. |
| `API_URL` | no | A product api's address, for example `https://api.roomsnug.example`. Leave it unset: Muddle Club has no api today. |
| `API_SECRET` | yes | Shared with the api. Sent as `Authorization: Bearer`. |

`ALLOWED_ORIGINS` is in `wrangler.jsonc`: add the web app's origin there before deploying. Secrets are set with `wrangler secret put <NAME>` and never go in `wrangler.jsonc` (the architecture check refuses them).

The server's own numbers (lookup limit, code blocklist, socket cap) are one object in `src/config.ts`. Game numbers are in core's config.

## Routes

| Route | Answer |
| --- | --- |
| `POST /rooms` | `201 { code, joinToken }`. `429 { error: 'slow-down' }` with `Retry-After`. `503 { error: 'try-again' }` if no free code was found. |
| `GET /rooms/:code` | `200` the room's summary. `404 { error: 'no-room' }` for an unknown or ended room. `429 { error: 'slow-down' }` with `Retry-After`. |
| `GET /rooms/:code/ws?t=<joinToken>` | A WebSocket. `403` wrong token, `404` no room, `429` slowed down, `503 { error: 'room-busy' }` at 40 sockets. |

Any route answers `403 { error: 'bad-origin' }` to a page that is not in `ALLOWED_ORIGINS`. A request with no `Origin` header is let through: it is not from a web page.

A code is accepted in any case. A lookup never creates anything.

**Guessing codes.** Ten failed lookups in a minute from one IP address block that address for a minute, then two, then four, up to fifteen. Both `GET` routes count, since both say whether a code exists. A lookup that finds its room is never counted, so a whole party on one wifi can join. Rooms made are counted the same way and separately: ten a minute from one address.

**On the socket.** Every frame is one JSON text message from core's protocol, and the first must be `hello`. A socket that has not been let in by `hello` within 15 seconds is closed, and at most 16 may be waiting at once (a new one closes the one that has waited longest), so nobody with the code can fill a room with sockets the host cannot see. At most 4 big screens (`spectator`) watch one room; the next is refused with `room-full`. The text `ka` is answered with `ka` by the platform without waking the room: send it to keep a quiet connection open. The JSON `ping` is for clock sync and does wake the room.

The server closes a socket with `4001` (removed by the host), `4003` (too many `hello` messages), `4004` (the room ended; the app stops reconnecting on this one) or `4008` (no `hello` in time; the app reconnects).

## What it would ask an api

Muddle Club has no api: `apps/roomsnug` is the app, its rules (`core`), its content, its brand and art, and this server. The api package that was planned was removed unused, so a deployed room server runs with `API_URL` and `API_SECRET` unset, exactly as `pnpm dev` does. If an api is built, `src/api-contract.ts` is the contract it must answer, with types. Each is a `POST` of JSON to `API_URL` + the path, with `Authorization: Bearer <API_SECRET>`.

| Path | Request | Answer | If the api fails |
| --- | --- | --- | --- |
| `/api/room-server/ban-check` | `{ deviceHash }` | `{ banned: boolean }` | The player is let in. |
| `/api/room-server/entitlements` | `{ buyerSession }` | `{ packIds: string[] }` | Nothing unlocks. |
| `/api/room-server/effects` | `{ roomCode, effect }` | any 2xx | The effect is dropped, with a warning in the log. |

`deviceHash` is SHA-256 of the salt and the device id, as hex. The device id itself is never stored, logged or sent anywhere. `buyerSession` is the buyer's session token as their phone sent it. `effect` is core's `Effect`: a report (both device hashes, and a snapshot of the name or drawing) or an analytics event.

## How a room lives

- The room is saved after every change and the object sleeps whenever nothing is happening. A message, a new socket or the alarm wakes it; it reads the room back and is told who each open socket is (that rides on the socket).
- The alarm is set for the next time the room moves by itself: a deadline, an away player, the idle limit, or a socket's time to say hello.
- When the room ends (two hours idle, or a day old), everyone is sent the ended room, the sockets are closed and the storage is deleted.

## Not done yet

- Nothing has been deployed, and hibernation has only been tested locally (the integration tests evict the object and wake it).
- There is no api, so bans, purchases and reports go nowhere yet (see "What it would ask an api").
- CI does not run `test:integration`.
