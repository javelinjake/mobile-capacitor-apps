/** The hill, 28 by 28 tiles, with eight more at each side for a wide screen, the sky above it and the village below. */
export const HILL_PICTURE = { x: -128, y: -32, width: 704, height: 528 }

/** Where the dome stands. Its door is in the middle, two tiles wide. */
export const DOME = { x: 166, feet: 146, wide: 116, middle: 224 }

/** Where the ground stops and the sky starts, along the top of the hill. It is highest behind the dome, and low enough that you see the sky from the door. */
export const browAt = (x: number) => Math.round(106 - 20 * Math.exp(-(((x - DOME.middle) / 200) ** 2)))

/** The two steep banks the path goes up, by steps that are two tiles wide. */
export const BANKS = [{ y: 212, steps: 144 }, { y: 308, steps: 272 }] as const

/** The banks wander up and down a little, except by the steps, where somebody has levelled them. */
export const wanderAt = (x: number, steps: number) => Math.round(4 * Math.sin(x / 47 + steps) * Math.min(1, Math.abs(x - steps - 16) / 60))

/** Below this the hill drops away, and all there is to see is a long way down. */
export const LIP = 402

/** The pines against the sky, and down the edges of the hill where nobody walks. */
export const PINES = [
  { x: -122, feet: 124, leaves: 'blue' },
  { x: -92, feet: 138, leaves: 'green' },
  { x: -54, feet: 120, leaves: 'blue' },
  { x: -30, feet: 134, leaves: 'blue' },
  { x: 0, feet: 116, leaves: 'green' },
  { x: 412, feet: 112, leaves: 'blue' },
  { x: 442, feet: 128, leaves: 'green' },
  { x: 474, feet: 118, leaves: 'blue' },
  { x: 508, feet: 136, leaves: 'blue' },
  { x: 540, feet: 122, leaves: 'green' },
] as const

/** One round tree each side of the dome. */
export const TREES = { left: 122, right: 290, feet: 95 }

/** How far down the picture the pines and the trees come. */
export const SKYLINE = { tall: 176 }
