import process from 'node:process'
import { createCapacitorConfig } from '@ld/config-capacitor'
import { resolveIdentity } from '@ld/config-capacitor/identity'
import { appMeta } from './app.meta'

const identity = resolveIdentity(appMeta, process.env.APP_ENV)

export default createCapacitorConfig({
  appId: identity.appId,
  appName: identity.name,
  backgroundColor: appMeta.backgroundColor,
  hostname: identity.hostname,
  capabilities: identity.capabilities,
  apiUrl: process.env.VITE_API_URL?.trim() || identity.apiUrl,
  // What this app has always shipped with. New apps get the default, 'native' (docs/mobile-ux.md).
  keyboardResize: 'body',
  // The crest's pink: it reads on a light and a dark notification shade, where the theme's yellow would not.
  notificationColor: '#ff4f79',
})
