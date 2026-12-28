import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { buildAppLinkFiles } from '@ld/config-capacitor/app-links'
import { resolveIdentity } from '@ld/config-capacitor/identity'
import { createViteConfig } from '@ld/config-vite'
import { appMeta } from './app.meta'

const root = fileURLToPath(new URL('.', import.meta.url))
const buildTarget = process.env.VITE_BUILD_TARGET === 'native' ? 'native' : 'web'
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default createViteConfig({
  root,
  buildTarget,
  version,
  // Only read for native builds, so APP_ENV picks the api address the same way it picks the bundle id.
  nativeApiUrl: buildTarget === 'native' ? resolveIdentity(appMeta, process.env.APP_ENV).apiUrl : undefined,
  // Universal Links and App Links files, once app.meta.ts has the Apple team id and Android fingerprints.
  appLinks: buildAppLinkFiles(appMeta),
  apiProxy: process.env.VITE_API_PROXY ?? 'http://localhost:3001',
  // Strings found only in development and playtest code (a `window` hook's name, a playtest tool's label): a live
  // build that still holds one fails (docs/native-release.md, "Release builds hold no development code").
  devOnly: ['__oneLapPlaytest', 'Playtest tools', 'Bartholomew', 'Harbour Hairpins', 'Post Office Corner'],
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
        // The pretend server holds the whole season's tracks and the levels (about 1.5 MB). The live app never does, so it keeps the usual limit.
        maxPrecacheKb: process.env.VITE_DATA_MODE === 'mock' ? 1700 : undefined,
      }
    : undefined,
})
