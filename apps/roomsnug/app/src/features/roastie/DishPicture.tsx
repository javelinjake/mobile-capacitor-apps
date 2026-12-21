import type { ReactNode } from 'react'

/**
 * A drawing of each dish on The Last Roastie's menus, on a plate. Ink outlines filled from the theme's own colours
 * (gold, hot, green, white), so the food takes on the room's theme like everything else. The dish's name is always
 * written beside it, so the picture never carries meaning on its own.
 */
const GOLD = 'var(--color-tile-2)'
const HOT = 'var(--color-primary)'
const GREEN = 'var(--color-tile-1)'
const WHITE = 'var(--color-base-100)'
const INK = 'var(--color-base-content)'

const DISHES: Record<string, ReactNode> = {
  'roastie': (
    <>
      <path d="M17 36c-2-9 6-15 15-14 9-1 16 5 15 13 0 8-7 12-16 12-8 0-13-4-14-11z" fill={GOLD} />
      <path d="M23 31l4-2M35 40l4 1M38 28l2 3M28 38l2 1" />
    </>
  ),
  'yorkshire': (
    <>
      <path d="M13 34c0-9 8-15 19-15s19 6 19 15c0 8-9 13-19 13s-19-5-19-13z" fill={GOLD} />
      <path d="M22 33c0-5 4-8 10-8s10 3 10 8-4 7-10 7-10-2-10-7z" fill={WHITE} />
      <path d="M15 28l3 2M48 28l-3 2M32 19v3" />
    </>
  ),
  'pig-blanket': (
    <>
      <rect x="13" y="27" width="38" height="14" rx="7" fill={HOT} />
      <path d="M23 25h16v18H23z" fill={GOLD} />
      <path d="M27 25v18M35 25v18" />
    </>
  ),
  'stuffing': (
    <>
      <circle cx="32" cy="34" r="12" fill={GOLD} />
      <path d="M26 30h.1M35 29h.1M30 37h.1M38 36h.1M27 40h.1" strokeWidth="3.5" />
    </>
  ),
  'parsnip': (
    <>
      <path d="M19 29c1-5 6-7 10-4l17 19-23-10c-3-1-5-3-4-5z" fill={WHITE} />
      <path d="M25 31l2-3M30 35l2-3M35 39l2-2" />
      <path d="M21 26l-3-5M24 25l0-6M19 29l-5-2" stroke={GREEN} strokeWidth="3" />
    </>
  ),
  'carrot': (
    <>
      <path d="M19 29c1-5 6-7 10-4l17 19-23-10c-3-1-5-3-4-5z" fill={HOT} />
      <path d="M25 31l2-3M30 35l2-3M35 39l2-2" />
      <path d="M21 26l-3-5M24 25l0-6M19 29l-5-2" stroke={GREEN} strokeWidth="3" />
    </>
  ),
  'sprout': (
    <>
      <circle cx="32" cy="34" r="12" fill={GREEN} />
      <path d="M32 22c-5 5-5 19 0 24M32 22c5 5 5 19 0 24M21 30c6 2 16 2 22 0" />
    </>
  ),
  'gravy': (
    <>
      <path d="M14 30h30c4 0 8-3 9-6l-2 10c-1 6-8 11-17 11h-4c-9 0-15-6-16-15z" fill={WHITE} />
      <path d="M17 30h27c-1 3-4 5-8 5H22c-3 0-5-2-5-5z" fill={HOT} />
      <path d="M14 34c-3 0-4 3-2 5" />
    </>
  ),
  'bacon': (
    <>
      <path d="M14 30c5-6 9 4 14-2s9 4 14-2 6 0 8 0v10c-2 0-4-4-8 0s-9-6-14 0-9-4-14 2z" fill={HOT} />
      <path d="M15 37c5-5 9 3 14-1s9 3 14-1 5 0 7 0" stroke={WHITE} strokeWidth="3" />
    </>
  ),
  'sausage': (
    <>
      <path d="M15 40c-3-3-2-7 2-9 9-5 21-5 30-1 4 2 4 7 1 9-10 5-24 5-33 1z" fill={HOT} />
      <path d="M22 34c6-2 13-2 19 0" stroke={WHITE} />
    </>
  ),
  'hash-brown': (
    <>
      <rect x="16" y="24" width="32" height="20" rx="8" fill={GOLD} />
      <path d="M22 30l6 8M30 28l8 10M38 28l5 7M24 38l2 3" />
    </>
  ),
  'egg': (
    <>
      <path d="M16 34c-2-8 6-13 13-12 5-4 14-2 17 4 5 4 4 13-3 15-6 5-16 5-22 1-4 0-6-4-5-8z" fill={WHITE} />
      <circle cx="31" cy="33" r="7" fill={GOLD} />
    </>
  ),
  'beans': (
    <>
      <path d="M15 38c2-9 11-13 17-13s15 4 17 13c-5 6-29 6-34 0z" fill={HOT} />
      <path d="M22 33l3 1M29 30l3 1M37 32l3 1M26 38l3 1M35 38l3 1" stroke={WHITE} strokeWidth="3" />
    </>
  ),
  'mushroom': (
    <>
      <path d="M14 34c0-9 8-15 18-15s18 6 18 15z" fill={WHITE} />
      <path d="M26 34v8c0 3 2 4 6 4s6-1 6-4v-8" fill={WHITE} />
      <path d="M23 27h.1M32 24h.1M40 28h.1" strokeWidth="3.5" />
    </>
  ),
  'tomato': (
    <>
      <circle cx="32" cy="34" r="13" fill={HOT} />
      <circle cx="32" cy="34" r="7" fill={WHITE} />
      <path d="M32 27v14M25 34h14" />
    </>
  ),
  'toast': (
    <>
      <path d="M18 46V28c-4-2-4-10 3-11 5-1 8 1 11 1s6-2 11-1c7 1 7 9 3 11v18z" fill={GOLD} />
      <path d="M22 43V29c-3-2-2-7 2-7 4 0 6 1 8 1s4-1 8-1c4 0 5 5 2 7v14z" fill={WHITE} />
    </>
  ),
  'fish': (
    <>
      <path d="M11 34c6-8 17-11 27-8l8-6v28l-8-6c-10 3-21 0-27-8z" fill={GOLD} />
      <path d="M20 31l3 3-3 3M27 29l3 5-3 5M34 30l3 4-3 4" />
    </>
  ),
  'chips': (
    <>
      <path d="M21 26l3 18h16l3-18z" fill={HOT} />
      <path d="M24 26l-2-12 4-1 2 13M29 26l-1-14 4 0v14M35 26l1-13 4 1-2 12M39 26l3-9 3 1-3 8" fill={GOLD} />
      <path d="M21 26h22" />
    </>
  ),
  'peas': (
    <>
      <path d="M15 40c0-9 8-15 17-15s17 6 17 15c-6 5-28 5-34 0z" fill={GREEN} />
      <circle cx="25" cy="34" r="2.2" />
      <circle cx="33" cy="31" r="2.2" />
      <circle cx="40" cy="36" r="2.2" />
      <circle cx="31" cy="39" r="2.2" />
    </>
  ),
  'pizza': (
    <>
      <path d="M14 22c11-5 25-5 36 0L32 50z" fill={GOLD} />
      <path d="M14 22c11-5 25-5 36 0l-2 4c-10-4-22-4-32 0z" fill={HOT} />
      <circle cx="27" cy="32" r="3.5" fill={HOT} />
      <circle cx="37" cy="31" r="3.5" fill={HOT} />
      <circle cx="32" cy="41" r="3" fill={HOT} />
    </>
  ),
  'sausage-roll': (
    <>
      <path d="M12 26h40v16H12z" fill={GOLD} />
      <ellipse cx="12" cy="34" rx="4" ry="8" fill={HOT} />
      <path d="M22 26l-3 16M30 26l-3 16M38 26l-3 16M46 26l-3 16" />
    </>
  ),
  'sandwich': (
    <>
      <path d="M13 42L32 18l19 24z" fill={GOLD} />
      <path d="M18 40L32 23l14 17z" fill={WHITE} />
      <path d="M13 42h38v3H13z" fill={GREEN} />
      <path d="M13 45h38v3H13z" fill={HOT} />
    </>
  ),
  'crisps': (
    <>
      <path d="M20 20l3 2 3-2 3 2 3-2 3 2 3-2 3 2 3-2-2 28 2 0-3 2-3-2-3 2-3-2-3 2-3-2-3 2-3-2 2 0z" fill={HOT} />
      <circle cx="32" cy="34" r="6" fill={WHITE} />
      <path d="M29 34c2-2 4 2 6 0" />
    </>
  ),
  'scone': (
    <>
      <path d="M17 40c0-10 6-16 15-16s15 6 15 16z" fill={GOLD} />
      <path d="M16 40c3-3 29-3 32 0-1 4-31 4-32 0z" fill={WHITE} />
      <path d="M18 43c3 2 25 2 28 0l-1 3c-4 2-22 2-26 0z" fill={HOT} />
    </>
  ),
  'cake': (
    <>
      <path d="M14 30l30-10 6 6v18H14z" fill={WHITE} />
      <path d="M14 36h36v4H14z" fill={HOT} />
      <path d="M14 30l30-10 6 6H14z" fill={GOLD} />
      <circle cx="40" cy="20" r="3.5" fill={HOT} />
    </>
  ),
  'biscuit': (
    <>
      <rect x="15" y="24" width="34" height="20" fill={GOLD} />
      <rect x="19" y="28" width="26" height="12" fill="none" strokeDasharray="2 3" />
    </>
  ),
  'doughnut': (
    <>
      <circle cx="32" cy="34" r="14" fill={GOLD} />
      <path d="M20 31c2-7 8-10 12-10s11 3 12 10c-2 4 1 6-3 8-4 0-5 3-9 3s-6-3-9-3-5-4-3-8z" fill={HOT} />
      <circle cx="32" cy="33" r="4.5" fill={WHITE} />
      <path d="M24 27l2 1M38 26l1 2M41 34l-2 1M25 37l1-2" stroke={WHITE} strokeWidth="2" />
    </>
  ),
  'grapes': (
    <>
      <path d="M32 18c1 2 4 3 7 2" />
      <circle cx="26" cy="27" r="5" fill={GREEN} />
      <circle cx="36" cy="27" r="5" fill={GREEN} />
      <circle cx="31" cy="35" r="5" fill={GREEN} />
      <circle cx="21" cy="35" r="5" fill={GREEN} />
      <circle cx="41" cy="35" r="5" fill={GREEN} />
      <circle cx="31" cy="44" r="5" fill={GREEN} />
    </>
  ),
  'cheese': (
    <>
      <path d="M13 42V30l30-10 8 10v12z" fill={GOLD} />
      <path d="M13 30h38" />
      <circle cx="24" cy="36" r="2.5" fill={WHITE} />
      <circle cx="38" cy="38" r="3" fill={WHITE} />
      <circle cx="31" cy="25" r="2" fill={WHITE} />
    </>
  ),
  'mince-pie': (
    <>
      <path d="M15 34c0-5 8-9 17-9s17 4 17 9l-3 9c-4 3-24 3-28 0z" fill={GOLD} />
      <path d="M32 24l3 5 5 1-4 3 1 5-5-3-5 3 1-5-4-3 5-1z" fill={WHITE} />
    </>
  ),
  'trifle': (
    <>
      <path d="M16 20h32l-4 26H20z" fill={WHITE} />
      <path d="M17 32h30l-1 6H18z" fill={HOT} />
      <path d="M17 26h30l-1 6H18z" fill={GOLD} />
      <circle cx="32" cy="18" r="3" fill={HOT} />
    </>
  ),
  'chocolate': (
    <>
      <path d="M16 22h32v24H16z" fill={INK} />
      <path d="M16 34h32M27 22v24M37 22v24" stroke={WHITE} strokeWidth="2" />
      <path d="M16 38l32-6v14H16z" fill={HOT} />
    </>
  ),
}

/** Every dish this build can draw. A dish without a drawing shows the plate alone. */
export const DRAWN_DISHES = Object.keys(DISHES)

export function DishPicture({ id, size = 64, className = '' }: { id: string, size?: number, className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="32" cy="34" r="27" fill={WHITE} />
      <circle cx="32" cy="34" r="20" strokeWidth="1.5" />
      <g transform="translate(32 34) scale(1.15) translate(-32 -34)">{DISHES[id]}</g>
    </svg>
  )
}
