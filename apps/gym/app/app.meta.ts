// Working identity. Confirm the name and bundle ID before creating store records.
export const appMeta = {
  name: 'Gym',
  shortName: 'Gym',
  description: 'Plan your lifts and log a workout one set at a time.',
  appId: 'uk.co.lewisdigital.gym',
  hostname: '',
  orientation: 'any',
  tablet: true,
  environments: { dev: {}, staging: {}, prod: {} },
  minimalNative: true,
  themeColor: '#f5f3ee',
  backgroundColor: '#f5f3ee',
  auth: { emailPassword: false, anonymous: false, apple: false, google: false },
} as const
