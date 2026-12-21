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
  // Mock and playtest code a live build must not hold: the mock clock and playtest hooks, fault injection, the
  // playtest tools in Settings. The build fails if one is left in.
  devOnly: ['__pixelPitchClock', '__pixelPitchPlaytest', '__pixelPitchFaults', 'Up five leagues'],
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
        // The sound effects, so the game sounds the same offline.
        extraGlobPatterns: ['**/*.m4a'],
        // The main chunk holds the game rules (core) as well as the screens, and has outgrown the 600 KB default. It must
        // be precached or the game would not open offline. Splitting it is the better fix if it keeps growing.
        maxPrecacheKb: 800,
      }
    : undefined,
})
