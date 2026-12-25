/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Little Fixing has no backend, so there are no sign-in methods and no api addresses. Confirm the name and bundle ID
 * before creating store records.
 */
export const appMeta = {
  name: 'Little Fixing',
  shortName: 'Little Fixing',
  description: 'Everything here is missing a small part. You’ve got a 3D printer and nowhere to be.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. */
  appId: 'uk.co.lewisdigital.littlefixing',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: '',
  /** Upright it is a handheld, sideways the village fills the screen. */
  orientation: 'any',
  tablet: true,
  environments: { dev: {}, staging: {}, prod: {} },
  /** It calls only orientation, haptics, preferences, the status bar and the store (for the ticket), so it declares only those plugins. */
  minimalNative: true,
  /** The handheld's sand plastic, and the dark round a small room. */
  themeColor: '#e8cd96',
  backgroundColor: '#e8cd96',
  auth: { emailPassword: false, anonymous: false, apple: false, google: false },
} as const
