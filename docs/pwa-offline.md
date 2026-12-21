# PWA and offline

`VITE_BUILD_TARGET=web` enables Vite PWA with `registerType: 'prompt'` and `injectRegister: false`. `@ld/pwa` registers the worker. The native build omits the plugin and aliases `virtual:pwa-register` to a stub.

The update prompt refuses to reload while the outbox has pending items or a form is dirty.

## Outbox

`runOrQueue` writes the operation to IndexedDB before attempting the network, then returns `'queued'` or `'sent'`. TanStack Query must not pause that function: outbox mutations use `networkMode: 'always'` and `retry: false`. Query persistence sets `shouldDehydrateMutation` to false so TanStack's own mutation queue is not a second outbox.

Startup order: register handlers, wait until the outbox is restored, release auth holds for the signed-in user, rebuild pending rows, then flush.

Items go in order. A failure that may pass later (no network, a 5xx, a 429) never drops an item: the flush stops there and tries again after 2 s, doubling up to five minutes, so a later write never lands before an earlier one. Only a permanent refusal (another 4xx) drops the item, and it calls `onDrop`: tell the player and refetch, so the screen stops showing a change that never landed.

Storage is scoped by project and user and versioned (`v1`). A different version is parked and not replayed. Logout does not delete another account's queue. A 401 keeps the item on the owning user. When a session ends (sign-out, account switch), call `dispose()` on its outbox so its retry timer can never send under the next session. Under StrictMode, dispose only once the effect has not run again (the template's `session-scope.tsx`).

A sign-in or sign-out changes the credentials every request carries before React has swapped the outbox, so a write sent in that gap goes out as the next person. Pass `ownsSession` (the template's says no while `whileSwitchingUser` runs or once the store's user differs): the outbox checks it, and `dispose()`, before every write, and stops with the rest still stored for its owner. `flush()` called while a flush runs waits for that one, so "flush, then switch" really waits. Before a guest signs in to an account, the template flushes and refuses the sign-in (`UnsentGuestWritesError`) while `pending()` is not empty: once the server merges the guest away, anything left would never be sent.

The notes demo upserts by the client id, so a replay does not create a second row.

## Reads

Reads use TanStack Query with `networkMode: 'offlineFirst'` and a 24 hour `gcTime`. The persister `maxAge` is the same length. Screens render cached notes, pending outbox rows, or an empty/error state.
