/** `people`: they arrive faster. `money`: everyone spends more. */
export type UpgradeKind = 'people' | 'money'

export interface Upgrade {
  id: string
  name: string
  line: string
  price: number
  kind: UpgradeKind
}

/** All 30, cheapest first. */
export const UPGRADES = [
  { id: 'urn', name: 'Urn', line: 'Tea, for people standing still', price: 4, kind: 'money' },
  { id: 'rope', name: 'Rope and two posts', line: 'Now it looks official', price: 9, kind: 'people' },
  { id: 'hi-vis', name: 'A man in hi-vis', line: 'He doesn’t know either', price: 18, kind: 'people' },
  { id: 'biscuits', name: 'Biscuits', line: 'One each. He’s watching.', price: 40, kind: 'money' },
  { id: 'sign', name: 'A sign saying Queue', line: 'It has an arrow on it', price: 85, kind: 'people' },
  { id: 'kettle', name: 'Second kettle', line: 'The first one’s only small', price: 180, kind: 'money' },
  { id: 'uncle', name: 'Somebody’s uncle', line: 'He’s told everyone', price: 400, kind: 'people' },
  { id: 'bacon-rolls', name: 'Bacon rolls', line: 'You can smell them from two streets away', price: 850, kind: 'money' },
  { id: 'tickets', name: 'Numbered tickets', line: 'They don’t mean anything', price: 1_800, kind: 'people' },
  { id: 'chairs', name: 'Folding chairs', line: 'For hire. Standing’s still free.', price: 3_900, kind: 'money' },
  { id: 'loo', name: 'A portable loo', line: 'People can stay now', price: 8_400, kind: 'people' },
  { id: 'loyalty-card', name: 'Loyalty card', line: 'Tenth cup free. Nobody’s reached ten.', price: 18_000, kind: 'money' },
  { id: 'radio', name: 'Local radio', line: 'Traffic, weather, the queue', price: 39_000, kind: 'people' },
  { id: 'tea-towel', name: 'Souvenir tea towel', line: '“I queued.”', price: 84_000, kind: 'money' },
  { id: 'second-hi-vis', name: 'Second man in hi-vis', line: 'He reports to the first one', price: 180_000, kind: 'people' },
  { id: 'cake-rumour', name: 'Rumour of cake', line: 'Nobody’s seen it', price: 390_000, kind: 'people' },
  { id: 'cake', name: 'Actual cake', line: 'Gone by the time you hear about it', price: 830_000, kind: 'money' },
  { id: 'fast-lane', name: 'A fast lane', line: 'It’s the same speed. It costs more.', price: 1_800_000, kind: 'money' },
  { id: 'park-and-ride', name: 'Park and ride', line: 'Park here, ride to the back', price: 3_900_000, kind: 'people' },
  { id: 'deckchairs', name: 'Deckchairs', line: 'Facing the queue, not the sea', price: 8_300_000, kind: 'money' },
  { id: 'queue-for-the-queue', name: 'A queue for the queue', line: 'You can join it here', price: 18_000_000, kind: 'people' },
  { id: 'fish-and-chips', name: 'Fish and chips', line: 'Eaten standing up, as intended', price: 38_000_000, kind: 'money' },
  { id: 'helicopter', name: 'A helicopter for the marshal', line: 'He waves from it', price: 82_000_000, kind: 'people' },
  { id: 'duty-free-tea', name: 'Duty-free tea', line: 'The same tea. It’s been on a boat.', price: 180_000_000, kind: 'money' },
  { id: 'ferry-lane', name: 'A ferry lane', line: 'Foot passengers at the back', price: 380_000_000, kind: 'people' },
  { id: 'passport-stamp', name: 'Passport stamp', line: 'It says WAITED, and the date', price: 820_000_000, kind: 'money' },
  { id: 'tutting', name: 'Bilingual tutting', line: 'Now everyone can join in', price: 1_800_000_000, kind: 'people' },
  { id: 'travel-pillow', name: 'Travel pillow', line: 'Shaped like somebody’s shoulder', price: 3_800_000_000, kind: 'money' },
  { id: 'satellite', name: 'A satellite', line: 'You can see it from space. Space is queueing.', price: 8_100_000_000, kind: 'people' },
  { id: 'last-tea', name: 'One last cup of tea', line: 'On the house. It isn’t.', price: 17_000_000_000, kind: 'money' },
] as const satisfies readonly Upgrade[]

export type UpgradeId = typeof UPGRADES[number]['id']
