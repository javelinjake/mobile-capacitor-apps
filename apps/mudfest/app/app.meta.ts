/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Mudfest keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'Mudfest',
  shortName: 'Mudfest',
  description: 'Run a music festival for one long wet weekend. Book the bands, put the loos somewhere sensible, and shove the mud about.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.mudfest',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: '',
  orientation: 'portrait',
  /** Phones only for the first playable. The field is laid out for one upright screen. */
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
  themeColor: '#1B1412',
  backgroundColor: '#1B1412',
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
