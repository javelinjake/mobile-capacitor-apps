# Deployment

Two Vercel projects per app, in the same repository, with **Skip unaffected projects** on and squash merges (so a change to one app does not rebuild the others).

## api project

`pnpm provision:api <slug> staging|prod` does all of this through the providers' APIs, with a separate project and database for staging and production ([provisioning](provisioning.md)). The steps below are what it does, for doing it by hand.

Root directory `apps/<slug>/api`. It has a `vercel.json`: Next.js, region `lhr1`, build `pnpm run build:vercel`, and a daily cron for cleanup.

1. Add the **Neon** integration. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (used for migrations). Create Neon in `eu-west-2` to match `lhr1`.
2. Set `PAYLOAD_SECRET`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `APP_ORIGINS` (the app's web origin, comma separated), `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`, `REVENUECAT_WEBHOOK_SECRET`, and `PAYLOAD_ADMIN_EMAIL` / `PAYLOAD_ADMIN_PASSWORD` for the first deploy. Add the Apple and Google values for methods you enable. For push, add `FIREBASE_SERVICE_ACCOUNT_JSON` ([native release](native-release.md#push-optional)). For live updates, add `OTA_PUBLISH_SECRET` ([OTA](ota.md)).
3. The build runs the migrations, creates the first admin (if the variables are set), then builds.
4. Point RevenueCat's webhook at `https://<api>/api/purchases/revenuecat` with the Authorization header set to the secret.

## app project

Named `<slug>-web`, root directory `apps/<slug>/app`, with **Include source files outside of the Root Directory** on (the build reads the shared packages). Its `vercel.ts` holds the build settings, as literals only: Vercel reads the file without running it, so a variable, a template string or `process.env` fails its schema check when the deployment is created (a test in `tooling/deploy` checks every app's). `build:vercel` writes the rest as Vercel's Build Output (`.vercel/output`, `tooling/deploy/lib/build-output.ts`): the cache and security headers, `/api` forwarded to the backend, and every other path that is not a file opening the app. Set **`API_ORIGIN`** to the api's address, for Production and for Preview (Preview can point at the production API or a preview API). For crash reports, also set `VITE_SENTRY_DSN`, and `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` so the build uploads source maps (they are deleted from the output after upload). `build:vercel` builds a live web PWA and refuses mock data. An app with no `api` in the registry needs no `API_ORIGIN` (nothing is forwarded, and its `vite.config.ts` sets `noApi`). One with a `room` server needs `VITE_ROOM_URL`, the server's https address.

Only the production deployment may be indexed (`robots.txt`). A game whose web build is still a playtest (`"web": "playtest"` and `"deployable": false` in `tooling/apps/apps.config.json`) turns on Deployment Protection; one that is public is marked `"deployable": true`. The address goes on the project as its domain: an app's own `.app` domain at the apex (with `www` redirecting to it), or a subdomain of `lewisdigital.dev` for one without its own.

## Checks before you promote

Open the preview and check: sign in works (cookie), `/api/health` is OK through the app's own origin, and a hard refresh on a deep link loads. CI already checked the bundle budget; run `pnpm lighthouse <app>` on your machine before a release.
