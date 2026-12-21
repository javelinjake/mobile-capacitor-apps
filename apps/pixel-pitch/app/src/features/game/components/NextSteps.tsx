import type { ReadyItem } from '../lib/ready-now'
import { Link } from 'react-router'
import { readyItems } from '../lib/ready-now'
import { useCatalogue, useClub, useGameConfig } from '../queries/use-game'

const NONE: ReadyItem['id'][] = []

/**
 * What to do next, at the end of something: after a match, a play, a pack. A few links to the most useful things to
 * go and do (packs to open, goals and Pass rewards to claim on their screens). No Claim button: what this screen
 * earned is already paid, and what waits elsewhere is collected where it is. `skip` leaves out what the screen
 * already offers (Play again, say).
 */
export function NextSteps({ skip = NONE }: { skip?: ReadyItem['id'][] }) {
  const { data: game } = useClub()
  const config = useGameConfig()
  const { data: catalogue } = useCatalogue()
  if (!game)
    return null

  const next = readyItems(game, config, catalogue ?? []).filter(item => !item.club && !skip.includes(item.id)).slice(0, 3)
  if (next.length === 0)
    return null

  return (
    <section className="flex flex-col gap-2" aria-label="Next steps">
      {next.map(item => <Link key={item.id} to={item.to} className="btn btn-outline min-h-12 w-full">{`${item.label} ›`}</Link>)}
    </section>
  )
}
