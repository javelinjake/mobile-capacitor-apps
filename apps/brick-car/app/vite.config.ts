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
  // Nothing to call: everything is saved on the device.
  offlineOnly: true,
  meta: { name: appMeta.name, description: appMeta.description, themeColor: appMeta.themeColor },
  pwa: buildTarget === 'web'
    ? {
        name: appMeta.name,
        shortName: appMeta.shortName,
        description: appMeta.description,
        themeColor: appMeta.themeColor,
        backgroundColor: appMeta.backgroundColor,
        devEnabled: process.env.VITE_PWA_DEV === 'true',
        orientation: appMeta.orientation,
        // The physics engine ships as one large chunk. It must be precached or the game would not start offline.
        maxPrecacheKb: 6000,
        // The places are part of the game: every one of them has to be there with no signal.
        extraGlobPatterns: ['**/*.{webp,glb}'],
        iconSource: false,
      }
    : undefined,
})
