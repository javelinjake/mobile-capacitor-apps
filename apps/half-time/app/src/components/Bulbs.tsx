type On = 'white' | 'night'

const LIT: Record<On, string> = { white: 'fill-filament stroke-night', night: 'fill-filament stroke-filament-edge' }
const UNLIT: Record<On, string> = { white: 'fill-none stroke-unlit', night: 'fill-none stroke-unlit-night' }

export const LIGHTS = 3
export const BULB_OUTLINE = 'M12 2a9 9 0 00-5 16.5V21H17V18.5A9 9 0 0012 2Z'
export const BULB_CAP = 'M8 25H16'

/** One light, won or not. `on` is the colour behind it. Decorative: say what it means in words beside it. */
export function Bulb({ isLit, width, on = 'white' }: { isLit: boolean, width: number, on?: On }) {
  return (
    <svg viewBox="0 0 24 28" width={width} height={width * 28 / 24} aria-hidden="true" className={`shrink-0 ${isLit ? LIT[on] : UNLIT[on]}`}>
      <path d={BULB_OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
      <path d={BULB_CAP} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** Three lights in a row: "2 of 3 lights". */
export function Bulbs({ won, width, on }: { won: number, width: number, on?: On }) {
  return (
    <span role="img" aria-label={`${won} of ${LIGHTS} lights`} className="flex gap-[3px]">
      {Array.from({ length: LIGHTS }, (_, index) => <Bulb key={index} isLit={index < won} width={width} on={on} />)}
    </span>
  )
}
