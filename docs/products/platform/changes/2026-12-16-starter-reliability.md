# Starter reliability and release checks

Status: building
Size: large
Summary: Protect purchases and account changes across apps, then make retries and release checks consistent.
Priority: 1

The [December review and delivery checklist](../../pixel-pitch/research/2026-12-16-code-review.md) covers both products. Findings refer to main at 705b482b. Reproduce each case before changing shared behaviour. Keep game rules in the app and exercise shared fixes through the template or an affected app.

## Before enabling payments or widening access

### P1.1 — Apply each purchase transaction once

In [the webhook](../../../../packages/backend/src/endpoints/revenuecat.ts), event IDs deduplicate deliveries. Different events for one transaction can still read the same prior history before the transaction begins. A paid event can grant again after an existing grant.

- Keep the event audit. Introduce a transaction record with an atomic claim or lock inside the transaction that writes the grant. Establish the provider's transaction identity including store and environment, legitimate renewals and missing IDs. Verify ownership before applying effects.
- Model purchase, refund and reversal explicitly. Record exactly what was granted. Reconcile late or out-of-order events without granting twice or reversing unrelated benefits. Define migration behaviour for previously recorded purchases.
- Prove with real Postgres that simultaneous deliveries with identical and different event IDs grant once. Cover repeated refunds, a refund before payment, reversal, renewal, failure after writing the grant and retry after a lost response. Compare balance, ledger, entitlement and audit records.

### P1.2 — Reject sandbox effects before updating entitlements

The same endpoint currently upserts entitlements before checking the refusal policy. Evaluate environment policy before any product callback or entitlement change. Keep a refusal audit and isolate sandbox history from production transactions.

Test refused grants, renewals, refunds and reversals against empty and existing accounts. No change to coins, gems, Pass, expiry or existing paid status is allowed. Verify accepted sandbox and production events still work independently.

### P1.4 — Stop queued writes crossing account boundaries

In [the outbox](../../../../packages/offline/src/outbox.ts), an overlapping flush returns early. Disposal does not interrupt the loop between writes. The template waits for a flush before linking a guest.

- Share the in-flight promise. Check disposal and current session ownership after waits and before each dispatch. Stop retries on disposal. Preserve ordering and surface any remaining guest writes before the merge proceeds.
- Hold the first of three operations open, trigger a second flush and switch account. Verify the second caller waits, no remaining request uses replacement credentials and unsent items stay recoverable. Repeat offline, after a failed write, on sign-out and on relaunch. Cover the template's switch hook as well as the queue.

## Before broader beta

### P2.4 — Make guest migration verifiable

[Guest linking](../../../../packages/backend/src/auth/link.ts) checks ordinary owned collections but ignores partial bulk results for idempotency keys. Use assertBulk for both moves and deletes. Define destination key collision handling and a recoverable path for partial migration. Resolve overlapping entitlements using validity, expiry and permanent access, preserving legitimate remaining benefits.

Test guest data retained and discarded, conflicting keys, pending requests, injected partial failures, both accounts paid with different expiries and subsequent guest deletion. Check owner isolation and that replaying the migration cannot duplicate grants.

### P2.5 — Share operation identity across retries

Provide a reusable helper for [Pixel Pitch's costly actions](../../pixel-pitch/changes/2026-12-16-game-reliability.md) and future clients. Bind the operation to account, action, original payload, displayed entity or quote, idempotency key and confirmation state. Reuse only for the same unresolved intent. Reconcile before allowing an ambiguous repeat, expire safely with server retention and never persist credentials. Keep online games online-only and use the existing outbox for queued writes. Test restarts, two devices, user changes and a deliberate second purchase.

## Shared regression suite and release checklist

Run shared backend scenarios against real Postgres. Include duplicate and competing requests, lost responses after commit, rollback, guest linking, deletion and export, delayed payments, repeated webhooks, refunds, clock changes and daily or weekly resets. Include offline account switches in client tests. Add reliable architecture checks for recurring violations and avoid heuristics that block valid apps.

Give each app a dated health checklist with revision, environment, owner, result, evidence and open blockers. Mark untested items explicitly. Keep device and full browser checks local under current CI rules.

| Area | Evidence for the release candidate |
| --- | --- |
| Build | Lint, types, units, architecture, generated indexes and app build |
| Backend | Integration tests, migrations from existing data and rollback behaviour |
| Native | Android and iOS build, install and upgrade over a previous save |
| Offline | Cold start, cache restoration, reconnection, sign-out and switching accounts |
| Payments | Sandbox, refusal policy, refunds, restore purchases and entitlement reconciliation |
| Privacy | Owner isolation, account deletion, export and interrupted recovery |
| Performance | Startup, memory, network and app-specific budgets on named devices |
| Production | Inspect the built artifact and exercise negative checks for mock mode, persistent mock saves, playtest tools, clock manipulation, developer replay controls, test rewards and development diagnostics |
| Store | Outstanding rating, payment, listing and platform requirements |

A completed rollout includes tests for each affected consumer, an example in the template where applicable, updated reference docs and player-facing changesets where behaviour changes.

## Where it stands (2026-12-16)

Built on main, with commits and evidence in the [delivery checklist](../../pixel-pitch/research/2026-12-16-code-review.md): P1.1 and P1.2 (purchases ledger, sandbox refused before any write), P1.4 (outbox), P2.4 (guest link), P2.5 (`createOperations` in `@ld/api-client`). Release safeguards: a live build fails if it holds development code (`devOnly` in `@ld/config-vite`), the architecture check fails a bulk write whose result is not checked, and each app has a `health/` folder for dated health checks (`_template/health/`).

Shared scenarios on real Postgres, and where each is tested:

| Scenario | Tested in |
| --- | --- |
| Duplicate and competing requests | template `actions.spec` (repeated key, keys arriving together, two users) |
| Lost response after commit | template `actions.spec` (replay); Pixel Pitch `lost-answers.spec` (new key, `seen-changed`) |
| Rollback | template `actions.spec` (a failed action releases its key); Pixel Pitch `save-rollback.spec` (a failure at each save step) |
| Guest linking | Pixel Pitch `guest-link.spec` |
| Deletion and export | template `account.spec` |
| Delayed payments, repeated webhooks, refunds | Pixel Pitch `purchase-races.spec`; purchase specs in each api; `@ld/backend` unit tests |
| Clock changes | template `server-helpers.spec` (`X-Debug-Now` only with time travel on) |
| Daily and weekly resets | Pixel Pitch's own specs (quests, challenge, All-Comers) |
| Offline account switches (client) | `@ld/offline` `outbox.spec`, template `account-switch.spec` |

Still open:

- Guest linking and daily or weekly resets are tested only through Pixel Pitch, not the template.
- No app has filled in a dated health check yet apart from Pixel Pitch's first one; each does at its next release candidate.
- Device and store rows of a health check need a person and the phones.
