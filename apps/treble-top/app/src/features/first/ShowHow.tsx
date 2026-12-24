const HAND = 'M0 0C-14 -4 -18 12 -8 20L6 40C-6 30 -24 34 -20 46L16 84C30 96 60 92 66 72L70 40C70 28 60 24 56 32C56 20 44 16 40 26C38 14 26 14 24 24Z'

/** The two moves, shown by a hand and said in words. */
export function ShowHow({ isTapping }: { isTapping: boolean }) {
  return (
    <div className="relative shrink-0">
      <svg viewBox="96 0 210 184" className="mx-auto h-[10.5rem] short:h-24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M150 118C168 96 184 92 206 92" className="stroke-gold" strokeWidth="5" strokeDasharray="2 11" />
        <path d="M210 84V16M188 40L210 14L232 40" className="stroke-gold" strokeWidth="8" />
        <g className="showing-throw"><path transform="translate(212 86)" d={HAND} className="fill-cream stroke-ink" strokeWidth="4" /></g>
      </svg>
      <ol className="flex flex-col gap-2.5 px-5 pt-2 text-lg short:gap-1 short:text-base">
        <li>
          <b>Slide slowly</b>
          {' to move the sight.'}
        </li>
        <li>
          <b>{isTapping ? 'Tap Throw' : 'Flick up'}</b>
          {isTapping ? ' as the bar goes through the green.' : ' to throw. Too soft drops low, too hard flies high.'}
        </li>
      </ol>
    </div>
  )
}
