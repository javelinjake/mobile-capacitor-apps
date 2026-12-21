import type { SourceFactory } from '../../../../sources/types'
import { wikidataClient } from '@ld/ingest'
import { wikidataAdapter } from './adapter'

const factory: SourceFactory = deps => wikidataAdapter({ client: wikidataClient(deps.wikimedia) })

export default factory
