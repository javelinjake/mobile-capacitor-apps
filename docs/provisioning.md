# Provisioning an api

`pnpm provision:api` creates an app's servers through the providers' own APIs: the Vercel project and its variables, the Neon database, the Resend sending domain and key, and the DNS records. It is the website starter's `provision:site`, adapted for a game's api: **staging and production are separate**, each with its own Vercel project, its own database and its own secrets, so nothing done on staging can touch players' data.

```bash
pnpm provision:api <slug> staging              # set staging up: shows the plan, asks once, then does it
pnpm provision:api <slug> staging --dry-run    # only show the plan
pnpm provision:api <slug> staging --deploy     # deploy the branch it follows
pnpm provision:api <slug> staging --check      # check the latest deployment, then remove the first admin password
```

The same with `prod`. Staging follows `main`; production follows `release`, so a push to `main` never changes the live server. Each project builds its Production deployments only (`commandForIgnoringBuildStep`): a branch's preview would have no database.

## Once: account keys

The same keys as the website starter, in macOS Keychain under the service `ld-provision`. Add a missing one with `security add-generic-password -s ld-provision -a <name> -w` (the `-w` with no value asks for it, so it never lands in shell history).

| Keychain account | Needed for |
|---|---|
| `vercel-token` | Every run |
| `neon-api-key` | Setting up |
| `resend-api-key` | Setting up, with `emailFrom` |
| `porkbun-api-key`, `porkbun-secret-key` | `"dns": "porkbun"` |
| `digitalocean-token` | `"dns": "digitalocean"` |

`tooling/provision/accounts.json` holds the GitHub repo and, only if the tokens can see more than one, the Vercel team id and Neon organisation id. The Vercel GitHub app must be able to see the repo.

Personal values stay out of the repo, in `tooling/provision/accounts.local.json` (git-ignored, optional). Whatever it holds is merged over `accounts.json`. Today that is `ownerEmail`, the first administrator for any app whose `adminEmail` is `null`. Start from the example:

```bash
cp tooling/provision/accounts.local.example.json tooling/provision/accounts.local.json
```

## Per app: provision.json

`apps/<slug>/provision.json` is committed and holds no secrets. The first run writes it from `app.meta.ts` and stops. A value left `null` waits: the steps that need it say so, and the rest go ahead.

| Field | Meaning |
|---|---|
| `dns`, `dnsZone` | `porkbun` or `digitalocean`, and the zone the records go in (the app's hostname) |
| `emailFrom` | Sender for sign-in and password emails. Its domain becomes the Resend sending domain, shared by both environments |
| `adminEmail` | The first Payload administrator, made on each environment's first deploy. Leave it `null` to use `ownerEmail` from `accounts.local.json`, so no personal address is committed. With neither set, the first administrator waits |
| `environments.<env>.vercelProject` | `<slug>-api-staging` and `<slug>-api` |
| `environments.<env>.domain` | The api's address: `staging-api.<hostname>` and `api.<hostname>`. Put it in `app.meta.ts` as that environment's `apiUrl` |
| `environments.<env>.appOrigins` | Web origins allowed to call the api (`APP_ORIGINS`) |
| `environments.<env>.googleClientId` | Google Cloud's Web OAuth client id. Public: it ships in the app as `VITE_GOOGLE_WEB_CLIENT_ID` |
| `environments.<env>.admobAdUnits` | The rewarded ad units AdMob may pay for. Staging starts on Google's test unit; production needs the app's own |
| `resources` | Written by the script: ids only |

The api will not start in production without the database, its secrets, Resend, `APP_ORIGINS` and the Apple bundle id, and, for an app whose `app.meta.ts` turns on Google sign-in (`auth.google`) or rewarded ads (`capabilities.ads`), the Google client id or the ad units (`packages/backend/src/env.ts`). The script sets every one it can, says what each missing one waits for, and `--deploy` refuses until none is missing.

## Setting a server up

1. `pnpm provision:api <slug> staging`. The first time it writes `provision.json` and stops: check it, set `dns`, and fill in `googleClientId` if you have it.
2. Run it again. Read the plan (`✓` exists, `+` will be made, `⏸` waits, `✋` is for you), type `<slug> staging`, and type the first admin password. It creates the Vercel project, the Neon project, the Resend domain and its DNS records (waiting up to five minutes for Resend to verify), attaches the api domain with its CNAME, and sets every variable.
3. `--deploy`, wait for the build, then `--check`. Once the server answers, the check removes the admin password from Vercel.
4. Sign in at `https://<domain>/admin`, set `environments.staging.apiUrl` in `app.meta.ts`, and commit `provision.json`.
5. Point RevenueCat's webhook at `https://<domain>/api/purchases/revenuecat` with the Authorization header set to that environment's `REVENUECAT_WEBHOOK_SECRET` (in Vercel).

For production, the same with `prod`, then set the project's Production Branch to `release` in Vercel (the run reminds you).

## When it stops

- **"already exists ... not recorded"**: something with the server's name exists that this app did not create. The script never adopts resources.
- **A DNS record clashes**: the script never edits or deletes records. Decide by hand which stays, then rerun.
- **A run failed half way**: run it again. Ids are saved after each create, so it carries on.
- **Changing a value it already set**: change it in Vercel. The script only adds variables that are missing.

Nothing here deletes resources.
