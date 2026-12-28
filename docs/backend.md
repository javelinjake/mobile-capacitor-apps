# Backend

Each app has its own backend, `apps/<slug>/api`: Next.js hosting Payload (data and admin) and Better Auth (sign-in), on Postgres. No public pages. It is built from `@ld/backend`.

## Why one backend per app

Each app has its own database, accounts, admin and blast radius, and a client's data never shares a table with another's. Privacy comes from owner-scoped access rules, not from tenant plugins.

## Accounts

Better Auth stores its data in Payload collections. Sign-in methods are chosen per app in `app.meta.ts`: email and password (with verification), guest accounts, Apple, Google. Google needs Apple too (App Store rule); the backend refuses to start otherwise.

Apple and Google are native only: the phone's own sheet (`@ld/native/social`) hands back an identity token, and the client posts it to `/api/auth/sign-in/social` (`auth.signInWithIdToken`). The backend checks the signature against the provider's published keys and the audience against `APPLE_APP_BUNDLE_ID` (the app's bundle id) or `GOOGLE_CLIENT_ID` (Google's web client id), both required in production. The client secrets are only for a web redirect sign-in, which no app offers yet. Setup: `docs/native-release.md`, "Sign in with Google and Apple".

- **Web**: an httpOnly session cookie. The client calls `/api` on its own origin; Vercel forwards it (see deployment), so the cookie is first party.
- **Native**: the session token is sent as `Authorization: Bearer`, kept in Keychain or Keystore. The backend exposes it to the WebView through `Access-Control-Expose-Headers: set-auth-token`.
- **Guests** can later create an account. They sign in to it from the same device and the backend moves their data across. An app where an account holds one save (a game club) passes `guestLink` to `createAppBackend`: return `discard` when the account already has one, and signing in brings back the account's save while the guest's is deleted (Pixel Pitch: `cms/game/guest-link.ts`). Without it, a second save would be merged into the first, or fail outright on a one-per-owner unique index. This happens on every sign-in from a guest session, email, Apple or Google alike. The whole link is one transaction, the policy's own writes included (it is handed `req`: pass it to every Local API call): a failure part way leaves guest and account as they were, and the link can run again. Idempotency keys go with the data (where the account already has the same route and key, the account's is kept) and entitlements always move to the account, keeping the stronger of two (`strongerEntitlement`: in force over lapsed, permanent over dated, later over earlier), so the guest user can then be deleted. Purchases the guest still holds are recorded as the account's (`recordCarried`, a `CARRY` row in `purchase-events`), so a refund takes back from the account and a retried link carries nothing twice; a policy that pays them into the account's save uses `standingPurchases` and records the carry in the same transaction (Pixel Pitch).
- **Guests only**: an app with no sign-up at all (One Lap: a first name and nothing else) has `emailPassword: false` in `app.meta.ts`, and turns email on in the api's own `payload.config.ts` (`auth: { ...appMeta.auth, emailPassword: true }`). Without it the administrator could not be created, and the first guest would become one.
- **Leaving**: an app whose players share things (a league, a crew) passes `onOwnerLeaving` to `createAppBackend`. It runs in the same transaction before a deleted account's data goes, and before a discarded guest save goes, so the app can hand on an admin role, recount members or close an empty group (Undisclosed Fee: `cms/leagues/leaving.ts`).
- **Admins** are a `role` on the same user. Members cannot reach `/admin`, change their role, or set `role` at sign-up. The first account on an empty database becomes admin, so the deploy creates one first: with `PAYLOAD_ADMIN_EMAIL` and `PAYLOAD_ADMIN_PASSWORD` set, `vercel-build` runs `cms:bootstrap-admin`; without them, a production build fails unless an admin already exists.
- Ask "who am I" with `getSession()`, never `/api/users/me` (it fails for bearer tokens). Better Auth ids are strings, Payload ids are numbers.

## Privacy model

`ownedCollection({ slug, fields })` is the only way to declare user data. It adds an `owner` the member cannot choose or change, read/update/delete limited to the owner, and an idempotent create: `POST /api/<slug>/idempotent` with a `clientMutationId` returns the existing document on a retry. Data a group of users shares (a team, a household, a game's crew) is declared with `groupCollection({ slug, fields, group })` instead: `group` names the membership collection (an `ownedCollection`, one document per member), the membership field naming the group, this collection's field naming it (`id` when the document is the group) and which memberships count. Members of the group read its documents; every write is an action or an admin, and leaving or deleting an account only removes the person's own membership. Membership is what grants the read, so the membership collection must be `writes: 'server'` (joining goes through an action): the backend refuses to start otherwise. The architecture check fails a collection that is neither owned, grouped nor marked `// architecture: public-data`.

Add `writes: 'server'` when the server decides the data (a game's coins, cards and results): members can then read their own documents and nothing else, every write goes through an action with `overrideAccess: true`, and there is no idempotent create endpoint.

A relationship to another user, or to a row another user owns (who created a league, who a nudge went to), is never `required`. Deleting that user sets it to null, and a `NOT NULL` column makes their account deletion fail. Test account deletion for anyone who appears in someone else's rows.

Bulk Local API calls (`update` or `delete` with `where`) do not throw when a document fails: the failures are in `result.errors`. Pass the result to `assertBulk(result, what)` so the action fails instead of half-applying. The architecture check fails a bulk write whose result never reaches `assertBulk`; a write that may leave rows behind on purpose (a prune the next run finishes) says so with `// architecture: partial-ok (why)` on the line before.

The integration tests prove isolation over REST: reading by id, filtering by another owner, OR filters, updating, deleting, reassigning, and the users collection itself.

## Actions

Anything that grants, charges or rolls is a `defineAction`: signed in, `Idempotency-Key` required, run in one transaction, and rate limited when given `rateLimit` (give every action one). A retry with the same key returns the first answer. A failure releases the key. The server keeps keys for seven days (`pruneIdempotencyKeys`). A client that sends a costly action online (not through the outbox) uses `createOperations` from `@ld/api-client`: one key per intent (account, action, body and what was shown), kept through a restart until the server answers, then a new key for the next intent. A refusal (4xx other than 408, 409 and 429) is an answer; no answer, 5xx, 408, 409 and 429 keep the key. It lets keys go after a day, inside the server's week. Pixel Pitch sends every game write this way (`send-once.ts`); reads get a new key every time, so they are never answered with a replay. The path must not begin with a collection slug (the backend refuses to start if it does).

A thrown error undoes every write the action made. To refuse and still record something (a wrong answer, a used attempt), return a refusal body with a 4xx status instead of throwing. Inside the transaction a failed SQL statement aborts it even when the error is caught, so check first (or take a lock) rather than catch a unique violation and carry on.

Calls to the outside world (a push, an email, another api) go in `ctx.afterCommit(() => …)`. They then run once the writes have committed, never for an action that failed or a replay, and they do not hold the action's locks while they wait. Server code outside an action that calls action helpers (a webhook grant, a cron job) builds its context with `serverActionContext`.

When an action reads a document and writes it back (a balance, a game state), call `lockRows(req, table, column, value)` first. It runs `SELECT … FOR UPDATE` in the action's transaction, so two devices acting at once are applied one after the other. Payload's `update({ where: { version } })` is not enough on its own: it selects the ids first and updates them afterwards, so a concurrent request can slip in between.

When there is no single row to lock (pairing every free team for a week, where two requests must not both take the same free one), call `lockName(req, name)`: a Postgres advisory lock held until the transaction ends. A second request for the same name waits for the first to commit.

A `json` field must not hold a list inside a list. When any part of a row is updated Payload copies the whole of it, and the copy turns `[[72, 1]]` into an object, silently. Store it flat and pair it up on the way out (One Lap: `cms/race/pairs.ts`).

## Server time

`serverNow(req)` is the time every rule runs at: the server's clock, never the client's. With `ALLOW_TIME_TRAVEL=1` (tests and playtest builds; production refuses it) an `X-Debug-Now` header (epoch milliseconds or ISO) overrides it. Local days, weeks and quiet hours come from `@ld/utils/date/local-time`: `UK_CLOCK` with `dayKey`, `dayStart`, `dayEnd`, `weekKey` (weeks run Monday 00:00 to Sunday 24:00 local), `addDays` and `localMinutes` for a fixed clock, and `zonedDayKey`/`zonedMinutes` for a user's IANA zone.

## Scheduled jobs

`defineCron({ path: '/cron/<name>', handler: async ({ payload, req, now }) => ({ ...counts }) })` makes a `GET /api/cron/<name>` callable only with `Authorization: Bearer <CRON_SECRET>`: 503 when the api has no `CRON_SECRET`, 401 for a wrong one. Add it to `endpoints` and to the api's `vercel.json` crons. Write the handler so a second run finds nothing to do. The built-in cleanup is one.

## Groups

`groupCollection` (see Privacy model) declares what a group shares; the actions that change membership use these helpers, inside the action's transaction:

- `activeMemberships(req, scope, groupId)`: the group's memberships that count (`scope.active`).
- `joinGroup(req, { scope, groupId, userId, maxMembers, data?, now })`: locks the group's row first, so two joins cannot both take the last place. Already a member: returns their membership with `joined: false`. Full: a 409 (`code: 'group-full'`). Sets `joinedAt` when the membership collection has that field. 404 when the group does not exist.
- `leaveGroup(req, { scope, groupId, userId, now, endField = 'leftAt' })`: sets `leftAt` on the active membership (keep it as history), or deletes it with `endField: null`. With `leftAt`, `scope.active` must exclude ended rows: `{ leftAt: { exists: false } }`.

Invite codes: `createInviteCode(req, { collection, field, length = 6, prefix? })` returns a code no document has, from an alphabet with no 0/O or 1/I/L, after an optional slug prefix (`sunday-league-K7MQ2P`). Give the field a unique index. `findByInviteCode(req, { collection, field, code, where? })` finds the document whatever the case of the code, and finds nothing for input not shaped like a code.

## Notifications

`createAppBackend({ notifications: { types: ['daily-quiz', 'league-joined'], maxPerDay: 3, defaultQuietHours: { start: '22:00', end: '08:00' } } })` turns on server push with a person's own settings. It adds:

- `notification-prefs` (one per user: switched-off types, quiet hours, IANA time zone) and `notification-log` (every message decided: type, once-only key, time, the recipient's local day, outcome). Both are owned and server-written, so members read only their own, and account deletion and export include them. Generate a migration after turning it on.
- `POST /api/actions/notifications/prefs` (the settings with defaults, plus every type) and `POST /api/actions/notifications/update` `{ disabledTypes?, quietHours?: { start, end } | null, timeZone? }`. The api client has `notifications.prefs()` and `update()`.

Send with `notifyUser(payload, { userId, type, key, title, body, path?, now })`. It sends only when the type is on, it is not quiet hours in the person's zone, they have had fewer than `maxPerDay` that local day, and nothing with this `key` was sent to them before (make keys like `daily-quiz:2026-12-02`). It answers `{ outcome: 'sent' | 'disabled' | 'quiet' | 'cap' | 'duplicate' | 'not-configured' }`; a message refused for quiet hours is dropped, not delayed. The decision runs in its own transaction, one at a time per person, so it never fails or rolls back the caller's. From an action, call it in `ctx.afterCommit`, so nobody is told about writes that were then undone. A failed push never throws; a type the app did not declare does (a bug). `notifyUsers(ctx, userIds, id => message | null)` tells several people, each once, never the caller unless `skip: null`. Tests pass `sender` (a fake `FcmSender`). The same policy (`@ld/utils/notifications/policy`) plans the phone's local alerts.

## Purchases

RevenueCat posts to `/api/purchases/revenuecat` with a shared secret. Each event id is applied once, in one transaction with the entitlement change and your `onEvent` grants. The RevenueCat app user id must be the backend user id.

Each store transaction is paid once, too. The webhook locks the event id, then the transaction (its id within its store and environment), then the users involved, and reads the transaction's history inside that lock, so two different events for one purchase, delivered together or one after the other, cannot both pay. The rules live in `purchases/ledger.ts` as pure functions: a transaction goes `unpaid → paid` (a purchase), `paid → refunded` (a refund, handed `granted`: exactly what your `onEvent` said it paid) and `refunded → paid` (a reversed refund). Anything else is recorded with its reason and changes nothing: `already-paid`, `not-purchased`, `not-refunded`, `refunded-first` (the refund arrived before the payment) or `owner-mismatch` (a refund for someone who does not hold the purchase, checked against the event's user, `original_app_user_id`, `aliases` and the guest a purchase was carried from). Renewals, expiries and cancellations reach `onEvent` as `kind: 'other'` and never count as a payment. A paid event with no transaction id is paid once per event id.

Entitlements follow events that can arrive late: a grant never shortens access already granted further, and an expiry of a period a renewal has since replaced, or of another product while a permanent one stands, leaves the entitlement on. `REVENUECAT_SANDBOX=refuse` refuses every sandbox event before anything is touched (entitlements, balances, grants) and records `sandbox-refused`; sandbox and production transactions with the same id are separate. The history is the `purchase-events` rows already kept, so purchases recorded before this needed no migration (rows with no environment count as production).

Restoring a purchase as somebody else: with RevenueCat's Restore behaviour set to transfer, a season bought by one app user id moves to whoever restores it, and RevenueCat posts a `TRANSFER` event with no product in it. The webhook moves the entitlements and the record of the purchase from the old user to the new one (`purchases/transfer.ts`), so a refund later takes back from the person who has it now. What your app paid of its own for a purchase (gems, a pack) stays in the save it was paid into, and a refund never takes it from anybody else. It works from the payments, so a season survives even when the old account has been deleted. This is how a purchase follows a player who has no email to a new phone.

Rewarded ads: AdMob calls `GET /api/ads/admob-ssv` when an ad is watched to the end. The endpoint trusts only Google's signature (ECDSA, keys fetched from Google and kept for a day), applies each `transaction_id` once (`ad-reward-events`) and runs your `ads.onReward` in the same transaction. A genuine callback for no known user (AdMob's own test) is recorded and answered 200. `ADMOB_SSV_TEST_KEYS` lets tests sign their own callbacks and `ADS_TRUST_CLIENT=1` lets a local api pay without one; production refuses both.

## Housekeeping and compliance

`/api/cron/cleanup` (daily, protected by `CRON_SECRET`, built with `defineCron`) prunes idempotency keys and rate-limit rows. `DELETE /api/account` removes a user and everything they own (App Store requirement), in one transaction, after the app's `onOwnerLeaving`, and takes the session cookies out of the browser, so the same browser can start again as a guest straight away. `GET /api/account/export` returns their data.

## Environment

See `apps/<slug>/api/.env.example`. Production refuses to start without a real `PAYLOAD_SECRET`, a `BETTER_AUTH_SECRET` of 32+ characters, a database, `APP_ORIGINS`, and Resend. In development email is written to `.data/mail` instead of sent. `ALLOW_TIME_TRAVEL=1` lets a request set the server clock with an `X-Debug-Now` header (games and tests); production refuses to start with it.
