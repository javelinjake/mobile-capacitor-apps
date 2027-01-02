import type { SiteId } from '@ld/down-tools-core'

/** One kind of ground, from a course down. */
export interface Stratum {
  from: number
  name: string
  /** What a player reads when they first break into it. */
  note: string
  /** Its two main colours, and the colour of the bits in it. */
  main: string
  other: string
  bits: string
  /** How hot it is, from 0 to 1: the cracks glow. */
  glow: number
  /** How many stones stick out of a course of it, and whether they are crystals. */
  stones: number
  crystals?: boolean
}

/**
 * What the hole goes through. Down to the crust's bottom the order is roughly England's; below that it is what is
 * thought to be there (mantle to 2,890 km, liquid iron to 5,150 km, solid iron in the middle), and then the same again
 * on the way up. The course each starts at is where that depth falls: see `depthAt`.
 */
const EARTH: readonly Stratum[] = [
  { from: 0, name: 'Topsoil', note: 'Worms, mostly.', main: '#7a4a2b', other: '#8e5a35', bits: '#c9a27a', glow: 0, stones: 2 },
  { from: 5, name: 'Subsoil', note: 'Like topsoil, but worse.', main: '#a8683a', other: '#bd7c48', bits: '#e0b98a', glow: 0, stones: 3 },
  { from: 13, name: 'Sand', note: 'You could build a lovely castle.', main: '#e6b455', other: '#f0c773', bits: '#fff0c4', glow: 0, stones: 2 },
  { from: 25, name: 'London clay', note: 'It sticks to everything. It is stuck to you now.', main: '#6f8596', other: '#5d7385', bits: '#a9bcc7', glow: 0, stones: 2 },
  { from: 42, name: 'Gravel', note: 'Somebody would pay good money for a drive like that.', main: '#c98a4e', other: '#b67640', bits: '#f4dcb4', glow: 0, stones: 7 },
  { from: 56, name: 'Chalk', note: 'Ninety million years of dead sea creatures. Good for blackboards.', main: '#efeadb', other: '#ddd8c9', bits: '#4f555f', glow: 0, stones: 4 },
  { from: 76, name: 'Greensand', note: 'It does what it says.', main: '#7ba05a', other: '#92b46c', bits: '#d8e2a4', glow: 0, stones: 3 },
  { from: 94, name: 'Red sandstone', note: 'It was a desert. Now it is under a garden.', main: '#c4553a', other: '#d86f4d', bits: '#f5b08c', glow: 0, stones: 4 },
  { from: 118, name: 'Coal', note: 'It used to be a forest. Mind your whites.', main: '#34333f', other: '#454454', bits: '#8d8ba3', glow: 0, stones: 5 },
  { from: 138, name: 'Limestone', note: 'Full of holes already. Somebody has been slacking.', main: '#b9c6c9', other: '#a2b2b8', bits: '#eef4f4', glow: 0, stones: 5 },
  { from: 162, name: 'Purple shale', note: 'It comes off in sheets.', main: '#7b5a8f', other: '#8f6ca5', bits: '#cdb3dc', glow: 0, stones: 4 },
  { from: 186, name: 'Slate', note: 'You will never want for roof tiles.', main: '#4f6f8f', other: '#41607f', bits: '#9fc0da', glow: 0, stones: 4 },
  { from: 214, name: 'Marble', note: 'Very posh. Wipe your feet.', main: '#f0d3d3', other: '#e2b9bd', bits: '#ffffff', glow: 0, stones: 4 },
  { from: 246, name: 'Granite', note: 'Three billion kitchen worktops.', main: '#b8736c', other: '#9a5f60', bits: '#f2d8cf', glow: 0, stones: 7 },
  { from: 282, name: 'Green schist', note: 'Careful how you say it.', main: '#4d8f7f', other: '#3e7a6e', bits: '#a9e0cf', glow: 0.04, stones: 5 },
  { from: 316, name: 'Basalt', note: 'It used to be a volcano. It has calmed down.', main: '#3d4358', other: '#4c536b', bits: '#8b94b5', glow: 0.1, stones: 7 },
  { from: 352, name: 'Gabbro', note: 'Nobody has been this far down. Apart from Dave.', main: '#5b4a73', other: '#6b5785', bits: '#b9a3db', glow: 0.14, stones: 6 },
  // The crust ends 35 km down.
  { from: 401, name: 'The mantle', note: 'Green, as it turns out. Most of it is a gemstone.', main: '#6fa82f', other: '#84bf3b', bits: '#e2ff9e', glow: 0.12, stones: 6, crystals: true },
  { from: 452, name: 'Garnets', note: 'Like jam with the bits left in.', main: '#8f2f52', other: '#a53d63', bits: '#ff8fb0', glow: 0.25, stones: 7, crystals: true },
  { from: 504, name: 'Blue ringwoodite', note: 'There is more water in this than in the sea.', main: '#2b5fb0', other: '#3a75cb', bits: '#a5d5ff', glow: 0.3, stones: 7, crystals: true },
  { from: 548, name: 'The hot bit', note: 'You have had warmer baths. Not many.', main: '#a03a1f', other: '#bd4c24', bits: '#ffb45a', glow: 0.7, stones: 6 },
  { from: 588, name: 'The really hot bit', note: 'The sandwiches have gone.', main: '#7d1f2b', other: '#9a2a30', bits: '#ff8a4a', glow: 0.9, stones: 6 },
  // The mantle ends 2,890 km down.
  { from: 624, name: 'Liquid iron', note: 'You are digging soup.', main: '#e8891c', other: '#f5a52b', bits: '#fff3b0', glow: 1, stones: 3 },
  { from: 653, name: 'The core', note: 'Solid iron, as hot as the sun. The drill is fine.', main: '#d9cfc2', other: '#f2e6cf', bits: '#ffffff', glow: 0.85, stones: 6, crystals: true },
  { from: 673, name: 'Liquid iron again', note: 'It is uphill from here.', main: '#e8891c', other: '#f5a52b', bits: '#fff3b0', glow: 1, stones: 3 },
  { from: 686, name: 'The mantle again', note: 'You can nearly smell the sea.', main: '#a8323a', other: '#c24a3a', bits: '#ffb45a', glow: 0.6, stones: 6 },
  { from: 697, name: 'Sea bed', note: 'It is mostly sea, the other side.', main: '#e9cf8f', other: '#d8b978', bits: '#fff6dc', glow: 0, stones: 4 },
]

const MOON: readonly Stratum[] = [
  { from: 0, name: 'Moon dust', note: 'It smells of fireworks. Honestly.', main: '#a9a8b4', other: '#bcbbc6', bits: '#e6e5ee', glow: 0, stones: 4 },
  { from: 30, name: 'Moon rock', note: 'Worth a fortune, if you can get it home.', main: '#7f86a3', other: '#6e7592', bits: '#c9d0ec', glow: 0, stones: 7 },
  { from: 80, name: 'Old lava', note: 'The Moon used to be a lot more exciting.', main: '#454a66', other: '#555b7b', bits: '#9aa3cf', glow: 0, stones: 6 },
  { from: 130, name: 'Rind', note: 'Hang on.', main: '#f4e6b8', other: '#e9d79a', bits: '#fffbe8', glow: 0, stones: 1 },
  { from: 142, name: 'Cheese', note: 'They were right.', main: '#ffc93a', other: '#f5b92a', bits: '#fff0a8', glow: 0, stones: 1 },
  { from: 196, name: 'Blue cheese', note: 'They were very right.', main: '#dfe6dc', other: '#c3d2cc', bits: '#4f78b8', glow: 0, stones: 3 },
  { from: 236, name: 'White stone', note: 'The pale bits you can see from the garden.', main: '#dcdbe6', other: '#c6c5d4', bits: '#ffffff', glow: 0, stones: 6 },
  { from: 300, name: 'Violet glass', note: 'Mind your hands.', main: '#6a4bb0', other: '#7d5cc9', bits: '#d3c0ff', glow: 0.3, stones: 7, crystals: true },
  { from: 370, name: 'Green glass', note: 'Apollo brought some back. They left plenty.', main: '#2f9a7a', other: '#3fb592', bits: '#b9ffe2', glow: 0.3, stones: 7, crystals: true },
  { from: 440, name: 'Moon mantle', note: 'It wobbles when you hit it.', main: '#8f3f78', other: '#a8508f', bits: '#ffb0e6', glow: 0.35, stones: 5 },
  { from: 520, name: 'Warm bit', note: 'There is a little bit of fire left in it.', main: '#a8452b', other: '#c25a33', bits: '#ffc46a', glow: 0.75, stones: 5 },
  { from: 588, name: 'Moon core', note: 'About the size of Wales. They measured.', main: '#cfd3dc', other: '#e4e6ee', bits: '#ffffff', glow: 0.6, stones: 5, crystals: true },
  { from: 612, name: 'Cheese, the other side', note: 'It is a bit past its best.', main: '#ffc93a', other: '#9fbf5a', bits: '#fff0a8', glow: 0, stones: 1 },
]

export const STRATA: Record<SiteId, readonly Stratum[]> = { garden: EARTH, moon: MOON }

export function stratumAt(site: SiteId, course: number): Stratum {
  return STRATA[site].findLast(stratum => course >= stratum.from) ?? STRATA[site][0]!
}
