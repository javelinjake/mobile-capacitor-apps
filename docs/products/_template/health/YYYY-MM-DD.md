# <App> health check, YYYY-MM-DD

Result: pass | partial | blocked
Revision: <commit> on <branch>
Environment: <machine, OS; api: local Postgres / staging / none; data mode>
Owner: <who ran it>

What a release candidate was checked against. Every row says what was run and what it showed, or "not checked" and why. Device and full browser checks are run on a developer's machine, never in CI.

| Area | Result | Evidence |
| --- | --- | --- |
| Build | | Lint, types, units, architecture, docs index (`pnpm review`); the app's build |
| Backend | | Integration tests on real Postgres; migrations over existing data; rollback |
| Native | | Android and iOS build, install, and upgrade over a previous save |
| Offline | | Cold start, cache restored, reconnecting, sign-out, switching accounts |
| Payments | | Sandbox, refusal policy, refunds, restore purchases, entitlements reconciled |
| Privacy | | Owner isolation, account deletion, export, an interrupted recovery |
| Performance | | Startup, memory, network and the app's own budgets, on named devices |
| Production | | The live build holds no mock mode, persistent mock saves, playtest tools, clock moves, developer replay controls, test rewards or development diagnostics (`devOnly` markers; server dev switches refused in production) |
| Store | | Rating, payments, listing and platform requirements still open |

## Open blockers

- None, or each one with what it blocks and where it is tracked.
