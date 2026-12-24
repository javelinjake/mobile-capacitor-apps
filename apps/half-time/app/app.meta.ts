/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Half-Time keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'Half-Time',
  shortName: 'Half-Time',
  description: 'Run a small country’s electricity for two minutes at a time, and survive the moment everybody puts the kettle on.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.halftime',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: '',
  orientation: 'portrait',
  /** A phone is held upright. An iPad turns either way: on its side the map is on the left and the controls on the right. */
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
  themeColor: '#C9F0DE',
  backgroundColor: '#C9F0DE',
  /** No accounts: the lights won and the daily results are saved on the device. */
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
    // Speak the frequency, off until it is turned on in Settings (src/lib/services/speech.ts).
    speech: true,
  },
} as const
