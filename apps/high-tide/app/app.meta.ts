/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * High Tide keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'High Tide',
  shortName: 'High Tide',
  description: 'You’ve got ten scoops of sand, and the sea’s coming in.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.hightide',
  /** Production web origin, used for Universal Links / App Links and for the link sent with a clip. Fill in once known. */
  hostname: '',
  orientation: 'portrait',
  /** A phone is held upright. An iPad turns either way: the beach fits what is left above the panel. */
  tablet: true,
  /** Apple Developer team id (Membership details). Signs the iOS app and verifies Universal Links. */
  appleTeamId: '',
  environments: {
    dev: {},
    staging: { androidSha256: [] },
    prod: { androidSha256: [] },
  },
  /** It declares only the plugins it calls, so it needs no permissions or store answers for features it never uses. */
  minimalNative: true,
  themeColor: '#1E9CBC',
  backgroundColor: '#1E9CBC',
  /** No accounts: stars and digging are saved on the device. */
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
    // One short advert after every fourth beach beaten, from the eleventh on (src/lib/services/ads.ts).
    ads: true,
  },
  // The iPhone's share sheet can save a clip to Photos, and says this when it asks.
  usage: { photos: 'High Tide saves a clip to your photos when you ask it to.' },
  // PLACEHOLDER: the AdMob app ids from the AdMob console. Until they are set, Google's test ids are used, which
  // show only test ads.
  admob: {},
} as const
