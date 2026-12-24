/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Any Other Business keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'Any Other Business',
  shortName: 'AOB',
  description: 'Run England’s pettiest parish council. Swipe each motion through or throw it out, and try to last the year.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.anyotherbusiness',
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
  themeColor: '#2F55D4',
  backgroundColor: '#2F55D4',
  /** No accounts: the term, the endings and the by-laws are saved on the device. */
  auth: {
    emailPassword: false,
    anonymous: false,
    apple: false,
    google: false,
  },
  /** No adverts. They had a vote about it. */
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
