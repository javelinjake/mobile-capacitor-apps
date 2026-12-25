/**
 * Single source of truth for identity shared by the web manifest, Capacitor config, native project configuration and
 * the api app (which reads the sign-in methods from here).
 */
export const appMeta = {
  name: 'Mother Dough',
  shortName: 'Mother Dough',
  description: 'Grow a sourdough starter, name it, and give half of it away.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.motherdough',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known: a gift is a link. */
  hostname: '',
  orientation: 'portrait',
  /** A phone is held upright. An iPad turns either way, with the game in a column down the middle. */
  tablet: true,
  /** Apple Developer team id (Membership details). Signs the iOS app and verifies Universal Links. */
  appleTeamId: '',
  /**
   * One entry per build environment (APP_ENV). Fill in each api address once it exists. androidSha256 is the Play
   * app signing key's SHA-256 for that bundle id (Play Console > App integrity), for Android App Links.
   */
  environments: {
    dev: { apiUrl: 'http://localhost:3001' },
    staging: { apiUrl: '', androidSha256: [] },
    prod: { apiUrl: '', androidSha256: [] },
  },
  /** It declares only the plugins it calls, so it needs no permissions or store answers for features it never uses. */
  minimalNative: true,
  themeColor: '#CFE3F2',
  backgroundColor: '#CFE3F2',
  /** Nobody signs in. Taking a starter home makes a guest, and what the starter is called is all it asks. */
  auth: {
    emailPassword: false,
    anonymous: true,
    apple: false,
    google: false,
  },
  capabilities: {
    push: false,
    location: false,
    biometrics: false,
    barcode: false,
    audio: false,
    filePicker: false,
    ota: false,
    ads: false,
  },
} as const
