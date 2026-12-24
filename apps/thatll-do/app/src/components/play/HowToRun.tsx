/** The first thing anybody sees in their first field. It goes once they have run for a couple of seconds. */
export function HowToRun({ steering }: { steering: 'drag' | 'finger' }) {
  return (
    <div className="ld-fade-in pointer-events-none">
      <p className="absolute inset-x-0 top-[31.5%] mx-auto w-[calc(100%-2.25rem)] max-w-sm rounded-[1.625rem] bg-base-100 px-5 py-4 text-[1.1875rem] font-semibold leading-snug">
        {steering === 'drag' ? 'Drag anywhere to run.' : 'Hold a finger where you want to run.'}
        {' '}
        Get behind the flock and it’ll move away from you.
      </p>
      {/* To one side of the dog, which starts in the middle at the bottom. */}
      <svg viewBox="0 0 390 250" aria-hidden="true" className="absolute inset-x-0 translate-x-[23%] -bottom-[7.75rem] mx-auto h-[15.6rem] w-[24.375rem] max-w-full short:-bottom-[6rem] short:h-[12rem]">
        <circle cx="195" cy="128" r="62" className="fill-base-100/35 stroke-base-100" strokeWidth="5" />
        <path d="M195 128V52M172 74L195 48L218 74" fill="none" className="stroke-base-100" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <g className="showing-drag">
          <path transform="translate(190 146) scale(.95)" d="M0 0C-14 -4 -18 12 -8 20L6 40C-6 30 -24 34 -20 46L16 84C30 96 60 92 66 72L70 40C70 28 60 24 56 32C56 20 44 16 40 26C38 14 26 14 24 24Z" className="fill-base-100 stroke-ink" strokeWidth="4" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  )
}
