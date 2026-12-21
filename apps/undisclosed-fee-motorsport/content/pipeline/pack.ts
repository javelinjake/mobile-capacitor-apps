import { fileURLToPath } from 'node:url'
import { motorsport } from '@ld/undisclosed-fee-core/editions/motorsport'
import { bundlePack } from '@ld/undisclosed-fee-pipeline'
import { seedContent } from '../src'

// The motorsport plug-in for the question pipeline and Studio: the seed's people and questions, which review, scheduling
// and export then treat like football's. Data stays beside this package: .data/ (the database) and out/ (an export).

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export const motorsportPack = bundlePack({
  edition: motorsport,
  seed: seedContent,
  dirs: { data: here('../.data/'), out: here('../out/'), lists: here('./lists/') },
  api: '@ld/api-undisclosed-fee-motorsport',
  words: { examplePrompt: 'Name a driver who won a Grand Prix for McLaren', fans: 'UK Formula One fans' },
})
