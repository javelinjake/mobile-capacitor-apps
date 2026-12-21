import { startClient } from '@ld/undisclosed-fee-client'
import { motorsport } from '@ld/undisclosed-fee-core/editions/motorsport'
import { appMeta } from '../app.meta'
import './assets/base.css'

// The motorsport edition: the game is `@ld/undisclosed-fee-client`; this app is its name, theme, seed and native projects.
startClient({
  slug: 'undisclosed-fee-motorsport',
  meta: appMeta,
  edition: motorsport,
  // A constant at build time: a live build drops the import, so the seed (which holds every answer) never ships.
  loadSeed: import.meta.env.VITE_DATA_MODE === 'live' ? null : () => import('@ld/undisclosed-fee-motorsport-content').then(content => content.seedContent),
})
