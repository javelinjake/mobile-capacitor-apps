import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createViteConfig } from '@ld/config-vite'
import { appMeta } from './app.meta'

const root = fileURLToPath(new URL('.', import.meta.url))
const buildTarget = process.env.VITE_BUILD_TARGET === 'native' ? 'native' : 'web'
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default createViteConfig({
  root,
  buildTarget,
  version,
  // Nothing to call: everything stays on the device.
  offlineOnly: true,
  noApi: true,
  // The Playtest page is for a test build. Any other that still has the word in it fails, and so does one with the villages it skips to.
  devOnly: ['Playtest', 'last-free-evening'],
  // Fetched while the first screen is up: the whole game, and once that is here, the village's picture with Phaser.
  later: ['src/app/the-game.ts', 'src/world/world.ts'],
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
        // Phaser is one file of about 1,500 kB, and the game's rules, words and pictures are another of about 3,000. Without
        // either there is no playing offline, and the build fails if one is over. Neither is in the first download, which has
        // a limit of its own in tooling/apps/apps.config.json.
        maxPrecacheKb: 3500,
      }
    : undefined,
})
