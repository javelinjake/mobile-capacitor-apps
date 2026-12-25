import type { FamilyResponse, JarRecord, KeptStarter, Piece, SplitResponse } from '@ld/mother-dough-core'
import { getApi } from '@/lib/api/client'
import { mockStorage } from '@/lib/platform/mock-storage'
import { createLiveFamily } from './family.live'
import { createMockFamily } from './family.mock'

export interface TakingHome { /** From the `Piece`: which one it is. */ ref: string, name: string, day: string }
/** Where the other half goes. */
export type SplitTo = 'friend' | 'shelf'

/**
 * Everything the app asks the server. `key` is what makes it safe to send the same thing twice.
 */
export interface FamilyApi {
  /** What is behind a link. Asked by somebody who may not be anybody yet. */
  look: (code: string) => Promise<Piece>
  /** Somebody on the shelf who needs a home. */
  orphan: () => Promise<Piece>
  /** This player's own starter, as the server has it, or null. */
  mine: () => Promise<KeptStarter | null>
  takeHome: (taking: TakingHome, key: string) => Promise<KeptStarter>
  keepJar: (record: JarRecord, key: string) => Promise<void>
  split: (to: SplitTo, key: string) => Promise<SplitResponse>
  family: () => Promise<FamilyResponse>
  rename: (name: string, key: string) => Promise<void>
  report: (starter: string, key: string) => Promise<void>
}

/** Decided the same way as the sign-in, or one would be real and the other made up. A compile-time constant, so a build only carries one. */
export const familyApi: FamilyApi = import.meta.env.VITE_DATA_MODE === 'live' ? createLiveFamily(getApi) : createMockFamily(mockStorage)
