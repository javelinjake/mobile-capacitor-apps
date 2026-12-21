# Undisclosed Fee Studio

A review screen for the question pipeline, run on your own computer. Everything a person decides happens here:
duplicates, questions and their answers, people, lists, matchdays and the export.

```bash
pnpm studio <sport>      # football, rugby, motorsport, ...
```

Then open <http://127.0.0.1:5190>. It is one process: it holds that sport's pipeline database, answers `/api` from the
pipeline's review functions (`pipeline/src/review/`), and serves the screens through Vite. Root `pnpm dev` does not start
it.

## Screens

| Screen | What you do there |
| --- | --- |
| **Home** | What is waiting, how far the matchdays reach, and the next step. "Rebuild questions" reruns the steps. |
| **Questions** | Filter and search; reword, change topic and difficulty; add, remove and weigh answers; pin a share; approve, reject or retire; write a new question. |
| **Duplicates** | The game's person beside every namesake in the data. Pick the same one or "none of these", then "Join them up". |
| **People** | Search, fix a name, aliases or fame; add someone missing from Wikidata where the sport has a look-up (football: brings their clubs), or by hand. |
| **Lists** | Each list beside its source and the pre-check notes; fix members, resolve names that match nobody, mark checked, create a list. |
| **Matchdays** | Days to come; swap a question, reshuffle, clear, fill the next N days. Played days are locked. |
| **Export** | A checklist of anything risky, then write the files and copy the import command. |
| **History** | Every change, with undo for the latest change to each thing. |

## Keys

| Key | Where | Does |
| --- | --- | --- |
| `J` / `K` | Questions, Duplicates, Matchdays | next / previous |
| `A` / `R` | A question | approve / reject (asks for a reason) |
| `E` | A question | edit the wording |
| `S` / `N` | Duplicates | same person / none of these |
| `R` | Matchdays | reshuffle the day in focus |
| `/` | Questions, People | search |
| `Cmd+S` | A list | save |
| `Cmd+Z` | Anywhere | undo the last change |

## Settings

| Variable | What it does |
| --- | --- |
| `PIPELINE_DATA_DIR` | Use another local database folder, such as a copy for trying things. Unset, the sport's `.data/` (football's is `pipeline/.data/`, another sport's `apps/undisclosed-fee-<sport>/content/.data/`). |
| `PIPELINE_OUT_DIR` | Where Export writes. Unset, the sport's `out/`. |
| `STUDIO_PORT` | The port (default 5190). |
| `PIPELINE_CONTACT` | As for the pipeline: Wikidata look-ups are about seven times faster with it. |

The words, the roles and the jobs on Home (such as "Read Wikipedia") come from the sport's plug-in, so Studio shows
only what that sport has. Lists are files in the repository (football's in `pipeline/src/packs/football/lists/`,
another sport's in its `content/pipeline/lists/`), so saving one changes the working tree even when
Studio runs on a copy of the database.

## Safety

- It listens on `127.0.0.1` only and refuses a change whose `Origin` is not its own page.
- The local database is locked while Studio holds it; the pipeline's commands say so and stop instead of opening it too.
- No AI is called: the rebuild runs with the pipeline's AI off.
- The rebuild works offline. Fame comes from the seed and Wikipedia site links, not page views, so it takes under a
  minute.
- Export writes files and shows the command to import them. Nothing here touches a game database.
- Before a change you are unsure of, copy the database folder while Studio is stopped
  (for football, `cp -R pipeline/.data/db pipeline/.data/db-backup-<date>`).

## Not done yet

- A Back up button.
- Merging two people who both already exist in the data.
- People linked to the game's own record keep the game's name and fame on export.
