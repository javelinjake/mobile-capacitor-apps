import type { PadShown } from './shown'

/** One of the two big pads. Pressing it is dealt with by the screen, which follows every finger itself. */
function BigPad({ pad, name, shown: { isHeld, word }, isBig }: { pad: 'jack' | 'gun', name: string, shown: PadShown, isBig: boolean }) {
  return (
    <button
      type="button"
      data-pad={pad}
      data-haptics="none"
      aria-pressed={isHeld}
      className={`flex min-w-0 flex-1 touch-none flex-col items-center justify-center gap-1 rounded-[0.875rem] border-[5px] text-tar ${isBig ? 'h-[17.5rem] short:h-[14rem]' : 'h-[12.25rem] short:h-[10.25rem]'} ${isHeld ? 'border-tar bg-pink' : 'border-line bg-white'}`}
    >
      <span className="font-big text-[2rem] font-bold leading-tight">{name}</span>
      <span className="text-[1.0625rem] font-semibold leading-tight">{word}</span>
    </button>
  )
}

/** The jack and the gun, side by side, or the other way round for a left hand. */
export function Pads({ jack, gun, isLeftHanded, isBig }: { jack: PadShown, gun: PadShown, isLeftHanded: boolean, isBig: boolean }) {
  return (
    <div
      className={`relative flex shrink-0 bg-pit pt-1.5 ${isLeftHanded ? 'flex-row-reverse' : ''} ${isBig ? 'gap-2 px-2.5' : 'gap-3.5 px-5'}`}
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}
    >
      <BigPad pad="jack" name="Jack" shown={jack} isBig={isBig} />
      <BigPad pad="gun" name="Gun" shown={gun} isBig={isBig} />
    </div>
  )
}
