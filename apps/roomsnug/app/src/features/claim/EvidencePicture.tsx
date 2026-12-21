import type { ReactNode } from 'react'

/**
 * The evidence for each claim in The Insurance Claim: the aftermath of something, as a line drawing. Ink outlines
 * filled from the theme's colours, like the dishes. Its title is always written with it, so the picture never has
 * to be understood alone.
 */
const GOLD = 'var(--color-tile-2)'
const HOT = 'var(--color-primary)'
const GREEN = 'var(--color-tile-1)'
const WATER = 'var(--color-info)'
const WHITE = 'var(--color-base-100)'
const GREY = 'var(--color-base-200)'
const INK = 'var(--color-base-content)'

const GROUND = <path d="M6 82h108" />

const SCENES: Record<string, ReactNode> = {
  'smashed-greenhouse': (
    <>
      <path d="M22 82V44l38-20 38 20v38z" fill={WHITE} />
      <path d="M22 44h76M47 31v51M73 31v51M22 63h76" />
      <path d="M53 49l5 5-4 4 6 4M58 54l7-2M82 66l4 6-5 3" />
      <path d="M30 76l6-5 2 7zM86 79l7-6 2 6zM64 80l4-4 3 5z" fill={WHITE} />
      {GROUND}
    </>
  ),
  'cat-on-roof': (
    <>
      <path d="M26 82V50h68v32z" fill={WHITE} />
      <path d="M18 52l42-26 42 26z" fill={HOT} />
      <path d="M53 27c0-5 3-8 7-8s7 3 7 8z" fill={INK} />
      <path d="M55 21l1-5 3 4M62 20l3-4 1 5M67 25c5-1 6-6 3-10" />
      <path d="M54 82V66h12v16" />
      <path d="M70 76h40M70 82h40M76 76v6M84 76v6M92 76v6M100 76v6" />
      {GROUND}
    </>
  ),
  'flooded-kitchen': (
    <>
      <path d="M14 14h92v20H14z" fill={WHITE} />
      <path d="M45 14v20M75 14v20M28 24h4M58 24h4M88 24h4" />
      <path d="M14 46h92v36H14z" fill={WHITE} />
      <path d="M14 62c8-4 12 4 20 0s12 4 20 0 12 4 20 0 12 4 20 0 8 4 12 0v20H14z" fill={WATER} />
      <path d="M56 59c0-4 8-5 9-1h4c0 3-3 5-6 5h-5c-2 0-2-2-2-4z" fill={GOLD} />
      <path d="M38 40v6M38 40h6M41 50v2M41 55v2" />
    </>
  ),
  'car-in-hedge': (
    <>
      <path d="M10 82c0-14 6-24 18-24 4-8 14-10 20-4 8-6 20-4 24 4 12-2 22 6 22 24z" fill={GREEN} />
      <path d="M58 62l26-16 10 4 16-4 4 8-20 14z" fill={HOT} />
      <circle cx="104" cy="64" r="5" fill={INK} />
      <path d="M84 48l4 8M72 56l8-2M100 50l6 4" />
      <path d="M24 66l3 4M40 62l2 5M30 74l4-1" />
      {GROUND}
    </>
  ),
  'scorched-ceiling': (
    <>
      <path d="M8 10h104" />
      <path d="M38 10c2 8 10 10 16 6 4 8 14 8 18 0 6 6 14 2 14-6z" fill={INK} />
      <path d="M50 82V60h28v22z" fill={WHITE} />
      <path d="M56 60v-6h6v6M66 60v-6h6v6" />
      <path d="M57 54c-2-6 2-8 0-14M67 54c-2-6 2-8 0-14M62 44c-2-6 2-8 0-14" />
      {GROUND}
    </>
  ),
  'cracked-telly': (
    <>
      <rect x="20" y="16" width="80" height="50" fill={GREY} />
      <path d="M60 40l-12-14M60 40l16-18M60 40l-20 12M60 40l8 22M60 40l26 6M48 26l-6 4M76 22l4 6" />
      <path d="M52 66l-6 12h28l-6-12" fill={WHITE} />
      <path d="M38 82l4-4h4M88 80c-4 0-6-4-4-6l6 2z" fill={WHITE} />
      {GROUND}
    </>
  ),
  'trampoline-in-tree': (
    <>
      <path d="M54 82V48M54 60l-12-10M54 56l14-12" strokeWidth="4" />
      <circle cx="54" cy="30" r="24" fill={GREEN} />
      <ellipse cx="62" cy="28" rx="26" ry="7" fill={INK} transform="rotate(-12 62 28)" />
      <path d="M40 36l-4 12M86 24l4 12M58 34l-2 12" />
      {GROUND}
    </>
  ),
  'hole-in-wall': (
    <>
      <path d="M10 10h100v72H10z" fill={WHITE} />
      <path d="M48 32l8 4 10-6 6 8 10 2-4 10 6 8-10 4-2 10-10-4-8 6-4-10-10-2 4-10-6-8 10-2z" fill={INK} />
      <path d="M20 70h18M86 24h14" />
      <path d="M30 82l4-4 3 4M88 82l3-3 4 3" fill={GREY} />
    </>
  ),
  'bike-up-lamppost': (
    <>
      <path d="M30 82V14h16" strokeWidth="4" />
      <path d="M44 14v6h6v-6" fill={GOLD} />
      <circle cx="40" cy="42" r="9" />
      <circle cx="40" cy="64" r="9" />
      <path d="M40 42l6 10-6 12M46 52h-8l2-10" />
      <path d="M70 82l6-10h12l6 10" fill={GOLD} />
      {GROUND}
    </>
  ),
  'broken-window': (
    <>
      <path d="M20 10h80v72H20z" fill={WHITE} />
      <path d="M32 20h56v44H32z" fill={WATER} />
      <path d="M60 20v44M32 42h56" />
      <path d="M50 30l-8-6M50 30l8-4M50 30l-2 10M50 30l-10 6" />
      <circle cx="70" cy="74" r="7" fill={WHITE} />
      <path d="M66 70l4 4 5-2M70 74v7" />
    </>
  ),
  'flattened-shed': (
    <>
      <path d="M14 82l10-14h70l12 14z" fill={GOLD} />
      <path d="M30 68l-4 14M46 68l-2 14M62 68v14M78 68l2 14M94 68l4 14" />
      <path d="M58 64l8-22 10 6" fill="none" />
      <path d="M24 58l6-6 4 4M96 56l4-6 4 6" />
      {GROUND}
    </>
  ),
  'cake-on-floor': (
    <>
      <path d="M18 82c4-8 16-12 28-10 6-6 22-6 28 0 14-2 26 2 30 10z" fill={WHITE} />
      <path d="M40 74l6-10 10 2 4 10M66 70l10-6 8 8" fill={WHITE} />
      <path d="M52 64l2-6 4 2-2 6" fill={HOT} />
      <path d="M34 78h.1M58 76h.1M80 78h.1M70 80h.1" strokeWidth="4" />
      <path d="M86 52v12M86 52l-6 6M86 52l6 6" />
      {GROUND}
    </>
  ),
  'sofa-on-stairs': (
    <>
      <path d="M8 82h20V68h18V54h18V40h18V26h30" />
      <path d="M36 64l36-30 10 10-36 30z" fill={HOT} />
      <path d="M40 72l-4-8M78 46l4-10" />
      <path d="M50 52l14-12" />
    </>
  ),
  'paint-on-carpet': (
    <>
      <path d="M10 62h100v20H10z" fill={GREY} />
      <path d="M40 70c-10-2-20 2-18 8 2 4 14 4 20 2 10 4 30 4 34-2 6-6-6-10-14-8-8-4-18-4-22 0z" fill={HOT} />
      <path d="M74 54l12 6-4 8-12-6z" fill={WHITE} />
      <path d="M76 52c4-4 10-2 12 2" />
      <path d="M30 62l2-6M48 62l-2-4" />
      <path d="M92 40l-8 14M90 38l6 4" />
    </>
  ),
  'fence-down': (
    <>
      <path d="M10 82V44h10v38M100 82V44h10v38" fill={GOLD} />
      <path d="M22 82l12-10 64 4 4 6z" fill={GOLD} />
      <path d="M40 74l-1 7M56 74v8M72 75v7M88 76v6" />
      <path d="M60 30c-6-4-14-2-16 4M70 22c4-4 10-4 12 0" />
      {GROUND}
    </>
  ),
  'overflowing-bath': (
    <>
      <path d="M6 12h108" />
      <path d="M36 12c-2 8 6 14 14 12 6 8 20 6 22-2 8 2 14-4 12-10z" fill={WATER} />
      <path d="M50 26c-1 4 1 6 0 8M62 30c-1 5 1 8 0 12M74 24c-1 4 1 6 0 8" />
      <path d="M62 48c-2 3-2 5 0 6 2-1 2-3 0-6z" fill={WATER} />
      <path d="M48 64h28l-3 18H51z" fill={GREY} />
      <path d="M50 70h24" stroke={WATER} strokeWidth="4" />
      <path d="M18 82V60h18v22M90 82V56h18v26" />
      {GROUND}
    </>
  ),
  'phone-in-toilet': (
    <>
      <path d="M30 50h60c0 14-10 22-24 22h-12c-14 0-24-8-24-22z" fill={WHITE} />
      <path d="M44 72l-4 10h40l-4-10" fill={WHITE} />
      <path d="M78 50V16h16v34" fill={WHITE} />
      <ellipse cx="60" cy="50" rx="24" ry="5" fill={WATER} />
      <rect x="54" y="38" width="10" height="16" rx="2" fill={INK} transform="rotate(20 59 46)" />
      <path d="M48 36c2-2 4-2 6 0M66 34c2-2 4-2 6 0" />
    </>
  ),
  'snowman-on-car': (
    <>
      <path d="M14 70l8-12h18l10-10h26l12 10h18v12z" fill={HOT} />
      <circle cx="32" cy="72" r="7" fill={INK} />
      <circle cx="88" cy="72" r="7" fill={INK} />
      <circle cx="62" cy="38" r="10" fill={WHITE} />
      <circle cx="62" cy="22" r="7" fill={WHITE} />
      <path d="M62 23l6 1-6 1z" fill={HOT} />
      <path d="M60 20h.1M64 20h.1" strokeWidth="3" />
      <path d="M50 58l-4-2M74 58l4-2" />
      {GROUND}
    </>
  ),
  'foaming-washer': (
    <>
      <rect x="34" y="40" width="44" height="42" fill={WHITE} />
      <circle cx="56" cy="62" r="12" fill={GREY} />
      <path d="M34 48h44" />
      <path d="M44 52c-10-2-14 6-10 10-10 2-12 14-2 16 0 6 10 8 14 4 6 6 16 4 16-2 10 2 16-8 8-14" fill={WHITE} />
      <path d="M78 58c8-4 18 0 16 8 8 2 8 12 0 14 0 4-6 6-10 4" fill={WHITE} />
      <path d="M40 36c-6-2-6-10 0-12 0-6 10-8 12-2 6-4 14 0 12 6" fill={WHITE} />
      {GROUND}
    </>
  ),
  'missing-chimney': (
    <>
      <path d="M26 82V50h68v32z" fill={WHITE} />
      <path d="M18 52l42-26 42 26z" fill={HOT} />
      <path d="M74 36v-6h8v10" fill={GREY} strokeDasharray="3 3" />
      <path d="M96 80l6-6 6 4-4 6zM84 82l4-6 6 2-2 4z" fill={GREY} />
      <path d="M54 82V66h12v16M34 58h10v8H34zM76 58h10v8H76z" />
      {GROUND}
    </>
  ),
  'headless-gnome': (
    <>
      <path d="M40 82c0-14 4-26 14-28h12c10 2 14 14 14 28z" fill={HOT} />
      <path d="M50 54l10 16 10-16z" fill={WHITE} />
      <path d="M54 50h12v4H54z" fill={GREY} />
      <path d="M46 70h8M66 70h8" />
      <circle cx="92" cy="76" r="6" fill={WHITE} />
      <path d="M86 74l18-14 4 12z" fill={HOT} />
      <path d="M86 80c4 4 10 4 12-2" fill={WHITE} />
      <path d="M90 74h.1M95 75h.1" strokeWidth="3" />
      <path d="M18 82c0-8 4-12 8-12s8 4 8 12" fill={GREEN} />
      {GROUND}
    </>
  ),
  'caravan-on-side': (
    <>
      <path d="M20 82V30c0-6 4-10 10-10h40c6 0 10 4 10 10v52z" fill={WHITE} transform="rotate(-6 50 50)" />
      <path d="M30 30h20v14H30zM56 28h14v14H56z" transform="rotate(-6 50 50)" fill={WATER} />
      <path d="M30 60h44" transform="rotate(-6 50 50)" stroke={HOT} strokeWidth="4" />
      <circle cx="90" cy="52" r="8" fill={INK} />
      <path d="M80 52h4M98 44l8-6" />
      {GROUND}
    </>
  ),
  'fallen-tree': (
    <>
      <path d="M24 72l70-18 4 14-70 18z" fill={GREEN} />
      <path d="M36 70l8-10 6 12M54 66l8-10 6 12M72 60l8-10 6 12" fill={GREEN} />
      <path d="M96 70l12 4v8H94z" fill={HOT} />
      <circle cx="44" cy="74" r="3" fill={GOLD} />
      <circle cx="70" cy="66" r="3" fill={HOT} />
      <circle cx="58" cy="80" r="3" fill={WATER} />
      <path d="M28 22l6 4M24 32h6" />
      {GROUND}
    </>
  ),
  'door-off-hinges': (
    <>
      <path d="M30 82V18h40v64" fill={GREY} />
      <path d="M58 82l6-62 30 4-6 60z" fill={HOT} />
      <circle cx="84" cy="54" r="2" fill={GOLD} />
      <path d="M30 28h-4M30 70h-4M24 26l-4-2M24 72l-4 2" />
      {GROUND}
    </>
  ),
  'dented-car-roof': (
    <>
      <path d="M14 72l8-14h18l10-12 10 6 10-6 14 12h18v14z" fill={HOT} />
      <circle cx="32" cy="74" r="7" fill={INK} />
      <circle cx="88" cy="74" r="7" fill={INK} />
      <path d="M56 40l-6-8h20l-6 8z" fill={GOLD} />
      <path d="M48 30c0-4 4-6 6-2M60 22v6M68 26l4-4" />
      {GROUND}
    </>
  ),
  'empty-fish-pond': (
    <>
      <ellipse cx="60" cy="66" rx="44" ry="14" fill={GREY} />
      <ellipse cx="60" cy="66" rx="34" ry="9" fill={WHITE} />
      <path d="M50 66c4-4 10-4 14 0-4 4-10 4-14 0zM64 66l6-4v8z" fill={GOLD} />
      <path d="M86 40c2-6 10-8 14-2l-6 4c-4-4-8-2-8-2z" fill={INK} />
      <path d="M98 38l6-2" />
      <path d="M96 30l-4-4M100 28v-6" />
    </>
  ),
  'bin-on-roof': (
    <>
      <path d="M26 82V50h68v32z" fill={WHITE} />
      <path d="M18 52l42-26 42 26z" fill={HOT} />
      <path d="M68 28l-2 -16h16l-2 16z" fill={GREEN} transform="rotate(14 74 20)" />
      <path d="M64 10h20" transform="rotate(14 74 20)" />
      <path d="M54 82V66h12v16" />
      <path d="M90 16c4-2 8-2 10 0M94 22c4-2 6-2 8 0" />
      {GROUND}
    </>
  ),
  'dangling-light': (
    <>
      <path d="M8 10h104" />
      <path d="M60 10c-2 10 6 20 0 30s4 14 4 18" />
      <path d="M54 58l-6 14h28l-6-14z" fill={GOLD} transform="rotate(16 62 64)" />
      <path d="M58 10l-4 6 6 2" />
      <path d="M30 82l6-6 4 6M84 82l4-4 4 4" fill={GREY} />
      {GROUND}
    </>
  ),
  'pizza-on-ceiling': (
    <>
      <path d="M8 10h104" />
      <circle cx="60" cy="24" r="14" fill={GOLD} />
      <circle cx="54" cy="20" r="2.5" fill={HOT} />
      <circle cx="64" cy="28" r="2.5" fill={HOT} />
      <circle cx="66" cy="18" r="2.5" fill={HOT} />
      <path d="M56 38c0 6 2 10 0 14M64 38v8" />
      <path d="M40 82V64h40v18" fill={WHITE} />
      <path d="M44 64v-4h32v4" />
    </>
  ),
  'hoof-prints': (
    <>
      <path d="M10 82h100M10 82V20h100v62" fill={GREY} />
      <path d="M22 78c0-4 2-6 4-6s4 2 4 6zM34 72c0-4 2-6 4-6s4 2 4 6zM48 76c0-4 2-6 4-6s4 2 4 6zM60 68c0-4 2-6 4-6s4 2 4 6zM74 72c0-4 2-6 4-6s4 2 4 6zM86 64c0-4 2-6 4-6s4 2 4 6z" fill={INK} />
      <path d="M26 72v6M38 66v6M52 70v6M64 62v6M78 66v6M90 58v6" stroke={GREY} />
      <path d="M86 30h18v16H86z" fill={WHITE} />
      <path d="M90 34l10 8M100 34l-10 8" />
    </>
  ),
  'deflated-bouncy-castle': (
    <>
      <path d="M12 82c4-10 10-6 16-12 4 6 12 2 16-4 6 6 12 4 16-2 4 8 14 8 18 2 6 6 12 6 16 0 4 6 10 10 14 16z" fill={HOT} />
      <path d="M22 76l6-6M46 72l4-6M70 72l4-6M94 74l4-6" />
      <path d="M100 52l6-10 4 2-4 10" fill={GOLD} />
      <path d="M30 40c4-4 10-2 10 2" />
      {GROUND}
    </>
  ),
}

export const DRAWN_EVIDENCE = Object.keys(SCENES)

/** The evidence, drawn. Decorative where its title is written next to it, which is everywhere it is used. */
export function EvidencePicture({ id, className = '' }: { id: string, className?: string }) {
  return (
    <svg viewBox="0 0 120 90" className={`block w-full ${className}`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {SCENES[id] ?? <path d="M40 30h40v30H40zM40 30l40 30M80 30L40 60" />}
    </svg>
  )
}
