# @ld/ingest

Loads data from outside sources into a project's Postgres and combines it, for tools such as a quiz's question
pipeline. It runs on a developer's machine or a server, never in an app.

A project supplies its adapters, its entity kinds (`Domain`) and a config; the package supplies:

- `SourceAdapter` and `buildRegistry`: which sources are on, with a missing key or a switched-off source skipped and
  named, never fatal. `adapterProblems` is the contract test every adapter passes.
- Steps: `ingest` (resumable, a page at a time), `reconcile` (one entity for each real thing, uncertain matches queued
  for a person), `mergeFacts` (who backs each fact: single, confirmed or conflict), `loadFame` (1 to 100),
  `verifyFacts`.
- Clients: `politeHttp` (one request at a time, honours `Retry-After`), `wikidataClient`, `pageviewsAdapter`,
  `sitelinksAdapter`.
- `LanguageModel` and `modelFromEnv`: optional AI, off unless `PIPELINE_AI_PROVIDER` is set, and never a source.
- Databases: `postgresDb(url)`, `liteDb(dir?)` (no server), `memoryDb()` from `@ld/ingest/testing`. Tables are in a
  `pipeline` schema; add the project's own as migrations after `ingestMigrations`.

The first user is `apps/undisclosed-fee/pipeline`; copy its layout for the next one.
