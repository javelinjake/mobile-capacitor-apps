import { startClient } from '@ld/undisclosed-fee-client'
import { rugby } from '@ld/undisclosed-fee-core/editions/rugby'
import { appMeta } from '../app.meta'
import './assets/base.css'

// The rugby edition: the game is `@ld/undisclosed-fee-client`; this app is its name, theme, seed and native projects.
startClient({
  slug: 'undisclosed-fee-rugby',
  meta: appMeta,
  edition: rugby,
  // A constant at build time: a live build drops the import, so the seed (which holds every answer) never ships.
  loadSeed: import.meta.env.VITE_DATA_MODE === 'live' ? null : () => import('@ld/undisclosed-fee-rugby-content').then(content => content.seedContent),
})
