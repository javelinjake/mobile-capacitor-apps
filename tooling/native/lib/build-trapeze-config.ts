import type { AdMobIds, NativeCapabilities, UsageStrings } from '../../../packages/config-capacitor/src/identity'

export interface NativeIdentity {
  appId: string
  name: string
  version: string
  buildNumber: number
  hostname?: string
  /** Locks the app. Omit for `any`. */
  orientation?: 'portrait' | 'landscape' | 'any'
  /**
   * False: an iPhone-only app (iPad runs it in iPhone size, portrait). True (the default): a real iPad app. A portrait
   * app then rotates freely on iPad, since iPadOS expects apps to fit any window shape (portrait-only needed
   * `UIRequiresFullScreen`, deprecated in iPadOS 26); the layout keeps a phone-width column centred.
   */
  tablet?: boolean
  /** iOS usage strings shown in permission prompts; required for App Store review. */
  usage: Required<UsageStrings>
  /** Features that need permissions or entitlements. Omitted means all off. */
  capabilities?: Required<NativeCapabilities>
  /** Apple team for automatic signing, so Xcode needs no team picked by hand (which a restore would undo). */
  appleTeamId?: string
  /** AdMob app ids, written for `capabilities.ads`. */
  admob?: AdMobIds
  /** The app offers Sign in with Apple (`auth.apple` in app.meta.ts), which needs its own entitlement. */
  signInWithApple?: boolean
}

/** Google's own SKAdNetwork id, which AdMob needs on iOS. The ids of other ad networks are added only with mediation. */
const GOOGLE_SKADNETWORK = 'cstr6suwn9.skadnetwork'
const ADMOB_ANDROID_KEY = 'com.google.android.gms.ads.APPLICATION_ID'

export interface TrapezeConfig {
  platforms: {
    ios: Record<string, unknown>
    android: Record<string, unknown>
  }
}

const IOS_PORTRAIT = ['UIInterfaceOrientationPortrait']
const IOS_LANDSCAPE = ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight']
const IOS_ALL = ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown', ...IOS_LANDSCAPE]

const NO_CAPABILITIES: Required<NativeCapabilities> = {
  push: false,
  location: false,
  biometrics: false,
  barcode: false,
  audio: false,
  filePicker: false,
  ota: false,
  ads: false,
  speech: false,
}

function iosOrientations(orientation: NativeIdentity['orientation'], tablet: boolean) {
  const phone = orientation === 'portrait' ? IOS_PORTRAIT : orientation === 'landscape' ? IOS_LANDSCAPE : ['UIInterfaceOrientationPortrait', ...IOS_LANDSCAPE]
  const ipad = !tablet ? phone : orientation === 'landscape' ? IOS_LANDSCAPE : IOS_ALL
  return { phone, ipad }
}

/**
 * Android manifest entries this tool owns. Every run deletes all of them and adds back the ones the app's
 * capabilities ask for, so running twice changes nothing and turning a capability off removes its permission.
 * Plugins declare their own permissions in their library manifests too; Gradle merges duplicates.
 */
interface ManagedNode {
  /** XPath of the node to remove before re-adding. */
  match: string
  /** Where it is added. */
  parent: 'manifest' | 'manifest/application' | 'manifest/application/activity'
  xml: string
}

function permission(name: string): ManagedNode {
  return {
    match: `manifest/uses-permission[@android:name="${name}"]`,
    parent: 'manifest',
    xml: `<uses-permission android:name="${name}" />`,
  }
}

/**
 * A permission a plugin's own manifest asks for that the app must not ship with. Gradle's manifest merger drops it
 * from the built app (`tools:node="remove"`, which needs the `tools` namespace on `<manifest>`).
 */
function removedPermission(name: string): ManagedNode {
  return {
    match: `manifest/uses-permission[@android:name="${name}"]`,
    parent: 'manifest',
    xml: `<uses-permission android:name="${name}" tools:node="remove" />`,
  }
}

/**
 * Local notifications are scheduled inexact (`@ld/native/notifications`), so the exact-alarm permission the plugin
 * declares is never used. Google Play only lets alarm, timer and calendar apps publish with it.
 */
const NEVER_SHIPPED = [removedPermission('android.permission.SCHEDULE_EXACT_ALARM'), removedPermission('android.permission.USE_EXACT_ALARM')]

function optionalFeature(name: string): ManagedNode {
  return {
    match: `manifest/uses-feature[@android:name="${name}"]`,
    parent: 'manifest',
    // Not required: the store still offers the app to devices without the hardware, and the app falls back.
    xml: `<uses-feature android:name="${name}" android:required="false" />`,
  }
}

function androidNodes(capabilities: Required<NativeCapabilities>, hostname: string | undefined, admob: AdMobIds | undefined) {
  const adMob: ManagedNode = {
    match: `manifest/application/meta-data[@android:name="${ADMOB_ANDROID_KEY}"]`,
    parent: 'manifest/application',
    xml: `<meta-data android:name="${ADMOB_ANDROID_KEY}" android:value="${admob?.androidAppId ?? ''}" />`,
  }
  const byCapability: Array<[boolean, ManagedNode[]]> = [
    [capabilities.push, [permission('android.permission.POST_NOTIFICATIONS')]],
    [capabilities.location, [
      permission('android.permission.ACCESS_COARSE_LOCATION'),
      permission('android.permission.ACCESS_FINE_LOCATION'),
      optionalFeature('android.hardware.location.gps'),
    ]],
    [capabilities.biometrics, [permission('android.permission.USE_BIOMETRIC')]],
    [capabilities.barcode, [permission('android.permission.CAMERA'), optionalFeature('android.hardware.camera')]],
    [capabilities.ads && !!admob, [adMob]],
  ]

  const appLink: ManagedNode = {
    match: 'manifest/application/activity/intent-filter[@android:autoVerify="true"]',
    parent: 'manifest/application/activity',
    xml: [
      '<intent-filter android:autoVerify="true">',
      '  <action android:name="android.intent.action.VIEW" />',
      '  <category android:name="android.intent.category.DEFAULT" />',
      '  <category android:name="android.intent.category.BROWSABLE" />',
      `  <data android:scheme="https" android:host="${hostname ?? ''}" />`,
      '</intent-filter>',
    ].join('\n'),
  }

  const all = [...byCapability.flatMap(([, nodes]) => nodes), ...NEVER_SHIPPED, appLink]
  const wanted = [...byCapability.filter(([on]) => on).flatMap(([, nodes]) => nodes), ...NEVER_SHIPPED, ...(hostname ? [appLink] : [])]
  return { all, wanted }
}

/** Text for an Android string resource: XML's own characters, and the quotes Android wants escaped. */
const androidString = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(["'])/g, '\\$1')

/**
 * Builds the Trapeze configuration object from app metadata so identity lives
 * in `app.meta.ts` and `package.json`, never hand-edited in Xcode or Gradle.
 */
export function buildTrapezeConfig(identity: NativeIdentity): TrapezeConfig {
  const hostname = identity.hostname?.trim() || undefined
  const capabilities = identity.capabilities ?? NO_CAPABILITIES
  const orientations = iosOrientations(identity.orientation, identity.tablet ?? true)

  const infoEntries: Record<string, unknown> = {
    NSCameraUsageDescription: identity.usage.camera,
    NSPhotoLibraryUsageDescription: identity.usage.photos,
    NSPhotoLibraryAddUsageDescription: identity.usage.photos,
    UIViewControllerBasedStatusBarAppearance: true,
    UIStatusBarStyle: 'UIStatusBarStyleDefault',
    // The app only uses standard HTTPS, which is exempt. Saves the export-compliance question on every upload.
    ITSAppUsesNonExemptEncryption: false,
  }
  if (capabilities.location)
    infoEntries.NSLocationWhenInUseUsageDescription = identity.usage.location
  if (capabilities.biometrics)
    infoEntries.NSFaceIDUsageDescription = identity.usage.faceId
  if (capabilities.ads && identity.admob)
    infoEntries.GADApplicationIdentifier = identity.admob.iosAppId

  const iosTarget: Record<string, unknown> = {
    bundleId: identity.appId,
    displayName: identity.name,
    version: identity.version,
    buildNumber: identity.buildNumber,
    plist: [
      { replace: false, entries: [infoEntries] },
      {
        // Trapeze merges arrays unless told to replace them, which would keep the template's landscape entries.
        replace: true,
        entries: [
          {
            'UISupportedInterfaceOrientations': orientations.phone,
            'UISupportedInterfaceOrientations~ipad': orientations.ipad,
            // Silent pushes wake the app to refresh. Only written when on: an empty list is not worth the risk at
            // review, so turning push off later means deleting this key in Info.plist by hand.
            ...(capabilities.push ? { UIBackgroundModes: ['remote-notification'] } : {}),
            // As with push: only written when on, so turning ads off later means deleting it in Info.plist by hand.
            ...(capabilities.ads ? { SKAdNetworkItems: [{ SKAdNetworkIdentifier: GOOGLE_SKADNETWORK }] } : {}),
          },
        ],
      },
    ],
  }

  // A phone-only app is an iPhone app: on an iPad it runs in iPhone size rather than stretched. Set both ways, so
  // switching `tablet` back on also undoes an earlier iPhone-only run.
  iosTarget.buildSettings = {
    TARGETED_DEVICE_FAMILY: identity.tablet === false ? '1' : '1,2',
    ...(identity.appleTeamId ? { DEVELOPMENT_TEAM: identity.appleTeamId, CODE_SIGN_STYLE: 'Automatic' } : {}),
  }

  const entitlements: Record<string, unknown> = {}
  if (hostname)
    entitlements['com.apple.developer.associated-domains'] = [`applinks:${hostname}`, `webcredentials:${hostname}`]
  // `development` is right in the project: Xcode switches it to `production` when it exports for the App Store.
  if (capabilities.push)
    entitlements['aps-environment'] = 'development'
  // Without it the Apple sheet fails on the phone (error 1000). Xcode's automatic signing turns the capability on for
  // the App ID from this.
  if (identity.signInWithApple)
    entitlements['com.apple.developer.applesignin'] = ['Default']
  if (Object.keys(entitlements).length > 0)
    iosTarget.entitlements = [entitlements]

  const android: Record<string, unknown> = {
    packageName: identity.appId,
    appName: identity.name,
    versionName: identity.version,
    versionCode: identity.buildNumber,
    // `appName` sets `app_name` only. The launcher shows the activity's label, which Capacitor writes once when the
    // project is added, so without this a renamed app keeps its old name under its icon.
    xml: [{
      resFile: 'values/strings.xml',
      target: 'resources/string[@name="title_activity_main"]',
      replace: `<string name="title_activity_main">${androidString(identity.name)}</string>`,
    }],
  }

  const { all, wanted } = androidNodes(capabilities, hostname, identity.admob)
  const manifest: Array<Record<string, unknown>> = [
    {
      // Android's cloud backup would restore WebView storage and encrypted credentials whose keys stay behind in
      // the old device's Keystore. The account lives on the server, so a fresh install signs in again instead.
      file: 'AndroidManifest.xml',
      target: 'manifest/application',
      attrs: { 'android:allowBackup': 'false' },
    },
    // For the `tools:node="remove"` entries below.
    { file: 'AndroidManifest.xml', target: 'manifest', attrs: { 'xmlns:tools': 'http://schemas.android.com/tools' } },
    { file: 'AndroidManifest.xml', delete: all.map(node => node.match).join(' | ') },
  ]

  if (identity.orientation === 'portrait' || identity.orientation === 'landscape') {
    manifest.push({
      file: 'AndroidManifest.xml',
      target: 'manifest/application/activity',
      attrs: { 'android:screenOrientation': identity.orientation },
    })
  }

  for (const parent of ['manifest', 'manifest/application', 'manifest/application/activity'] as const) {
    const xml = wanted.filter(node => node.parent === parent).map(node => node.xml)
    if (xml.length > 0)
      manifest.push({ file: 'AndroidManifest.xml', target: parent, inject: xml.join('\n') })
  }

  android.manifest = manifest

  return {
    platforms: {
      ios: { targets: { App: iosTarget } },
      android,
    },
  }
}

const BUILD_NUMBER_EPOCH = Date.UTC(2025, 0, 1)

/**
 * Monotonic build number: minutes since 2025-01-01. Stays well inside
 * Android's versionCode limit (2.1 billion) for centuries.
 */
export function deriveBuildNumber(now = new Date()): number {
  return Math.max(1, Math.floor((now.getTime() - BUILD_NUMBER_EPOCH) / 60_000))
}

/** Google Play's largest versionCode. */
export const MAX_BUILD_NUMBER = 2_100_000_000

/**
 * The build number for a release: `BUILD_NUMBER` when it is set (CI pins one for every step of a release), otherwise
 * derived from the clock. Refuses anything but a whole number Play accepts, instead of writing `NaN` into the projects.
 */
export function resolveBuildNumber(value: string | undefined, now = new Date()): number {
  const text = value?.trim()
  if (!text)
    return deriveBuildNumber(now)
  const number = /^\d+$/.test(text) ? Number(text) : Number.NaN
  if (!(number >= 1 && number <= MAX_BUILD_NUMBER))
    throw new Error(`BUILD_NUMBER must be a whole number from 1 to ${MAX_BUILD_NUMBER}, not "${value}". Unset it to use the default.`)
  return number
}
