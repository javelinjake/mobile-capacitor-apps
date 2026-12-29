import { WAVE } from '@/components/places/Coast'

const WAVES = [0, 1, 2, 3, 4, 5, 6].map(index => `M${-11 + index * 56} ${index % 2 === 0 ? -126 : -104}${WAVE}`).join('')

/** Where the queue waits when it gets to the coast by itself. Nobody has set foot on the sand. */
export function EdgeOfTheSea() {
  return (
    <>
      <path d="M-400 -144H790V-60H-400Z" className="fill-brolly" />
      <path d={WAVES} className="washes fill-none stroke-white" strokeWidth="4" strokeLinecap="round" />
      <path d="M-400 -74Q195 -88 790 -74V-54H-400Z" className="fill-white" />
    </>
  )
}
