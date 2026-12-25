/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Two Point Two keeps everything on the device, so it has no api address and no sign-in methods.
 */
export const appMeta = {
  name: 'Two Point Two',
  shortName: 'Two Point Two',
  description: 'Jack, gun, tyre, gun, jack. You’ve got two seconds.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. It cannot change once in a store. */
  appId: 'uk.co.lewisdigital.twopointtwo',
  /** Production web origin, used for Universal Links / App Links and for the link a time is sent with. Fill in once known. */
  hostname: '',
  orientation: 'portrait',
  /** Phones only. Three fingers on two pads is made for a phone’s width. */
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
  themeColor: '#F2F3F5',
  backgroundColor: '#FF2E63',
  /** No accounts: times are saved on the device. */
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
    // One now and then between practice goes, and nowhere else (src/lib/services/ads.ts).
    ads: true,
  },
  // PLACEHOLDER: the AdMob app ids from the AdMob console. Until they are set, Google's test ids are used, which
  // show only test ads.
  admob: {},
} as const
