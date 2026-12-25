import type { FamilyIndex, FamilyResponse, Relative } from '@ld/mother-dough-core'
import type { SplitTo } from './family-api'
import { createOperations, operationAnswered } from '@ld/api-client'
import { bringHome, giveHalfAway, hideName, indexFamily, nameHim, tidyName } from '@ld/mother-dough-core'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { today } from '@/lib/clock'
import { preferenceStorage } from '@/lib/platform/storage'
import { game, useSave } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'
import { familyApi } from './family-api'
import { findMe, signIn, useMe } from './me'
import { familyKey, queryClient } from './query'
import { refusalOf } from './refusals'

/** What is behind a link, or somebody from the shelf. Never kept: the next look may find him gone. */
const NOT_KEPT = { staleTime: 0, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

export function usePiece(code: string) {
  return useQuery({ queryKey: ['piece', code], queryFn: () => familyApi.look(code), ...NOT_KEPT, retry: (tries, error) => tries < 1 && refusalOf(error) === null })
}

export function useOrphan() {
  return useQuery({ queryKey: ['orphan'], queryFn: () => familyApi.orphan(), ...NOT_KEPT })
}

export interface Family extends FamilyResponse { index: FamilyIndex, /** This player's own jar in it. */ me: Relative | null }

/** The whole family, with the names this player has reported taken off. Nobody without a starter ever asks. */
export function useFamily() {
  const me = useMe()
  const { starter, reported } = useSave()
  const query = useQuery({ queryKey: familyKey(), queryFn: () => familyApi.family(), enabled: me !== null && starter !== null })
  const family = useMemo((): Family | null => {
    if (!query.data)
      return null
    const relatives = query.data.relatives.map(relative => reported.includes(relative.id) ? { ...relative, name: null } : relative)
    const index = indexFamily(relatives)
    return { ...query.data, relatives, index, me: index.byId.get(query.data.mine) ?? null }
  }, [query.data, reported])
  return { family, isLost: starter !== null && (me === null || refusalOf(query.error) === 'nobody-home'), isLoading: query.isPending, isStale: query.isError, retry: () => void query.refetch() }
}

/**
 * So that an answer lost on the way back does not give half of him away twice: the same thing again is sent with the
 * same key, until the server has answered it.
 */
const operations = createOperations({ now: () => Date.now(), storage: preferenceStorage, name: 'family-operations' })

async function once<Answer>(account: string, action: string, body: Record<string, unknown>, send: (key: string) => Promise<Answer>): Promise<Answer> {
  const operation = await operations.begin({ account, action, body })
  try {
    const answer = await send(operation.key)
    await operations.settle(operation)
    return answer
  }
  catch (error) {
    if (operationAnswered(error))
      await operations.settle(operation)
    throw error
  }
}

/** Puts back the starter the server has for this phone, if there is one. For a save that has gone, or an answer that was lost. */
export async function findHim(): Promise<boolean> {
  if (!await findMe())
    return false
  const mine = await familyApi.mine()
  if (mine)
    game.change(save => bringHome(save, mine))
  return mine !== null
}

export interface NamedPiece { ref: string, name: string, from: SplitTo }

/** Takes a piece home and names him. This is the moment a guest is made, and the only one. */
export function useTakeHome() {
  return useMutation({
    mutationFn: async ({ ref, name, from }: NamedPiece) => {
      const { id } = await signIn()
      const body = { ref, name: tidyName(name), day: today() }
      try {
        const mine = await once(id, 'take-home', body, key => familyApi.takeHome(body, key))
        game.change(save => bringHome(save, mine))
        telemetry.track('split_opened', { from: from === 'friend' ? 'friend' : 'orphan' })
      }
      catch (error) {
        // He's already here: the answer to an earlier try never arrived.
        if (refusalOf(error) !== 'one-each' || !await findHim())
          throw error
      }
      void queryClient.invalidateQueries({ queryKey: familyKey() })
    },
  })
}

/** Gives half of him away. The server goes by its own clock, so putting a phone's on makes no extra pieces. */
export function useSplit() {
  return useMutation({
    mutationFn: async (to: SplitTo) => {
      const { id } = await signIn()
      // Which feed he doubled from, so that the next split is a new one.
      const { gift } = await once(id, 'split', { to, feed: game.getView().save.feeds }, key => familyApi.split(to, key))
      game.change(giveHalfAway)
      telemetry.track('split_made', { to: to === 'friend' ? 'sent' : 'shelved' })
      void queryClient.invalidateQueries({ queryKey: familyKey() })
      return gift
    },
  })
}

export function useRename() {
  return useMutation({
    mutationFn: async (typed: string) => {
      const name = tidyName(typed)
      const { id } = await signIn()
      await once(id, 'rename', { name }, key => familyApi.rename(name, key))
      game.change(save => nameHim(save, name))
      void queryClient.invalidateQueries({ queryKey: familyKey() })
    },
  })
}

/** The name goes from this phone at once, whatever the server makes of it. */
export function useReport() {
  return useMutation({
    mutationFn: async (starter: string) => {
      game.change(save => hideName(save, starter))
      const { id } = await signIn()
      await once(id, 'report', { starter }, key => familyApi.report(starter, key))
    },
  })
}
