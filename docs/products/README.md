# Product documents

Every app's plans, playtests, research and handovers live here, in one folder per app, so anyone who pulls the repo (or starts a new session) can see what is proposed, what is being built and what is done. Plain Markdown, nothing else to run.

## Where things go

```
docs/products/<app>/
  README.md     what the app is, plus a generated index of everything below
  changes/      one file per change that is proposed, agreed or being built
  health/       dated health checks of a release candidate (YYYY-MM-DD.md, with a Result line)
  playtests/    dated notes from each playtest (YYYY-MM-DD.md)
  research/     reviews and research reports; a dated folder when there are notes
  reference/    how a built system works now: handovers, config snapshots, pacing reports
  archive/      changes that are built or dropped, kept for the reasons in them
```

`platform/` is the same for work on the starter itself (shared packages, the template, tooling) and for anything that spans apps. `_template/` is the copy to start from for a new app.

## A change is one file

`changes/YYYY-MM-DD-short-name.md`, with these lines straight under the title (the index reads them):

```
Status: proposed | agreed | building | built | dropped
Size: small | medium | large
Summary: one sentence.
Priority: 1   (optional; lower comes first within a status)
```

Then the reasons: why, what is there today, what is needed, done when. A longer spec is the same file, longer.

## Health checks

Before a release, copy `_template/health/YYYY-MM-DD.md` to the app's `health/` folder under today's date and fill in every row: the revision, where it ran, who ran it, and for each area what was run and what it showed. A row nobody checked says "not checked" and why; it is never left blank or ticked. `Result:` is `pass`, `partial` (something not checked) or `blocked` (something failed or is open). The table below shows each app's latest.

## Life of a change

1. **proposed**: written down, with what the code does today and what is needed.
2. **agreed**: the owner has said yes.
3. **building**: work has started; say which branch.
4. **built** or **dropped**: set the status, then `git mv` the file to `archive/`. If it built a system worth describing, put the "what was built and how it works" notes in `reference/`.

Nothing is deleted. A dropped change keeps its reasons so it is not proposed again by accident.

## Keeping it current

Do it in the same commit as the work. Playtest notes, reviews and research go in the app's folder as soon as they exist, never in the repo root (`reports/` and `research_notes/` are for a research run only; move the result here straight after). After adding, moving or changing the status of a file run:

```bash
pnpm docs:index
```

It rebuilds the index in each app's README and the table below. `pnpm review` fails if an index is stale, or a change file is missing its `Status`, `Size` or `Summary`, or a built or dropped change is still in `changes/`.

## Apps

<!-- docs:index -->

| App | Last health check | Building or agreed | Proposed | Playtests | Research | Reference | Archived |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [any-other-business](any-other-business/README.md) | none | 0 | 0 | 0 | 0 | 2 | 1 |
| [brick-car](brick-car/README.md) | none | 0 | 0 | 0 | 0 | 1 | 0 |
| [gym](gym/README.md) | none | 1 | 0 | 1 | 1 | 2 | 13 |
| [pixel-pitch](pixel-pitch/README.md) | 2026-12-16 | 8 | 7 | 2 | 8 | 15 | 18 |
| [platform](platform/README.md) | none | 1 | 0 | 0 | 0 | 1 | 1 |
| [roomsnug](roomsnug/README.md) | none | 0 | 0 | 0 | 0 | 0 | 0 |
| [skirting-board-gp](skirting-board-gp/README.md) | none | 1 | 0 | 1 | 0 | 4 | 3 |
| [undisclosed-fee](undisclosed-fee/README.md) | none | 0 | 0 | 0 | 1 | 1 | 0 |

<!-- /docs:index -->
