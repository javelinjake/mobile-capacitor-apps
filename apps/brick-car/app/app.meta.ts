/**
 * Single source of truth for identity shared by the web manifest, Capacitor config and native project configuration.
 * Brick Car has no backend, so there are no sign-in methods and no api addresses.
 */
export const appMeta = {
  name: 'Brick Car',
  shortName: 'Brick Car',
  description: 'Build a toy car from bricks, drive it, change it, and drive again.',
  /** Reverse-DNS identifier used for the iOS bundle ID and Android application ID. */
  appId: 'uk.co.lewisdigital.brickcar',
  /** Production web origin, used for Universal Links / App Links. Fill in once the domain is known. */
  hostname: '',
  orientation: 'landscape',
  /** Phones and tablets: the game fills the screen in landscape on both. */
  tablet: true,
  environments: {
    dev: {},
    staging: {},
    prod: {},
  },
  /** It calls only the camera, orientation, haptics, preferences and the status bar, so it declares only those plugins. */
  minimalNative: true,
  /** Why it asks, in the words the phone shows. A photo of a real car becomes a car in the game, and goes nowhere else. */
  usage: {
    camera: 'Brick Car uses the camera to turn a photo of your real brick car into one you can drive. The photo stays on your device.',
    photos: 'Brick Car lets you choose a photo of your real brick car to turn into one you can drive. The photo stays on your device.',
  },
  themeColor: '#0f2a4a',
  backgroundColor: '#0b1f3a',
  auth: {
    emailPassword: false,
    anonymous: false,
    apple: false,
    google: false,
  },
} as const
