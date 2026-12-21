# Changesets

Each file here is one change to one app, waiting for its next release. `pnpm changeset version` turns them into a
version bump and a `CHANGELOG.md` entry for each app, then deletes them.

Only the app clients (`@ld/app-<slug>`) are versioned. The api, core and shared packages ship with the app and get no
changeset: a change to a shared package goes in the changeset of each app whose players see it. `pnpm test:tooling`
fails on a changeset that names any other package. See "Versions and changelogs" in `docs/native-release.md`.
