import { shareImage } from '@ld/native'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { gameApi } from '../lib/game/game-api'
import { inviteUrl } from '../lib/game/invite'
import { drawWhoPlayedCard, whoPlayedCard, whoPlayedText } from '../lib/share/who-played-card'
import { formatError } from '../utils/format-error'
import { gameKeys } from './use-game'

/**
 * Shares who in a league has played today and who has not, as a card with the invite link: a chase-up for the group
 * chat that works before you have played, since it shows no spends or answers. Reads the league's table fresh.
 */
export function useShareWhoPlayed(leagueId: string) {
  const client = useQueryClient()
  const toast = useToast()
  const [sharing, setSharing] = useState(false)

  const share = useCallback(async () => {
    if (sharing)
      return
    setSharing(true)
    try {
      const table = await client.fetchQuery({ queryKey: gameKeys.table(leagueId, 'today'), queryFn: () => gameApi.table(leagueId, 'today'), staleTime: 10_000 })
      const card = whoPlayedCard(table, inviteUrl(table.league.inviteCode))
      const blob = await drawWhoPlayedCard(card)
      const outcome = await shareImage({ blob, filename: 'undisclosed-fee.png', title: card.leagueName, text: whoPlayedText(card) })
      if (outcome === 'unavailable')
        toast.push('Sharing is not available here', 'info')
    }
    catch (reason) {
      toast.push(formatError(reason), 'error')
    }
    finally {
      setSharing(false)
    }
  }, [client, leagueId, sharing, toast])

  return { share, sharing }
}
