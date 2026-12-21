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
  // Muddle Club has no api: a live build talks to the room server (VITE_ROOM_URL).
  noApi: true,
  // Universal Links and App Links files, once app.meta.ts has the Apple team id and Android fingerprints.
  appLinks: buildAppLinkFiles(appMeta),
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
