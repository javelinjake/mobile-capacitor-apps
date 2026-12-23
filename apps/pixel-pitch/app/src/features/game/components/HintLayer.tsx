import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Outlet } from 'react-router'
import { StackHeaderEnd } from '@/components/layout/stack-header'
import { useHint } from '../lib/use-hint'
import { ScreenHelpButton, ScreenIntros } from './ScreenHelp'

const shown = (element: HTMLElement | null): element is HTMLElement => element != null && element.getClientRects().length > 0

/** How far inside the visible part of the screen the finger stays when what it points at is off it. */
const EDGE = 28

/**
 * Where the finger goes for an element: on its middle, or, when it is scrolled out of sight, at the edge of the
 * scrolling area it is beyond, pointing that way. The page is never scrolled for the player: they were looking at it.
 */
function aim(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { position, overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      const box = node.getBoundingClientRect()
      if (y > box.bottom - 8)
        return { x, y: box.bottom - EDGE, down: true }
      return { x, y: Math.max(y, box.top + 8), down: false }
    }
    if (position === 'fixed' || position === 'sticky')
      break
  }
  return { x, y, down: false }
}

/**
 * The element to point at. With a modal open (a sheet, the pack reveal) only what is inside it counts: the hint's own
 * target if it is there, else (in the guided first steps) the modal's next step (`data-hint-step`), else nothing, so
 * the finger never points behind the modal.
 */
function find(targets: readonly string[], steps: boolean) {
  const modals = [...document.querySelectorAll<HTMLElement>('[aria-modal="true"]')].filter(shown)
  const root: ParentNode = modals.at(-1) ?? document
  for (const target of targets) {
    const element = root.querySelector<HTMLElement>(`[data-hint="${CSS.escape(target)}"]`)
    if (shown(element))
      return element
  }
  if (root === document || !steps)
    return null
  return [...root.querySelectorAll<HTMLElement>('[data-hint-step]')].find(shown) ?? null
}

/**
 * The finger that shows the next tap: on the element the hint wants pressed (its `data-hint`), pressing it again and
 * again until it is pressed, with the element outlined. It follows the element as the page moves, sits above sheets,
 * and never takes a tap itself. When the element is scrolled out of sight the finger waits at that edge, pointing to it.
 */
export function HintLayer() {
  const { hint, targets } = useHint()
  const finger = useRef<HTMLDivElement>(null)
  const key = targets.join('|')

  useEffect(() => {
    if (!hint || targets.length === 0)
      return
    let frame = 0
    let current: HTMLElement | null = null
    const place = () => {
      const element = find(targets, hint.steps === true)
      if (element !== current) {
        current?.classList.remove('pp-guide')
        current = element
        current?.classList.add('pp-guide')
      }
      const box = finger.current
      if (box) {
        if (element && element.getBoundingClientRect().width > 0) {
          const { x, y, down } = aim(element)
          box.style.display = 'block'
          box.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)${down ? ' rotate(180deg)' : ''}`
        }
        else {
          box.style.display = 'none'
        }
      }
      frame = requestAnimationFrame(place)
    }
    place()
    return () => {
      cancelAnimationFrame(frame)
      current?.classList.remove('pp-guide')
    }
    // `key` stands for the targets: a new array each render with the same ids is the same hint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hint?.id, hint?.steps, key])

  if (!hint || targets.length === 0)
    return null
  return createPortal(
    <div ref={finger} className="pointer-events-none fixed top-0 left-0 z-50 hidden" aria-hidden="true" data-testid="hint-finger">
      <div className="pp-tap">
        <span className="pp-tap-ripple" />
        <svg viewBox="0 0 9 11" width={27} height={33} shapeRendering="crispEdges" className="pp-tap-hand">
          <path fill="#1b1f3b" d="M2 0h2v1h1v3h3v1h1v5H8v1H3v-1H2V9H1V8H0V5h2zM3 1v5H1v2h1v1h1v1h4V9h1V5H5V1z" />
          <path fill="#fff" d="M3 1h1v5h1V5h3v4H7v1H3V9H2V8H1V6h2z" />
        </svg>
      </div>
    </div>,
    document.body,
  )
}

/** The game's screens with the hint finger over them, each screen's first-visit pop-up, and the "i" on stack screens. */
export function GameHints() {
  return (
    <>
      <StackHeaderEnd value={<ScreenHelpButton />}>
        <Outlet />
      </StackHeaderEnd>
      <HintLayer />
      <ScreenIntros />
    </>
  )
}
