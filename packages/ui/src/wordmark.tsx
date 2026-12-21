import type { CSSProperties } from 'react'
import { useLayoutEffect, useState } from 'react'

export type WordmarkSize = 'lg' | 'md' | 'sm'

/** Text sizes in rem, so the logo follows the reader's text size; everything else is a share of it (em). */
const SIZE: Record<WordmarkSize, { text: string, shadow: boolean, degrees: number }> = {
  // 46px: the home screen.
  lg: { text: 'text-[2.875rem]', shadow: true, degrees: -3 },
  // 30px: marketing, the big screen.
  md: { text: 'text-[1.875rem]', shadow: true, degrees: -3 },
  // 22px: a header inside the app. Smaller, so the shadow goes and the tilt eases.
  sm: { text: 'text-[1.375rem]', shadow: false, degrees: -2 },
}

/** The smallest the letters may be. Below this, use the app icon instead. */
const MIN_PX = 16

/**
 * The text size, in px, at which a logo `need` wide at `nominal` fits in `room`. Every measure of the logo is a share
 * of its text size, so its width scales with it. Null when it already fits (or there is nothing to measure).
 */
export function fittedTextSize(nominal: number, need: number, room: number): number | null {
  if (!(nominal > 0 && need > 0 && room > 0) || need <= room)
    return null
  return Math.max(MIN_PX, Math.floor((nominal * room) / need))
}

/**
 * Shrinks the logo to fit the space it has when the text is too big for it (200% text zoom on a phone), never below
 * 16px, and grows it back when there is room. The space is the nearest `data-wordmark-room` element, else the parent:
 * mark the box that sets the width when the logo sits in something that only wraps it, such as a link.
 */
export function useFitWidth(node: HTMLElement | null, enabled: boolean) {
  useLayoutEffect(() => {
    const parent = node?.parentElement?.closest<HTMLElement>('[data-wordmark-room]') ?? node?.parentElement
    if (!enabled || !node || !parent || typeof ResizeObserver === 'undefined')
      return
    let mounted = true
    const fit = () => {
      if (!mounted)
        return
      node.style.fontSize = ''
      const box = getComputedStyle(node)
      const need = node.getBoundingClientRect().width + Number.parseFloat(box.marginLeft) + Number.parseFloat(box.marginRight)
      const outer = getComputedStyle(parent)
      const room = parent.clientWidth - Number.parseFloat(outer.paddingLeft) - Number.parseFloat(outer.paddingRight)
      const size = fittedTextSize(Number.parseFloat(box.fontSize), need, room)
      if (size !== null)
        node.style.fontSize = `${size}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(parent)
    // The display face arrives after the first paint, and its letters are wider than the fallback's.
    void document.fonts?.ready.then(fit)
    return () => {
      mounted = false
      observer.disconnect()
      node.style.fontSize = ''
    }
  }, [node, enabled])
}

/**
 * The product's name as its logo: capitals on a solid tile, tilted, with a hard shadow in the theme's accent. Every
 * measure is a share of the text size, so it scales as one piece, at any text zoom. The element is the logo and its
 * clear space (half the text size all round), so nothing can sit closer than that.
 *
 * The name stays as written in the page (a screen reader says the name, not letter by letter); CSS sets it in
 * capitals. Render it `as="h1"` on a home screen; elsewhere wrap it in a link home with an `aria-label`.
 * When the text is too big for the space, it shrinks to fit (`fit`, on by default), never below 16px.
 *
 * Colours come from the theme: the tile is `--color-neutral`, the letters `--color-neutral-content`, the shadow
 * `--color-primary`. An app can set `--ld-wordmark-tile`, `--ld-wordmark-letters` or `--ld-wordmark-shadow` instead,
 * and `--ld-wordmark-font` for the face (default: the display face). `onDark` is for a black ground: no shadow, and
 * an outline round the tile in the letters' colour.
 */
export function Wordmark({ name, size = 'sm', shadow, onDark = false, fit = true, as: Tag = 'span', className = '' }: {
  name: string
  size?: WordmarkSize
  /** Default: on for `lg` and `md`, off for `sm`. Always off with `onDark`. */
  shadow?: boolean
  onDark?: boolean
  /** Shrink to the parent's width when the text is too big for it. */
  fit?: boolean
  as?: 'span' | 'h1' | 'div'
  className?: string
}) {
  const look = SIZE[size]
  const [node, setNode] = useState<HTMLElement | null>(null)
  useFitWidth(node, fit)
  const shadowed = (shadow ?? look.shadow) && !onDark
  const letters = 'var(--ld-wordmark-letters, var(--color-neutral-content))'
  const style: CSSProperties = {
    fontFamily: 'var(--ld-wordmark-font, var(--font-display, inherit))',
    backgroundColor: 'var(--ld-wordmark-tile, var(--color-neutral))',
    color: letters,
    transform: `rotate(${look.degrees}deg)`,
    boxShadow: shadowed ? '0.14em 0.14em 0 var(--ld-wordmark-shadow, var(--color-primary))' : undefined,
    outline: onDark ? `3px solid ${letters}` : undefined,
  }
  return (
    <Tag ref={setNode} data-size={size} className={`m-0 inline-block p-[0.5em] font-normal leading-none ${look.text} ${className}`}>
      <span data-wordmark-tile="" className="inline-block whitespace-nowrap px-[0.38em] py-[0.28em] not-italic uppercase leading-none tracking-normal" style={style}>
        {name}
      </span>
    </Tag>
  )
}
