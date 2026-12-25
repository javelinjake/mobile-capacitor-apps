/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * The Queue keeps everything on the phone, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'The Queue',
  shortName: 'The Queue',
  description: 'Three people are outside a door. Join the back.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.thequeue',
  /** Production web origin, used for Universal Links / App Links. Nothing links into the game, so there isn't one. */
  hostname: '',
  /** Phones only, held upright. */
  orientation: 'portrait',
  tablet: false,
  /** Apple Developer team id (Membership details). Signs the iOS app. */
  appleTeamId: '',
  environments: {
    dev: {},
    staging: { androidSha256: [] },
    prod: { androidSha256: [] },
  },
  /** It declares only the plugins it calls, so it needs no permissions or store answers for features it never uses. */
  minimalNative: true,
  themeColor: '#FFC72C',
  backgroundColor: '#FFC72C',
  /** What an iPhone says the first time a ticket is saved to Photos from the share sheet. Nothing else here is asked for. */
  usage: { photos: 'So your ticket can be saved to your photos.' },
  /** No accounts: the queue is saved on the phone. */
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
    ads: false,
  },
} as const
