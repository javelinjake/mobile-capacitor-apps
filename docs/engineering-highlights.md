# Engineering highlights

Six pieces of code that show how this repository handles the hard parts of mobile software: unreliable networks, retries that must not charge twice, native listeners under React's Strict Mode, rules that must give the same answer on a phone and a server, realtime state, and a phone keyboard that covers half the screen.

Each section gives the problem, the approach, a short extract, why it works, the trade-offs and links to the source and its tests. Extracts are verbatim; `// ...` marks lines left out.

1. [A write-ahead outbox that never loses or reorders a write](#1-a-write-ahead-outbox-that-never-loses-or-reorders-a-write)
2. [Exactly-once server actions across lost answers and app restarts](#2-exactly-once-server-actions-across-lost-answers-and-app-restarts)
3. [One native listener, however many components and remounts](#3-one-native-listener-however-many-components-and-remounts)
4. [Deterministic game rules shared by client and server](#4-deterministic-game-rules-shared-by-client-and-server)
5. [A realtime party game as a pure reducer inside a Durable Object](#5-a-realtime-party-game-as-a-pure-reducer-inside-a-durable-object)
6. [Phone-shaped UI infrastructure: keyboard, clocks and stacked dialogs](#6-phone-shaped-ui-infrastructure-keyboard-clocks-and-stacked-dialogs)

Also worth reading: the [Brick Car vehicle simulation](#also-worth-reading).

---

## 1. A write-ahead outbox that never loses or reorders a write

**Source:** [`packages/offline/src/outbox.ts`](../packages/offline/src/outbox.ts) (402 lines) · **Tests:** [`outbox.spec.ts`](../packages/offline/tests/outbox.spec.ts) · **Used by:** the template's notes ([`use-create-note-mutation.ts`](../apps/template/app/src/features/notes/mutations/use-create-note-mutation.ts))

**Problem.** A phone goes offline mid-write, the OS suspends the app, the user signs out with writes queued, or the server returns 500. Persisting TanStack mutations handles the first case and none of the others; it also cannot guarantee order, and it replays as whoever is signed in at the time.

**Approach.** Every write is stored in IndexedDB *before* the request goes out, even when online, with a caller-supplied id so replay is idempotent. The queue drains in order and treats failures in three distinct ways:

```ts
// packages/offline/src/outbox.ts, inside drain()
for (const item of [...items]) {
  if (item.userId !== userId || item.projectId !== projectId || item.hold === 'auth')
    continue
  // Disposed or signed out while the last write was in flight: what is left stays queued for its owner.
  if (!canDispatch())
    break
  // ...
  try {
    await handler(item.payload, item)
    await remove(item.id)
    syncedListeners.forEach(listener => listener(item))
  }
  catch (error) {
    if (isAuthError(error)) {
      await hold(item.id, error)
      break
    }

    if (!isRetryable(error)) {
      await drop(item.id, error)
      continue
    }

    // Stop here so later writes never land before this one.
    await deferRetry(item.id, error)
    break
  }
}
```

**Why it works.**

- **Offline, 5xx, 429, 408, and a 409 with no code** (the server still working on the same key) keep the item in place, count the attempt and stop the loop, so a later write can never overtake it. The next flush comes after an exponential back-off (2 s doubling to 5 minutes), or sooner on resume.
- **401** holds the item for *its* user instead of dropping it or replaying it as someone else. Logging out parks the queue; discarding it needs an explicit confirmation.
- **A real refusal (4xx)** drops the item and calls `onDrop`, so the screen can tell the player rather than retry forever.
- `canDispatch()` checks `ownsSession()` before *every* request. A request sent after a sign-in or sign-out would carry the next person's cookie or token, so once that check fails the rest stays queued for its owner.
- `flush()` is single-flight: a second caller gets the in-flight promise, so "flush, then switch account" genuinely waits.
- A stored queue from an older schema version is moved aside to `:unreadable`, not deleted.
- It exposes `subscribe` and `getSnapshot`, so React reads it with `useSyncExternalStore` and pending rows render from the outbox, not from a cache that may have been evicted.

**Trade-offs.** Strict ordering means one stuck write blocks the writes behind it, which is right for a user's own data but would be wrong for unrelated streams. A refused write is dropped rather than parked for manual repair. Handlers must be idempotent, which pushes work onto each feature's api.

---

## 2. Exactly-once server actions across lost answers and app restarts

**Client:** [`packages/api-client/src/operations.ts`](../packages/api-client/src/operations.ts) (180 lines) · **Server:** [`packages/backend/src/actions.ts`](../packages/backend/src/actions.ts) (242 lines) · **Tests:** [`operations.spec.ts`](../packages/api-client/tests/unit/operations.spec.ts), [`actions.spec.ts`](../apps/template/api/tests/integration/actions.spec.ts) against real Postgres

**Problem.** Opening a pack, buying a stadium upgrade or claiming a reward costs something. If the answer is lost on a train, the action may still have been applied. Retrying with a new request applies it twice; not retrying loses it.

**Approach, client.** An *intent* is the account, the action, the body as first sent and what the player was shown. It keeps one `Idempotency-Key`, persisted across reloads, until the server has actually answered:

```ts
// packages/api-client/src/operations.ts
async function run<T>(intent: OperationIntent, send: (key: string) => Promise<T>): Promise<T> {
  const record = await begin(intent)
  let result: T
  try {
    result = await send(record.key)
  }
  catch (error) {
    if (operationAnswered(error))
      await settle(record)
    throw error
  }
  await settle(record)
  return result
}
```

`operationAnswered` treats a 4xx as an answer, except 408, 409 and 429, which like 5xx and network failure mean "send again with the same key". `stableJson` sorts keys recursively so the same body is always the same intent, and the constructor refuses a retention longer than the server's, so a reused key is always one the server still knows.

**Approach, server.** `defineAction` claims the key by inserting a pending row *outside* the action's transaction, so a concurrent duplicate sees it immediately:

```ts
// packages/backend/src/actions.ts
async function claimKey(payload: Payload, owner: string | number, route: string, key: string, attempt = 0): Promise<{ claim: StoredKey } | { existing: StoredKey }> {
  try {
    const claim = await payload.create({
      collection: 'idempotency-keys',
      overrideAccess: true,
      data: { owner, route, key, status: 'pending' } as never,
    })
    return { claim: claim as unknown as StoredKey }
  }
  catch (error) {
    const existing = await loadKey(payload, owner, route, key)
    if (!existing)
      throw error

    const abandoned = existing.status === 'pending' && Date.now() - new Date(existing.createdAt).getTime() > PENDING_TTL_MS
    if (abandoned && attempt === 0) {
      // The slow request may finish between our read and this delete. Its claim is then done, so the delete matches
      // nothing and the second attempt replays its answer instead of applying the action twice.
      await releaseAbandonedClaim(payload, existing.id)
      return claimKey(payload, owner, route, key, attempt + 1)
    }
    return { existing }
  }
}
```

A finished key replays the stored response with an `Idempotent-Replay` header; a pending one returns 409 with `Retry-After`. The handler and the stored response commit in one transaction. Pushes and emails are queued with `ctx.afterCommit` and run only after commit, never on a replay. If the handler throws, the claim is released so the client can retry.

**Why it works.** The client and server agree on one rule: a key is reused until there is an answer, and an answer is replayed for a reused key. The abandoned-claim takeover is a single conditional `DELETE ... WHERE status = 'pending' AND created_at < cutoff`, so it cannot race a slow original that finished in the meantime.

**Trade-offs.** Every costly action pays for an extra insert and lookup. `as never` and `as unknown as` casts appear here because a shared package cannot name each app's generated Payload types; the reason is documented in [`loose.ts`](../packages/backend/src/loose.ts). The take-over window (60 s) is a judgement about how long a real request can take.

---

## 3. One native listener, however many components and remounts

**Source:** [`packages/native/src/shared-subscription.ts`](../packages/native/src/shared-subscription.ts) (60 lines) · **Tests:** [`shared-subscription.spec.ts`](../packages/native/tests/shared-subscription.spec.ts) · **Used by:** [`use-network-status.ts`](../packages/native/src/use-network-status.ts), [`use-app-state.ts`](../packages/native/src/use-app-state.ts), [`use-keyboard.ts`](../packages/native/src/use-keyboard.ts)

**Problem.** Capacitor listeners are added and removed asynchronously. React Strict Mode mounts, unmounts and mounts again in the same tick, and several components may want network status at once. Naive `useEffect` code ends up with zero listeners (removed after the second add) or two (added before the first remove resolved).

**Approach.** A reference count plus a promise chain. Each step looks at the count *when it runs*, not when it was scheduled:

```ts
// packages/native/src/shared-subscription.ts
export function createSharedSubscription(start: () => Promise<Stop>) {
  let subscribers = 0
  let stop: Stop | null = null
  let queue: Promise<void> = Promise.resolve()

  async function reconcile() {
    if (subscribers > 0 && !stop) {
      try {
        stop = await start()
      }
      catch {
        stop = null
      }
      return
    }

    if (subscribers === 0 && stop) {
      const current = stop
      stop = null
      try {
        await current()
      }
      catch {}
    }
  }

  function schedule() {
    queue = queue.then(reconcile)
  }
  // ...
}
```

The hooks then expose a module-level snapshot through `useSyncExternalStore`, so every component reads the same value and none of them owns the listener.

**Why it works.** Start and stop are serialised, and reconciling against the live count makes release-then-subscribe in one tick a no-op instead of a stop followed by a start. Each release function works once, so a double cleanup cannot drive the count negative. Errors in `start` or `stop` are contained so the queue never jams.

**Trade-offs.** The listener's lifetime is the union of its subscribers', so a value can lag by one microtask after the first subscriber mounts (the snapshot starts as "online" and "active"). Swallowing start errors keeps the app running but means a broken plugin reports defaults silently.

---

## 4. Deterministic game rules shared by client and server

**Source:** [`apps/pixel-pitch/core/src/match.ts`](../apps/pixel-pitch/core/src/match.ts) (181 lines), [`packages/utils/src/random/rng.ts`](../packages/utils/src/random/rng.ts) (87 lines) · **Tests:** [`match.spec.ts`](../apps/pixel-pitch/core/tests/match.spec.ts), [`rng.spec.ts`](../packages/utils/tests/rng.spec.ts) · **Background:** [games](games.md)

**Problem.** A football match is previewed on the phone (the odds before kick-off, an offline replay) and decided on the server (the result that counts). If the two disagree by one goal, the player sees a lie.

**Approach.** Game rules live in a `core` package per game: pure functions of state, config, time and seed, with no React, Capacitor or Payload. The random source is a seeded generator with *forked* streams, so adding a roll in one place cannot shift another's sequence:

```ts
// apps/pixel-pitch/core/src/match.ts
export function playMatch(input: MatchInput, config: GameConfig): MatchOutcome {
  const rng = createRng(input.seed)
  const expectation = matchExpectation(input, input.opponent, config, input.warmupBonus ?? 0)
  const expectedFor = expectation.for
  const expectedAgainst = expectation.against

  const goalsFor = poisson(rng.fork('goals-for'), expectedFor)
  const goalsAgainst = poisson(rng.fork('goals-against'), expectedAgainst)

  const ourWeights = input.slots.map(slot => slot.score * ROLE_WEIGHTS[slot.role].att)
  const theirWeights = input.opponent.roles.map(role => ROLE_WEIGHTS[role].att)
  const clock = rng.fork('clock')
  const scorers = rng.fork('scorers')
  // ...
}
```

Expected goals double for every `doublingGap` points that attack exceeds the other side's defence, so the *gap* matters rather than the ratio, which is what lets a defensive formation be the right answer to a stronger side. `matchOdds` computes win, draw and loss from the same maths, so the preview and the result share one model.

**Why it works.** `createRng` is mulberry32 seeded through FNV-1a, so `('club', 42, 'fixture', 7)` gives the same sequence on every device and on the server. `fork(label)` derives an independent stream, so the replay's extra chances never change the score. Every number lives in the config, never in code.

**How it is enforced.** The architecture check fails a `core` package that uses `Math.random`, `Date.now`, `performance.now`, `crypto.randomUUID` or `new Date()`, or imports React, Capacitor, Payload or `node:`. The api decides outcomes with the same functions; the app uses them for previews. Balance is tested: `match.spec.ts` keeps the formation matchups in range in CI.

**Trade-offs.** Determinism means the server must store what a player was shown (a seed, an offer) and check claims against it. Mulberry32 is fast and well distributed but not cryptographic, so seeds for anything a player could exploit are derived server-side from a secret.

---

## 5. A realtime party game as a pure reducer inside a Durable Object

**Rules:** [`apps/roomsnug/core/src/room.ts`](../apps/roomsnug/core/src/room.ts) (401 lines) · **Server:** [`apps/roomsnug/room/src/room-object.ts`](../apps/roomsnug/room/src/room-object.ts) (340 lines) · **Tests:** 18 spec files in [`apps/roomsnug/core/tests`](../apps/roomsnug/core/tests), including a game-module [conformance suite](../apps/roomsnug/core/tests/conformance.spec.ts), plus a Worker [integration test](../apps/roomsnug/room/tests/integration/room.spec.ts)

**Problem.** Muddle Club runs thirteen party games for up to twelve phones in one room. Phones drop off Wi-Fi, lock their screens and reconnect; the host may leave; deadlines must fire even when nobody sends anything. And hosting should cost nothing while a lobby sits idle.

**Approach.** All the rules are one pure function, `reduce(room, event, ctx)`. Sockets, messages and alarms are turned into events; the function returns the next room and a list of effects:

```ts
// apps/roomsnug/core/src/room.ts
/** What happened to a room, from outside it. The room server turns sockets, messages and alarms into these. */
export type RoomEvent
  = | { t: 'join', playerId: PlayerId, name: string, counter: number, color: number, agreed: boolean, deviceHash: string }
    /** A socket came back with a valid reconnect token. */
    | { t: 'rejoin', playerId: PlayerId }
    /** A ping arrived: the player is still there. (Any message the room takes says so too.) */
    | { t: 'seen', playerId: PlayerId }
    /** The socket closed. */
    | { t: 'gone', playerId: PlayerId }
    /** Time passed. Deadlines, away players and the room's own end are worked out from the clock. */
    | { t: 'tick' }
    /** The server checked what this buyer owns: these packs are theirs. */
    | { t: 'unlock', playerId: PlayerId, packIds: PackId[] }
    | { t: 'message', playerId: PlayerId, message: GameMessage }
```

After every event the room is *settled*: away players are marked, the host is promoted if they have gone, a game pauses itself when too few players remain, and the game ticks until nothing moves. A game reaches its results exactly once, whether by the clock or the host's Next. `nextWakeAt(room, ctx)` returns the earliest moment the room will change by itself.

The Cloudflare Durable Object around it is deliberately thin:

- It uses **hibernating WebSockets**. The platform answers keepalive pings without waking the object, so a quiet lobby costs nothing.
- It sets one **alarm** for `nextWakeAt` and is rebuilt from storage when a message, socket or alarm wakes it. Nothing lives only in memory: who each socket belongs to rides on the socket's serialised attachment.
- It **caps frame size before parsing JSON**, rate-limits `hello` per socket, salts and hashes device ids before storing them, and checks bans and purchases with the api outside the room's rules.
- **Each phone gets its own redacted view** of the room ([`view.ts`](../apps/roomsnug/core/src/view.ts)), so answers and other players' secrets never reach a client.

**Why it works.** Because the rules are pure, the same `RoomHost` runs in the browser for a practice room with bot players, and every game can be tested by feeding events and a fake clock. The server is a translation layer between the platform and the reducer, which keeps platform concerns (hibernation, storage, sockets) out of the game code.

**Trade-offs.** Every event clones the room immutably, which is fine for twelve players and would not be for a thousand. Settling loops up to 32 steps per event to resolve cascades (the last answer closes a question, which starts the next), which is bounded but must stay so. The fallback device salt used in local development logs a warning rather than refusing to start, which a deployed server must not rely on.

---

## 6. Phone-shaped UI infrastructure: keyboard, clocks and stacked dialogs

Three small hooks in [`@ld/react-utils`](../packages/react-utils/src) that remove whole classes of phone bugs.

### A screen that ends at the keyboard

**Source:** [`visible-viewport.ts`](../packages/react-utils/src/visible-viewport.ts) · **Used by:** `MobileShell` in [`shell.tsx`](../packages/mobile-ui/src/shell.tsx)

On Safari for iPhone the keyboard covers the page without shrinking the viewport, so a field docked at the bottom of the screen disappears under it. `useVisibleViewport` sets `--ld-visible-height` from `window.visualViewport`, but only while a text field has focus and more than 80px is covered, so pinch zoom never resizes the app. Updates are coalesced into one animation frame, Safari's scroll-to-field is undone (the resized screen already shows the field), and every listener and the variable itself are removed on unmount. Where the platform already shrinks the viewport (Android, Chrome, the iOS app with native keyboard resize) the variable is never set.

### Countdowns on the server's clock, with one timer

**Source:** [`clock.ts`](../packages/react-utils/src/clock.ts) · **Tests:** [`clock.spec.tsx`](../packages/react-utils/tests/clock.spec.tsx)

```ts
// packages/react-utils/src/clock.ts
export function useServerNow(serverTimeMs?: number | null, intervalMs = 1000, receivedAtMs?: number): number {
  const offset = useMemo(
    () => serverOffset(serverTimeMs, receivedAtMs !== undefined && receivedAtMs > 0 ? receivedAtMs : Date.now()),
    [serverTimeMs, receivedAtMs],
  )
  return useNow(intervalMs) + offset
}
```

A phone with the wrong time must not show a deadline as open. The offset is measured from when the response *arrived* (TanStack Query's `dataUpdatedAt`), not when a cached copy renders, so a response restored from the persisted cache an hour later does not put the clock back by an hour. `useNow` shares one `setInterval` per tick length across every component, with reference-counted cleanup, and rounds its snapshot down to the tick so `useSyncExternalStore` stays stable between ticks. A screen with ten countdowns wakes once a second. The architecture check fails `Date.now()` or `new Date()` in any screen.

### Dialogs opened from sheets

**Source:** [`focus-trap.ts`](../packages/react-utils/src/focus-trap.ts), [`dialog-focus.ts`](../packages/react-utils/src/dialog-focus.ts) · **Tests:** [`focus-trap.spec.tsx`](../packages/react-utils/tests/focus-trap.spec.tsx), [`dialog-focus.spec.tsx`](../packages/react-utils/tests/dialog-focus.spec.tsx)

```ts
// packages/react-utils/src/focus-trap.ts
/** Open traps, newest last. Only the newest one acts, so a dialog opened from a sheet does not fight it for focus. */
const traps: HTMLElement[] = []
```

A module-level stack means only the newest trap handles Tab and stray focus, so a confirmation opened from a bottom sheet does not fight the sheet. Tabbable elements inside `[hidden]`, `[inert]` or `[aria-hidden="true"]` are skipped. `useDialogFocus` adds Escape (stopped from reaching outer dialogs), initial focus on `[data-autofocus]` or the dialog, and returns focus to the opener, or to the surrounding dialog if the opener has gone. It calls the trap first on purpose, so the trap's cleanup runs before focus is handed back.

---

## Also worth reading

**[`apps/brick-car/app/src/lib/sim/vehicle-sim.ts`](../apps/brick-car/app/src/lib/sim/vehicle-sim.ts)** (344 lines). A ray-cast vehicle on Rapier physics for a car the player builds from bricks. Each wheel casts a ray from its suspension hardpoint; the spring load comes from compression and approach speed; forward and side contact speeds feed a pure `wheelForces` function in [`@ld/brick-car-core`](../apps/brick-car/core/src), which is unit-tested without a physics engine. The body is driven at a fixed 60 Hz step with the picture blended between steps. The car itself is compiled from the brick document into a rigid body (mass, centre of mass, inertia, and blocking problems in plain English) by [`compile.ts`](../apps/brick-car/core/src/compile.ts).

**[`tooling/architecture-check/architecture-check.sh`](../tooling/architecture-check/architecture-check.sh)** (411 lines). More than forty project rules as executable checks, from "only `@ld/native` imports Capacitor" to "a bulk Payload write must pass its result to `assertBulk`" (matched with a recursive Perl regex over balanced parentheses). It has its own tests that build throwaway workspaces and run the real script ([`architecture-check.spec.ts`](../tooling/architecture-check/lib/architecture-check.spec.ts)).
