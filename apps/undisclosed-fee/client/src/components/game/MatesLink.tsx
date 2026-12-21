import type { LeagueToday } from '@ld/undisclosed-fee-core'
import { ActionSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

/**
 * "See what your mates signed". With one league it goes straight to that league's reveal; with more it asks which
 * league first. Renders nothing with no league. With a `day` it opens that closed day's answers, not today's.
 */
export function MatesLink({ leagues, className, day, children = 'See what your mates signed' }: { leagues: LeagueToday[], className: string, day?: string, children?: string }) {
  const navigate = useNavigate()
  const [choosing, setChoosing] = useState(false)
  const [first] = leagues
  if (!first)
    return null
  const reveal = (id: string) => `/leagues/${id}/reveal${day ? `?day=${day}` : ''}`
  if (leagues.length === 1)
    return <Link to={reveal(first.id)} className={className}>{children}</Link>
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setChoosing(true)}>{children}</button>
      <ActionSheet
        open={choosing}
        title="Which league?"
        onClose={() => setChoosing(false)}
        // "2 of 4 played" is today's count, so a past day's choice is the name alone.
        actions={leagues.map(league => ({ label: league.name, description: day ? undefined : `${league.played} of ${league.members} played`, onSelect: () => navigate(reveal(league.id)) }))}
      />
    </>
  )
}
