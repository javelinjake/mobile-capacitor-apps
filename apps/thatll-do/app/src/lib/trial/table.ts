import type { TrialTable } from '@ld/thatll-do-core'
import type { TrialApi } from './trial-api'
import { isApiError } from '@ld/api-client'
import { outboxMutationDefaults } from '@ld/react-utils/query'
import { trialsWon } from '@ld/thatll-do-core'
import { QueryClient, useMutation, useQuery } from '@tanstack/react-query'
import { learnServerTime, trialWeekNow } from '@/lib/clock'
import { game, useSave } from '@/lib/save/game'
import { dropGoes, sendGoes, whenGoLands } from './goes'
import { deletePlayer, ensurePlayer, knownPlayer } from './player'
import { trialApi } from './trial-api'

/** The table as the server last gave it, and everything that changes it. */

const TABLE = ['trial-table']

/** Only the trial talks to a server, so its cache is its own, and loads with it. */
export const trialQueries = new QueryClient({
  defaultOptions: { queries: { staleTime: 20_000, gcTime: 1000 * 60 * 60 * 24, networkMode: 'offlineFirst', retry: 1 } },
})

/** Takes in whatever the server said, wherever it was said. */
function learn(answer: TrialTable): TrialTable {
  learnServerTime(answer.now)
  game.change((save) => {
    const won = trialsWon(save, answer.won)
    const code = answer.table?.code
    const you = answer.table?.rows.find(row => row.isYou)
    if (code && you && (won.entry?.code !== code || won.entry.name !== you.name))
      return { ...won, entry: { name: you.name, code } }
    return won
  })
  return answer
}

function show(answer: TrialTable) {
  trialQueries.setQueryData(TABLE, learn(answer))
}

whenGoLands(show)

const isNoTable = (error: unknown) => isApiError(error) && error.status === 404

/** Whoever they were is gone from the server, but not from this phone: they go back on the same table by themselves. */
async function goBackOn(): Promise<TrialTable> {
  const { entry } = game.getView().save
  await ensurePlayer()
  if (!entry)
    return trialApi.read()
  try {
    const answer = await trialApi.join(entry.name, entry.code)
    void sendGoes()
    return answer
  }
  catch (error) {
    if (!isNoTable(error))
      throw error
    // Everybody has left it since.
    forgetEntry()
    return trialApi.read()
  }
}

export async function readTable(): Promise<TrialTable> {
  if (!await knownPlayer())
    return learn(await goBackOn())
  try {
    const answer = await trialApi.read()
    if (!answer.table)
      forgetEntry()
    return learn(answer)
  }
  catch (error) {
    if (isApiError(error) && error.isUnauthorized)
      return learn(await goBackOn())
    throw error
  }
}

function forgetEntry() {
  game.change(({ entry: _, ...save }) => save)
}

/** Nothing is asked of the server until somebody has put their name down. */
export function useTrialTable() {
  const { entry } = useSave()
  const { data, isError, isFetching, refetch } = useQuery({ queryKey: TABLE, queryFn: readTable, enabled: entry !== undefined })
  // A copy from a week that has gone is not this week's table.
  const table = entry && data?.week === trialWeekNow() ? data.table : null
  return { entry, table, isWaiting: entry !== undefined && !table && (isFetching || !isError), isStuck: isError && !isFetching, isOld: isError && table !== null, refetch: () => void refetch() }
}

function useMove<Input>(move: (api: TrialApi, input: Input) => Promise<TrialTable>) {
  return useMutation({
    ...outboxMutationDefaults,
    mutationFn: async (input: Input) => {
      await ensurePlayer()
      return move(trialApi, input)
    },
    onSuccess(answer) {
      show(answer)
      void sendGoes()
    },
  })
}

export const useStartTable = () => useMove<{ name: string }>((api, { name }) => api.start(name))
export const useJoinTable = () => useMove<{ name: string, code: string }>((api, { name, code }) => api.join(name, code))

/** Off the table, with their name and times deleted from the server. What they won, and this week's goes, stay on the phone. */
export async function leaveTable() {
  if (await knownPlayer()) {
    // Asked first, so a trial won last week is not lost with the rest.
    learn(await trialApi.leave())
    await deletePlayer()
  }
  await dropGoes()
  forgetEntry()
  trialQueries.removeQueries({ queryKey: TABLE })
}

/** What went wrong, for whoever is looking at it. The server's own words, if it had any for them. */
export function problemWords(error: unknown): string {
  if (isApiError(error) && error.status < 500 && !error.isUnauthorized)
    return error.message
  return 'Couldn’t reach the table. Try again when you’ve got signal.'
}
