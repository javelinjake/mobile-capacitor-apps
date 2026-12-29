/** A small white room, and her behind the counter. It loses its ceiling on a short phone or behind the keyboard. */
export function Clerk() {
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
      <svg viewBox="0 0 390 470" className="absolute inset-x-0 bottom-0 block w-full overflow-visible" role="img" aria-label="A small white room. A clerk with glasses and a bun sits behind a counter with a cup of tea and a red stamp.">
        <path d="M195 -400V74" className="stroke-ink" strokeWidth="5" />
        <path d="M150 104Q154 74 195 74Q236 74 240 104Z" className="fill-ink" />
        <path d="M158 108L60 400H330L232 108Z" className="fill-queue opacity-50" />
        <path d="M20 150H104V194H20Z" className="fill-ink" />
        <text x="62" y="181" textAnchor="middle" className="fill-queue text-[1.5625rem] font-black">NEXT</text>
        <g transform="translate(195 366) scale(1.1)">
          <path d="M-70 0V-54Q-70 -92 -34 -96H34Q70 -92 70 -54V0Z" className="fill-ink" />
          <circle cy="-138" r="38" className="fill-ink" />
          <circle cy="-184" r="17" className="fill-ink" />
          <path d="M-26 -138a12 12 0 0024 0M2 -138a12 12 0 0024 0M-2 -138H2" className="fill-none stroke-white" strokeWidth="4" strokeLinecap="round" />
          <path d="M-12 -96L0 -78L12 -96Z" className="fill-white" />
          <path d="M26 -66H52V-54H26Z" className="fill-queue" />
        </g>
        <path d="M-400 364H790V384H-400Z" className="fill-ink" />
        <path d="M16 384H374V870H16Z" className="fill-newsprint" />
        <rect x="284" y="336" width="54" height="28" rx="4" className="fill-door" />
        <rect x="300" y="322" width="22" height="16" rx="4" className="fill-door" />
        <path d="M56 364v-34h34v34M90 338q14 4 0 18" className="fill-white stroke-ink" strokeWidth="5" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-7.5 bg-queue" />
    </div>
  )
}
