/** The colours of a printer close up, for the pictures on the mat at the bench. Everything drawn there takes them from here. */

/** The bed, cut through and from above. `ghost` is where the part is going to go. */
export const BED = { edge: '#A79FD0', lit: '#6B6399', face: '#4E4678', shade: '#3A3458', rule: '#453D6C', ghost: '#5E558C' } as const

/** The way for the nozzle to go, along the bed. */
export const WAY = { band: 'rgba(255, 224, 138, 0.34)', dots: '#FFE08A' } as const

/** What the nozzle hangs from, and the block that keeps it hot. */
export const RAIL = { lit: '#B9B1DC', face: '#8F86BC', shade: '#6B6399' } as const
export const CARRIAGE = { lit: '#FFFFFF', face: '#F0EAFA', fins: '#D9D4EC' } as const
export const HOT = { lit: '#F78E7C', face: '#E8604E', shade: '#B23F3A' } as const
export const BRASS = { lit: '#FFE09A', face: '#F2B53A', shade: '#C98622' } as const

/** A slip of paper: the lines on it when it drags, and the folds in it when it is stuck. */
export const PAPER_LINES = '#D8C9AC'
export const PAPER_FOLDS = ['#FFFFFF', '#B9A98A'] as const
export const TICK = '#1B7F79'

/** Down the gap round a part. You can see a little way into it. */
export const DARK_GAP = '#1D1530'
export const MAT_SHADOW = 'rgba(32, 18, 58, 0.25)'
