import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { buildAppLinkFiles } from '@ld/config-capacitor/app-links'
import { createViteConfig } from '@ld/config-vite'
import { appMeta } from './app.meta'

const root = fileURLToPath(new URL('.', import.meta.url))
const buildTarget = process.env.VITE_BUILD_TARGET === 'native' ? 'native' : 'web'
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default createViteConfig({
  root,
  buildTarget,
  version,
  // No api: the game is saved on the device. The data mode still decides the build: `mock` is the playtest build with
  // its panel in Settings, `live` is what players get, and a live build may not hold the playtest code below.
  noApi: true,
  // Universal Links and App Links files, once app.meta.ts has the Apple team id and Android fingerprints.
  appLinks: buildAppLinkFiles(appMeta),
  // Strings found only in the testing panel and the pretend shop: a live build that still holds one fails (docs/native-release.md,
  // "Release builds hold no development code").
  // The price is the pretend shop's: a real one comes from the store and is never written down.
  devOnly: ['__theQueueTesting', 'Pretend to be away', '£2.99'],
  shopKeys: ['VITE_REVENUECAT_IOS_KEY', 'VITE_REVENUECAT_ANDROID_KEY'],
  // The icons brand:build put in public/ are linked and listed by themselves (docs/brand.md).
  meta: { name: appMeta.name, description: appMeta.description, themeColor: appMeta.themeColor, hostname: appMeta.hostname },
  pwa: buildTarget === 'web'
    ? {
        name: appMeta.name,
        shortName: appMeta.shortName,
        description: appMeta.description,
        themeColor: appMeta.themeColor,
        backgroundColor: appMeta.backgroundColor,
        devEnabled: process.env.VITE_PWA_DEV === 'true',
        orientation: appMeta.orientation,
      }
    : undefined,
})
