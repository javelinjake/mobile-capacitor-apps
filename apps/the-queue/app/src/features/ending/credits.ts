import type { UpgradeId } from '@ld/the-queue-core'
import { UPGRADES } from '@ld/the-queue-core'

/** Somebody to pass on the walk, in the order they're passed. */
export interface Credit {
  id: 'uncle' | 'hi-vis' | 'second-hi-vis' | 'gull' | 'tall-man' | 'maker' | 'you'
  name: string
  line?: string
  /** How far along they stand, from the door. */
  x: number
}

function fromUpgrade(id: UpgradeId & Credit['id'], x: number): Credit {
  const { name, line } = UPGRADES.find(upgrade => upgrade.id === id)!
  return { id, name, line, x }
}

/** What was said about the gull and the tall man on the way. */
export const CREDITS: Credit[] = [
  fromUpgrade('uncle', 640),
  fromUpgrade('hi-vis', 1080),
  fromUpgrade('second-hi-vis', 1420),
  { id: 'gull', name: 'A gull’s pushed in.', x: 1860 },
  { id: 'tall-man', name: 'I was behind a tall man. I miss him.', x: 2330 },
  { id: 'maker', name: 'Lewis Digital', line: 'Made the game', x: 2810 },
  { id: 'you', name: 'You', x: 3250 },
]
