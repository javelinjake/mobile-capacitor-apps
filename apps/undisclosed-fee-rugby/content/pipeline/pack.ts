import { fileURLToPath } from 'node:url'
import { rugby } from '@ld/undisclosed-fee-core/editions/rugby'
import { bundlePack } from '@ld/undisclosed-fee-pipeline'
import { seedContent } from '../src'

// The rugby plug-in for the question pipeline and Studio: the seed's people and questions, which review, scheduling
// and export then treat like football's. Data stays beside this package: .data/ (the database) and out/ (an export).

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export const rugbyPack = bundlePack({
  edition: rugby,
  seed: seedContent,
  dirs: { data: here('../.data/'), out: here('../out/'), lists: here('./lists/') },
  api: '@ld/api-undisclosed-fee-rugby',
  words: { examplePrompt: 'Name a player who started a World Cup final', fans: 'UK rugby union fans' },
})
