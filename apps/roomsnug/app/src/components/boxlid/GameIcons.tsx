import type { GameKind } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'

/**
 * A small picture for each game in the lobby list. Ink line drawings in the current text colour, so they sit on any
 * tile colour in either theme. Decorative: the game's name is always next to it.
 */
const PICTURES: Record<GameKind, ReactNode> = {
  // A speech bubble with a question mark.
  quiz: (
    <>
      <path d="M5 7h22v15H14l-6 5v-5H5z" />
      <path d="M13 12a3 3 0 1 1 4 3c-1 .5-1 1-1 2" />
      <circle cx="16" cy="19.5" r=".6" />
    </>
  ),
  // A pencil drawing a squiggle.
  doodle: (
    <>
      <path d="M19 5l6 6-12 12H7v-6z" />
      <path d="M16 8l6 6" />
      <path d="M5 28c3-2 5 1 8-1s5 1 8-1" />
    </>
  ),
  // A fork in a roast potato.
  roastie: (
    <>
      <path d="M6 22c-1-6 4-10 10-9 6-1 11 3 10 9 0 5-5 7-10 7s-9-2-10-7z" />
      <path d="M19 15L25 3M22 4l-3 6M26 6l-3 6M29 8l-6 7" />
      <path d="M11 20c2-1 4-1 6 0" />
    </>
  ),
  // A stopwatch.
  wait: (
    <>
      <circle cx="16" cy="18" r="10" />
      <path d="M13 4h6M16 4v4M16 18l4-5M25 9l2-2" />
    </>
  ),
  // A slider with its thumb part way along.
  minute: (
    <>
      <path d="M4 16h24" />
      <rect x="15" y="10" width="7" height="12" />
      <path d="M4 25h3M14 25h4M25 25h3M4 7h3M25 7h3" />
    </>
  ),
  // An ear with sound waves coming in.
  sounds: (
    <>
      <path d="M11 27c2 0 3-1 4-3s4-4 4-9a7 7 0 0 0-14 0" />
      <path d="M9 15a3 3 0 0 1 6 0c0 2-2 2-2 4" />
      <path d="M23 9c1.5 1.5 2 3.5 2 6s-.5 4.5-2 6M27 5c2.5 3 3.5 6 3.5 10s-1 7-3.5 10" />
    </>
  ),
  // A speech bubble with a wink: something said on purpose.
  normal: (
    <>
      <path d="M4 6h24v15H15l-6 6v-6H4z" />
      <circle cx="12" cy="13" r="1" />
      <path d="M18 13h3M11 17c2 1.5 5 1.5 7 0" />
    </>
  ),
  // A camera.
  picture: (
    <>
      <path d="M4 10h6l2-3h8l2 3h6v15H4z" />
      <circle cx="16" cy="17" r="4.5" />
      <path d="M24 13h1" />
    </>
  ),
  // A claim form with a cracked corner.
  claim: (
    <>
      <path d="M8 4h16v24H8z" />
      <path d="M12 10h8M12 15h8M12 20h5" />
      <path d="M24 4l4 5-3 3 4 4-5 2" />
    </>
  ),
  // An open car boot, piled too high.
  boot: (
    <>
      <path d="M4 26V15l4-6h16l4 6v11z" />
      <path d="M4 15h24M8 9L6 4h20l-2 5" />
      <path d="M10 15v-5h6v5M17 15v-7h6v7" />
    </>
  ),
  // A cup and saucer, steaming.
  tea: (
    <>
      <path d="M7 13h15v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7z" />
      <path d="M22 15h2a3 3 0 0 1 0 6h-3M4 28h22" />
      <path d="M11 9c0-2 2-2 2-4M16 9c0-2 2-2 2-4" />
    </>
  ),
  // A luggage tag on a string.
  lost: (
    <>
      <path d="M6 12l8-8h14v16l-8 8z" />
      <circle cx="21" cy="11" r="2" />
      <path d="M21 9c-4-6-12-4-16 0M10 18l6 6" />
    </>
  ),
  // A ball in front of a goal.
  penalties: (
    <>
      <path d="M4 22V7h24v15" />
      <path d="M8 7v6M12 7v6M16 7v6M20 7v6M24 7v6M4 13h24" />
      <circle cx="16" cy="24" r="4" />
    </>
  ),
}

export function GameIcon({ kind, size = 28 }: { kind: GameKind, size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PICTURES[kind]}
    </svg>
  )
}
