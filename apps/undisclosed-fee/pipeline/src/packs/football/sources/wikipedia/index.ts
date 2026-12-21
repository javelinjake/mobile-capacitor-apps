import type { SourceFactory } from '../../../../sources/types'
import { wikidataClient } from '@ld/ingest'
import { wikipediaClient } from '@ld/ingest/wikipedia'
import { humansAmong } from '../wikidata/queries'
import { wikipediaAdapter } from './adapter'

const factory: SourceFactory = (deps) => {
  const wikidata = wikidataClient(deps.wikimedia)
  return wikipediaAdapter({ client: wikipediaClient(deps.wikimedia), humans: ids => humansAmong(wikidata, ids), log: deps.log })
}

export default factory
