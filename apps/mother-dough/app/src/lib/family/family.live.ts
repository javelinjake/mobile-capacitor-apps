import type { ApiClient } from '@ld/api-client'
import type { FamilyResponse, MineResponse, Piece, SplitResponse } from '@ld/mother-dough-core'
import type { FamilyApi } from './family-api'

/** The api app. Its answers are checked where they are made: both sides use the same types from the core. */
export function createLiveFamily(getApi: () => ApiClient): FamilyApi {
  return {
    look: code => getApi().request<Piece>(`/api/game/piece/${encodeURIComponent(code)}`),
    orphan: () => getApi().request<Piece>('/api/game/orphan'),
    mine: async () => (await getApi().action<MineResponse>('/game/mine')).mine,
    // The server has just made him, so he is there.
    takeHome: async (taking, key) => (await getApi().action<MineResponse>('/game/take-home', { ...taking }, key)).mine!,
    keepJar: async (record, key) => {
      await getApi().action('/game/jar', { record }, key)
    },
    split: (to, key) => getApi().action<SplitResponse>('/game/split', { to }, key),
    family: () => getApi().action<FamilyResponse>('/game/family'),
    rename: async (name, key) => {
      await getApi().action('/game/rename', { name }, key)
    },
    report: async (starter, key) => {
      await getApi().action('/game/report', { starter }, key)
    },
  }
}
