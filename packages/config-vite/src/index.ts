import type { BrandAssets } from './brand.ts'
import type { PwaConfigOptions } from './pwa.ts'
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin, type PluginOption, type UserConfig } from 'vite'
import { findBrandAssets } from './brand.ts'
import { devOnlyGuard } from './dev-only.ts'
import { nativeFrontendUrl } from './frontend-url.ts'
import { laterPieces } from './later-pieces.ts'
import { createPwaPlugin } from './pwa.ts'

export { BRAND_WEB_FILES } from './brand.ts'
export type { PwaConfigOptions } from './pwa.ts'
export type BuildTarget = 'web' | 'native'

export interface CreateViteConfigOptions {
  root: string
  port?: number
  /** `native` omits the service worker. IndexedDB caching stays available either way. */
  buildTarget?: BuildTarget
  /** Enable the PWA service worker and manifest. Ignored for native builds. */
  pwa?: PwaConfigOptions
  /**
   * Where `/api` goes in `vite dev` and `vite preview`. The web app calls the backend on its own origin, so the
   * session cookie is first-party. On Vercel the same job is done by a rewrite in vercel.json.
   */
  apiProxy?: string
  /**
   * For an app with no backend (everything is saved on the device): builds need no `VITE_DATA_MODE`. Defaults to
   * false, so every app with an api keeps the guard.
   */
  offlineOnly?: boolean
  /**
   * For an app that has a data mode but no api (its live mode talks to a room server instead): a live native build
   * needs no api address. Defaults to false.
   */
  noApi?: boolean
  /**
   * Written into index.html, so the page has a description and a browser colour without a hand-kept copy. The icons
   * `brand:build` put in `public/` are linked too, and with `hostname` (`appMeta.hostname`) the link preview.
   */
  meta?: PageMeta
  /**
   * The api address for this `APP_ENV`, from `app.meta.ts` (`resolveIdentity(appMeta, APP_ENV).apiUrl`). A native
   * build uses it when `VITE_API_URL` is not set. Web builds ignore it.
   */
  nativeApiUrl?: string
  /** The app's `package.json` version, exposed as `import.meta.env.VITE_APP_VERSION`. */
  version?: string
  /**
   * Files the web build adds at these paths, from `buildAppLinkFiles(appMeta)`: the Universal Links and App Links
   * files under `/.well-known/`. Web builds only.
   */
  appLinks?: Record<string, string>
  /**
   * Strings found only in development and playtest code (a `window` hook's name, a playtest tool's label). A live
   * build that still holds one fails (`devOnlyGuard`), so a mock clock or test reward cannot ship to players. With
   * `offlineOnly` that is every build but a native one made with `APP_ENV=dev`.
   */
  devOnly?: string[]
  /**
   * For an app whose first download is only its first screen (`useLatePiece`): the files it asks for next with `import()`,
   * in order, from the app's folder (`['src/app/the-rest.ts', 'src/world/engine.ts']`). See `laterPieces`.
   */
  later?: string[]
}

/**
 * A release build must talk to the real backend. `VITE_DATA_MODE=mock` is for development, tests and Lighthouse runs,
 * and needs `VITE_ALLOW_MOCK_BUILD=1` to build at all, so a mock app cannot be deployed by accident.
 */
export interface PageMeta {
  name: string
  description: string
  themeColor: string
  /**
   * The production host, for the link preview's full addresses, and the web address a native build puts in shared
   * and emailed links. Empty or missing: no preview tags.
   */
  hostname?: string
}

function htmlMeta(meta: PageMeta, brand: BrandAssets): Plugin {
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const property = (name: string, content: string) => ({ tag: 'meta', attrs: { property: name, content: escape(content) }, injectTo: 'head' as const })
  return {
    name: 'ld-html-meta',
    transformIndexHtml: html => ({
      // A first paint that does not wait for JavaScript: the app's name, centred, where the app will appear.
      html: html.replace('<div id="root"></div>', `<div id="root"><main class="app-shell" aria-busy="true"><span>${escape(meta.name)}</span></main></div>`),
      tags: [
        { tag: 'meta', attrs: { name: 'description', content: escape(meta.description) }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'theme-color', content: escape(meta.themeColor) }, injectTo: 'head' },
        ...(meta.hostname
          ? [property('og:type', 'website'), property('og:title', meta.name), property('og:description', meta.description), property('og:url', `https://${meta.hostname}/`)]
          : []),
        ...brand.tags(html),
      ],
    }),
  }
}

function dataModeGuard(): Plugin {
  return {
    name: 'ld-data-mode-guard',
    configResolved(config) {
      if (config.command !== 'build')
        return
      const env = config.env as Record<string, string | undefined>
      if (env.VITE_DATA_MODE === 'live' || env.VITE_ALLOW_MOCK_BUILD === '1')
        return
      throw new Error('Production builds need VITE_DATA_MODE=live. For a mock-data build (tests, Lighthouse) also set VITE_ALLOW_MOCK_BUILD=1; never deploy it.')
    },
  }
}

/**
 * Build facts the app reads at runtime: the version and build number (for crash reports and live updates) and, for
 * native, the api address and the web address from `app.meta.ts` so they cannot drift from what is being built. An
 * explicit `VITE_API_URL` or `VITE_FRONTEND_URL` still wins. A live native build with no api address at all fails here instead of on the phone.
 */
/**
 * The build's identity for crash reports and live updates: `version+build`. Native release builds use the build
 * number (the release script sets BUILD_NUMBER); a Vercel web build uses the commit. Both come from the environment,
 * so a cached build replays its own release name and the source maps uploaded with it.
 */
export function releaseName(version: string | undefined, env: Record<string, string | undefined> = process.env) {
  const build = env.BUILD_NUMBER?.trim() || env.VERCEL_GIT_COMMIT_SHA?.trim().slice(0, 7) || ''
  return { version: version ?? '0.0.0', build, release: build ? `${version ?? '0.0.0'}+${build}` : version ?? '0.0.0' }
}

function buildInfo(root: string, buildTarget: BuildTarget, nativeApiUrl: string | undefined, noApi: boolean, hostname: string | undefined, version: string | undefined): Plugin {
  return {
    name: 'ld-build-info',
    config(_config, { mode, command }) {
      const env = loadEnv(mode, root, 'VITE_')
      const release = releaseName(version)
      const define: Record<string, string> = {
        'import.meta.env.VITE_APP_VERSION': JSON.stringify(release.version),
        'import.meta.env.VITE_APP_BUILD': JSON.stringify(release.build),
        'import.meta.env.VITE_APP_RELEASE': JSON.stringify(release.release),
        // dev, staging or prod for a native build; the Vercel environment (production, preview) for the web.
        'import.meta.env.VITE_APP_ENV': JSON.stringify(buildTarget === 'native' ? process.env.APP_ENV?.trim() || 'prod' : process.env.VERCEL_ENV?.trim() || mode),
      }

      if (buildTarget === 'native') {
        const apiUrl = env.VITE_API_URL?.trim() || nativeApiUrl?.trim() || ''
        define['import.meta.env.VITE_API_URL'] = JSON.stringify(apiUrl)
        define['import.meta.env.VITE_FRONTEND_URL'] = JSON.stringify(nativeFrontendUrl(env.VITE_FRONTEND_URL, hostname))
        if (command === 'build' && env.VITE_DATA_MODE === 'live' && !apiUrl && !noApi) {
          throw new Error(`A live native build needs an api address. Set environments.${process.env.APP_ENV?.trim() || 'prod'}.apiUrl in app.meta.ts (APP_ENV picks the entry, default prod), or VITE_API_URL.`)
        }
      }

      return { define }
    },
  }
}

/**
 * Uploads source maps to Sentry when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set (a release build on
 * your Mac or on Vercel), so a crash shows the original code. The maps are built hidden (no `sourceMappingURL` in
 * the bundle) and deleted after upload, so they never ship. Without the three variables nothing changes.
 */
function sentrySourceMaps(version: string | undefined): PluginOption[] {
  const authToken = process.env.SENTRY_AUTH_TOKEN?.trim()
  const org = process.env.SENTRY_ORG?.trim()
  const project = process.env.SENTRY_PROJECT?.trim()
  if (!authToken || !org || !project)
    return []
  return [
    {
      name: 'ld-hidden-source-maps',
      apply: 'build',
      config: () => ({ build: { sourcemap: 'hidden' } }),
    },
    sentryVitePlugin({
      authToken,
      org,
      project,
      release: { name: releaseName(version).release },
      sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
      telemetry: false,
    }),
  ]
}

/** Writes generated files into the build output, for the files that are derived from app.meta.ts. */
function emitFiles(files: Record<string, string>): Plugin {
  return {
    name: 'ld-emit-files',
    apply: 'build',
    generateBundle() {
      for (const [fileName, source] of Object.entries(files))
        this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

/** The brand's install icons, unless the app lists its own. */
export function withBrandIcons(pwa: PwaConfigOptions, brand: Pick<BrandAssets, 'icons'>): PwaConfigOptions {
  return !pwa.icons && brand.icons ? { ...pwa, icons: brand.icons, iconSource: false } : pwa
}

export function createViteConfig(options: CreateViteConfigOptions): UserConfig {
  const { root, port = 5173, pwa, buildTarget = 'web', apiProxy, meta, nativeApiUrl, version, appLinks, offlineOnly = false, noApi = false, devOnly = [], later = [] } = options
  const brand = findBrandAssets(root, meta?.hostname || undefined)
  const plugins: PluginOption[] = [
    react(),
    tailwindcss(),
    // An app with no backend saves everything on the device, so it has no data mode to guard. Its dev build for a phone is the one for testing.
    ...(offlineOnly
      ? devOnly.length > 0 ? [devOnlyGuard(devOnly, buildTarget === 'web' || process.env.APP_ENV?.trim() !== 'dev')] : []
      : [dataModeGuard(), devOnlyGuard(devOnly)]),
    buildInfo(root, buildTarget, nativeApiUrl, noApi, meta?.hostname, version),
    ...(meta ? [htmlMeta(meta, brand)] : []),
    ...(buildTarget === 'web' && appLinks ? [emitFiles(appLinks)] : []),
    ...(later.length ? [laterPieces(root, later)] : []),
    ...sentrySourceMaps(version),
  ]
  const proxy = apiProxy ? { '/api': { target: apiProxy, changeOrigin: true } } : undefined

  if (buildTarget !== 'native' && pwa)
    plugins.push(createPwaPlugin(withBrandIcons(pwa, brand)))

  return defineConfig({
    root,
    plugins,
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', `file://${root}/`)),
        // No web push: the Firebase plugin's web version gets a stub instead of the Firebase SDK (see the file).
        'firebase/messaging': fileURLToPath(new URL('./stubs/firebase-messaging.ts', import.meta.url)),
        ...(buildTarget === 'native'
          ? { 'virtual:pwa-register': fileURLToPath(new URL('../../pwa/src/register-stub.ts', import.meta.url)) }
          : {}),
      },
    },
    build: {
      rollupOptions: {
        output: {
          // Framework code changes rarely, app code often. Separate files mean a release re-downloads only the app,
          // and the framework stays in the browser (and service worker) cache.
          manualChunks(id) {
            if (!id.includes('node_modules'))
              return undefined
            if (/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?(?:react|react-dom|scheduler)\//.test(id))
              return 'react'
            if (/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?(?:react-router|@remix-run)/.test(id))
              return 'router'
            if (/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?@tanstack\//.test(id))
              return 'query'
            // A 3D game's renderer: the largest library an app ships, and one that changes only on an upgrade.
            if (/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?three\//.test(id))
              return 'three'
            // A 2D game's engine, for the same reason.
            if (/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?phaser\//.test(id))
              return 'phaser'
            return undefined
          },
        },
      },
    },
    server: {
      port,
      host: true,
      ...(proxy ? { proxy } : {}),
    },
    preview: proxy ? { proxy } : undefined,
  })
}
