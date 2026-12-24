/**
 * Single source of truth for identity shared by the web manifest, Capacitor config, native project configuration and
 * the api app (which reads the sign-in methods from here).
 */
export const appMeta = {
  name: 'Treble Top',
  shortName: 'Treble Top',
  description: 'Flick real darts with your thumb, and break the rules of the board as you go.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.trebletop',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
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
  themeColor: '#C4152F',
  backgroundColor: '#C4152F',
  /** Nobody signs in to play. Joining a table for tonight's run makes a guest, and a first name is all it asks for. */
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
    // Say the score out loud, off until it is turned on in Settings (src/lib/services/speech.ts).
    speech: true,
  },
} as const
