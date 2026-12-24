import { COUNCIL, PAINT } from '../palette'

/** Olive, a robin, aged nine: a bobble hat and a school tie. */
export function Olive() {
  return (
    <>
      <path d="M96 156C78 194 82 232 92 262H226C246 220 236 176 196 158Z" fill={PAINT.robin} />
      <path d="M104 146Q84 200 104 236Q140 256 172 230Q186 186 172 148Z" fill={PAINT.robinRed} />
      <circle cx="142" cy="120" r="46" fill={PAINT.robin} />
      <path d="M102 104Q100 150 128 164Q160 166 164 140Q140 128 128 104Z" fill={PAINT.robinRed} />
      <path d="M100 116Q88 117 76 125Q88 125 100 128Z" fill={PAINT.robinBeak} />
      <path d="M76 125Q88 124 102 123L100 128Q88 125 76 125Z" fill={PAINT.robinBeakShade} />
      <circle cx="130" cy="112" r="8" fill={COUNCIL.ink} />
      <circle cx="128" cy="110" r="2.6" fill={COUNCIL.white} />
      <path d="M98 96Q100 58 144 58Q188 60 188 104Q144 84 98 96Z" fill={COUNCIL.chamber} />
      <path d="M96 98Q142 82 190 106" fill="none" stroke={COUNCIL.white} strokeWidth="13" strokeLinecap="round" />
      <circle cx="146" cy="50" r="14" fill={COUNCIL.mustard} />
      <path d="M136 168L146 182L156 168L152 224L144 234L136 224Z" fill={COUNCIL.mustard} />
      <path d="M137 190h17M137 204h17" stroke={COUNCIL.chamber} strokeWidth="5" />
    </>
  )
}
