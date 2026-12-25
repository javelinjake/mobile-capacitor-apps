# Looking after it

Summary: How reported names are looked at, where the founders are written, and how to read the number that decides whether the game works.

## Reported names

Names people type are seen by strangers. Each is checked when it is saved (16 characters, at most four digits, a blocked
list), and every jar in the tree has a Report button. After three different people have reported a name, everybody else
sees "Someone" until an administrator has looked.

In the admin panel (`/admin` on the api), open **Keepers** and filter by the name's status. Set it to fine and it shows
again, whatever is reported after that. Leave it hidden and it stays hidden, also if it is written a little differently.
The player can always choose another name.

Make the first administrator with `pnpm --filter @ld/api-mother-dough cms:bootstrap-admin`.

## The founders

`apps/mother-dough/core/src/family/founders.ts`: 12, each with a first owner, a name, a town and a jar. Everybody's family
goes back to one of them, and the app says they were made up. Moira in Leeds is from the spec. **The other eleven are
drafts to be replaced before launch.** The words can change at any time. An `id` can't, once somebody has a piece.

## The first test's number

```bash
pnpm --filter @ld/api-mother-dough family:numbers
```

Of the players who have had theirs a week or more: how many gave a piece away, how many of those pieces were taken home,
and how many are still feeding. The spec wants three in ten to give one away. Add a number of days to change the week.
It reads the database in `DATABASE_URI`.
