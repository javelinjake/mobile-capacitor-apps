/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Skirting Board GP keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'Skirting Board GP',
  shortName: 'Skirting GP',
  description: 'Build a toy race circuit round the house, room by room, and watch the cars go.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.skirtingboardgp',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: '',
  orientation: 'portrait',
  /** Phones only for the first playable. Tablets come with the spectator and polish milestone. */
  tablet: false,
  /** Apple Developer team id (Membership details). Signs the iOS app and verifies Universal Links. */
  appleTeamId: '',
  environments: {
    dev: {},
    staging: { androidSha256: [] },
    prod: { androidSha256: [] },
  },
  /**
   * It calls only app state, haptics, preferences, orientation, splash and the status bar, so it declares only those
   * plugins: no permissions or store answers for features it never uses.
   */
  minimalNative: true,
  themeColor: '#031832',
  backgroundColor: '#031832',
  /** No accounts: progress is saved on the device. */
  auth: {
    emailPassword: false,
    anonymous: false,
    apple: false,
    google: false,
  },
  /** Every optional native feature stays off for the first playable (no push, ads, live updates or audio plugin). */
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
