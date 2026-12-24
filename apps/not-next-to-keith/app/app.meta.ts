/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Not Next to Keith keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'Not Next to Keith',
  shortName: 'Keith',
  description: 'A daily seating plan puzzle. One table, one family, and nobody wants to sit next to Keith.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.notnexttokeith',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: '',
  orientation: 'portrait',
  /** Phones only for version one: every screen is drawn for a phone held upright. */
  tablet: false,
  /** Apple Developer team id (Membership details). Signs the iOS app and verifies Universal Links. */
  appleTeamId: '',
  environments: {
    dev: {},
    staging: { androidSha256: [] },
    prod: { androidSha256: [] },
  },
  /** It declares only the plugins it calls, so it needs no permissions or store answers for features it never uses. */
  minimalNative: true,
  themeColor: '#14483B',
  backgroundColor: '#14483B',
  /** No accounts: the streak and the family album are saved on the device. */
  auth: {
    emailPassword: false,
    anonymous: false,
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
    // One ad after a solved wedding, and ads the player chooses to watch for another hint (src/lib/services/ads.ts).
    ads: true,
  },
  // PLACEHOLDER: the AdMob app ids from the AdMob console. Until they are set, Google's test ids are used, which
  // show only test ads.
  admob: {},
} as const
