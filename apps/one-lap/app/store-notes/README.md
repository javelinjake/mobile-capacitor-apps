# Store notes

The public "What's new" text for each version, one file per version: `<version>.md`, for example `1.2.0.md`. The
release script prints it to paste into Play Console ("Release notes") and App Store Connect ("What's New in This
Version"). A prod release refuses to start without it.

How to write them:

- For players, not the team. Say what they will notice, not how it was built. The detail is in `../CHANGELOG.md`
  (written by `pnpm changeset version` from the app's changesets).
- Two to five short lines, each starting with "- ". 500 characters at most (Google Play's limit).
- Plain text only. The stores show no Markdown, links or formatting.
- Lead with the best new thing. Group fixes as one line ("Smaller fixes and a smoother app.").
- Nothing that is not in this build, no dates or promises, no prices, and no mention of other platforms.
- Never change a file once its version is in a store.

Example:

```
- New: a weekly challenge with its own leaderboard.
- Settings now remember your choices on every screen.
- Faster loading, and smaller fixes.
```
