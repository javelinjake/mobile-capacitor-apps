import type { SourceFactory } from '../types'
import { sitelinksAdapter } from '@ld/ingest'

const factory: SourceFactory = () => sitelinksAdapter()

export default factory
