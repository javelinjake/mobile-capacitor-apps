/**
 * Single source of truth for identity shared by the web manifest, Capacitor config, native project configuration and
 * the api app (which reads the sign-in methods from here).
 */
export const appMeta = {
  name: 'Muddle Club',
  shortName: 'Muddle Club',
  description: 'Party games for a room full of phones: quiz, draw, bluff, shout and keep your tea level.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. */
  appId: 'uk.co.lewisdigital.muddleclub',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: 'muddleclub.app',
  orientation: 'portrait',
  tablet: false,
  /** Apple Developer team id (Membership details). Signs the iOS app and verifies Universal Links. */
  appleTeamId: '',
  /**
   * One entry per build environment (APP_ENV). There is no api, so no addresses: the room server's is VITE_ROOM_URL.
   * androidSha256 is the Play app signing key's SHA-256 for that bundle id (Play Console > App integrity), for
   * Android App Links.
   */
  environments: {
    dev: {},
    staging: { androidSha256: [] },
    prod: { androidSha256: [] },
  },
  themeColor: '#BFE0C8',
  backgroundColor: '#BFE0C8',
  /**
   * Sign-in methods this app offers. Players are guests and never sign in; buyers will sign in by email link once the
   * api exists, so no method is on yet. Google needs Apple as well: the App Store requires it.
   */
  auth: {
    emailPassword: false,
    anonymous: false,
    apple: false,
    google: false,
  },
  /**
   * Native features that need a permission prompt, an entitlement or a config file, so each is off until the app
   * needs it. To turn one on: set it here, add its plugin to package.json with "catalog:" (the list is in
   * tooling/native/lib/native-features.ts), then `pnpm native:configure` writes the permissions. Push also needs the
   * Firebase files in firebase/<env>/ (docs/native-release.md). Permission wording can be replaced with `usage`.
   */
  capabilities: {
    push: false,
    location: false,
    biometrics: false,
    barcode: false,
    audio: false,
    filePicker: false,
    ota: false,
  },
} as const
