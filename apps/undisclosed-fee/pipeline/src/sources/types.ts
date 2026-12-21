import type { PoliteHttp, SourceAdapter } from '@ld/ingest'
import type { FeeConfig } from '../config'
import type { SportPack } from '../pack'

export interface SourceDeps {
  config: FeeConfig
  /** The sport being loaded. */
  pack: SportPack
  env: Record<string, string | undefined>
  /** Shared by every source that talks to Wikimedia: their limit is one for all of its services. */
  wikimedia: PoliteHttp
  now: Date
  log: (line: string) => void
}

/** What a source folder's `index.ts` exports by default. */
export type SourceFactory = (deps: SourceDeps) => SourceAdapter
