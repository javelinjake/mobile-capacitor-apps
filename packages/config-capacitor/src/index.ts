import type { CapacitorConfig } from '@capacitor/cli'
import type { NativeCapabilities } from './identity'
import process from 'node:process'

export interface CreateCapacitorConfigOptions {
  /** Reverse-DNS bundle identifier, e.g. `uk.co.lewisdigital.acme`. */
  appId: string
  appName: string
  /** Vite build output. Defaults to `dist`. */
  webDir?: string
  /** Splash background colour, usually the theme's base-100. */
  backgroundColor?: string
  /**
   * Production hostname used for Android App Links and iOS Universal Links.
   * Also sets the WebView origin so cookies/CORS match the web app.
   */
  hostname?: string
  /** `resolveIdentity(...).capabilities`. Adds the plugin settings each one needs. */
  capabilities?: NativeCapabilities
  /** `resolveIdentity(...).apiUrl`. Live updates check `<apiUrl>/api/ota/check`; only an https api turns them on. */
  apiUrl?: string
  /**
   * How the iOS web view makes room for the keyboard. `native` (default) shrinks the whole web view, so the viewport
   * and `dvh` shrink with it, as they already do on Android: a field, its suggestions or a sheet near the bottom of
   * the screen stays above the keyboard. `body` shrinks `<body>` only, so a screen sized to the viewport stays full
   * height and its bottom half sits under the keyboard unless the screen allows for it.
   */
  keyboardResize?: 'body' | 'native'
  /**
   * The colour Android tints the notification icon and app name with on each alert. Pick one that reads on both a
   * light and a dark shade. Without it, the system's grey.
   */
  notificationColor?: string
}

/**
 * Shared Capacitor config. Live reload against the Vite dev server is enabled
 * only when `CAP_SERVER_URL` is set (see `pnpm cap:dev`).
 */
export function createCapacitorConfig(options: CreateCapacitorConfigOptions): CapacitorConfig {
  const {
    appId,
    appName,
    webDir = 'dist',
    backgroundColor = '#ffffff',
    hostname,
    capabilities = {},
    apiUrl,
    keyboardResize = 'native',
    notificationColor,
  } = options

  // Live updates need an https api (a local dev api is http, and dev builds do not need them).
  const otaUrl = capabilities.ota && apiUrl && /^https:\/\//.test(apiUrl) ? `${apiUrl.replace(/\/+$/, '')}/api/ota/check` : undefined

  const liveReloadUrl = process.env.CAP_SERVER_URL?.trim()

  return {
    appId,
    appName,
    webDir,
    server: {
      androidScheme: 'https',
      ...(hostname ? { hostname } : {}),
      ...(liveReloadUrl ? { url: liveReloadUrl, cleartext: true } : {}),
    },
    ios: {
      // 'never' so the web view draws under the status bar and CSS env(safe-area-inset-*) applies
      contentInset: 'never',
      backgroundColor,
      preferredContentMode: 'mobile',
    },
    android: {
      backgroundColor,
      allowMixedContent: Boolean(liveReloadUrl),
    },
    plugins: {
      SplashScreen: {
        launchAutoHide: false,
        backgroundColor,
        showSpinner: false,
      },
      Keyboard: {
        resize: keyboardResize,
        resizeOnFullScreen: true,
      },
      StatusBar: {
        overlaysWebView: true,
      },
      // The app's own notification icon, a white silhouette `brand:build` draws (docs/brand.md). Without it Android
      // shows its grey "i" on every alert.
      LocalNotifications: {
        smallIcon: 'ic_stat_notify',
        ...(notificationColor ? { iconColor: notificationColor } : {}),
      },
      // Edge to edge on Android: the web view draws under the system bars, and the insets reach the page as
      // env(safe-area-inset-*) and as --safe-area-inset-* (which older Android WebViews need; @ld/mobile-ui's
      // safe-area.css reads both). The hint stops a jump on launch, since the apps' index.html sets viewport-fit=cover.
      SystemBars: {
        insetsHandling: 'css',
        initialViewportFitValueHint: 'cover',
      },
      ...(capabilities.push
        ? {
            // Show a banner, sound and badge even when the push arrives while the app is open (iOS).
            FirebaseMessaging: { presentationOptions: ['badge', 'sound', 'alert'] },
          }
        : {}),
      ...(capabilities.ota
        ? {
            CapacitorUpdater: otaUrl
              ? {
                  // Check in the background, download, and switch when the app is next backgrounded.
                  autoUpdate: true,
                  updateUrl: otaUrl,
                  // Our own api answers the checks; nothing goes to Capgo's cloud.
                  statsUrl: '',
                  // A bundle that has not called markAppReady() by then is rolled back.
                  appReadyTimeout: 10_000,
                  autoDeleteFailed: true,
                  autoDeletePrevious: true,
                  // A new store build starts from its own bundle, never an older live update.
                  resetWhenUpdate: true,
                }
              : { autoUpdate: false, statsUrl: '' },
          }
        : {}),
    },
    ...(capabilities.push
      ? {
          // The Firebase plugins share Swift package names; a symlink avoids SwiftPM's identity collision.
          experimental: { ios: { spm: { packageOptions: { '@capacitor-firebase/messaging': { symlink: true } } } } },
        }
      : {}),
  }
}
