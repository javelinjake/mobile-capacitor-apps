# Stage 11 · First run, export and privacy

Status: built
Size: medium
Summary: Three cards and three switches on a new phone, history as a spreadsheet, a privacy page, any past session repeated in one press, and Today, History and Settings tidied.

## What it does

- **First run** · Three cards (log a set, follow a plan or don't, it stays on this phone), each skippable, then Vibration, Show the bar and Keep the screen on, already set. It appears only when nothing has ever been saved, so an existing record never sees it. Settings → How Gym works shows the cards again.
- **History as a spreadsheet** · One row for each set, with date, exercise, reps, load, what the load means (total, each hand or added, by how many are held), time, effort and note. Warm-ups are marked. Names and notes can never be read as a formula. Gym cannot import it, and the screen says so.
- **About and privacy** · What Gym keeps, that nothing leaves the phone unless exported, how alerts work, what phone backups include, how to delete it, and that the training advice is an unreviewed draft.
- **Do this workout again** · The main action when a past session is opened from History. It starts a fresh session with the same exercises, sets and targets, and never moves a programme on. An exercise that was planned but never reached keeps all its planned sets.

## Today, History and Settings reviewed

- **Today** · One main action in the footer. Saved workouts are one row each and come before the links, and can now be deleted. The six links sit under Plan and Look back.
- **History** · Thirty sessions at a time. An edited note is saved from the footer.
- **Settings** · Switches and alerts first. Rest, bar and weights, and Backup and export, have their own pages.

## Decisions taken

- The cards never ask for alerts. That happens in the first rest, when it is useful.
- The first run is remembered on the device, not in the backup, so restoring onto a new phone after the cards is unaffected.
- There is no erase-everything button. Deleting the app or clearing its data does it.

## Not done

A store listing still needs a privacy policy on a public web address. The page in the app is not one.
