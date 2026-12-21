# Product documents in one place

Status: built
Size: medium
Summary: One folder per app under docs/products with changes, playtests, research, reference and an archive, and an index that is generated and checked.

Decided with Jake on 15 December 2026, after the Pixel Pitch review left proposals, research and handovers spread over loose files, `reports/`, `research_notes/` and chat.

- Layout, statuses and the life of a change: [product documents](../../README.md).
- `pnpm docs:index` rebuilds the indexes; `pnpm review` fails on a stale index (`tooling/docs/`, run through the architecture check).
- Rule for every session: "Product documents" in `AGENTS.md`.
- Existing documents were moved with `git mv`; Pixel Pitch's review and research went in as part of the same change.
- Alternatives left out: one flat backlog file (no history, many merge conflicts) and a hand-kept index (drifts).
