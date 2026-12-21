import { generateKeyPairSync } from 'node:crypto'
import path from 'node:path'
import process from 'node:process'
import { defineConfig } from 'vitest/config'

// A key pair made for this run only: the rewarded-ad tests sign their own AdMob callbacks with it, and the api trusts
// its public half (ADMOB_SSV_TEST_KEYS, refused in production). Nothing is kept.
const adKeys = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })

// These tests need Postgres (`pnpm db:up`). They run against the `template_test` database, which is wiped each run.
export default defineConfig({
  resolve: { alias: { '@payload-config': path.resolve('payload.config.ts') } },
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.spec.ts'],
    // One shared database, so files run one after another.
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 180_000,
    env: {
      CMS_LOCAL_DATABASE: process.env.CMS_LOCAL_DATABASE ?? 'pixel_pitch_test',
      EMAIL_CAPTURE_DIR: path.resolve('.data/test-mail'),
      MEDIA_DIR: path.resolve('.data/test-uploads'),
      APP_ORIGINS: 'http://localhost:5173',
      REVENUECAT_WEBHOOK_SECRET: 'test-revenuecat-secret',
      CRON_SECRET: 'test-cron-secret',
      // Many guests sign in from one address during a run. tests/integration/rate-limit.spec.ts turns it back on.
      AUTH_RATE_LIMIT: 'off',
      // Game tests skip ahead with X-Debug-Now.
      ALLOW_TIME_TRAVEL: '1',
      ADMOB_SSV_TEST_KEYS: JSON.stringify({ test: adKeys.publicKey.export({ type: 'spki', format: 'pem' }) }),
      ADMOB_SSV_TEST_PRIVATE_KEY: adKeys.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string,
      // The game's own rewarded unit: callbacks from any other pay nothing.
      ADMOB_AD_UNITS: 'ca-app-pub-0000000000000000/1111111111',
      // The audiences native sign-in tokens are checked against (tests/integration/social-sign-in.spec.ts signs its own).
      GOOGLE_CLIENT_ID: 'test-web-client.apps.googleusercontent.com',
      APPLE_APP_BUNDLE_ID: 'uk.co.lewisdigital.pixelpitch.dev',
    },
  },
})
