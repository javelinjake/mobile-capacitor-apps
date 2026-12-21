import type { CSSProperties, ReactElement, ReactNode } from 'react'
import { Children, cloneElement, isValidElement } from 'react'

export type RevealMotion = 'slide' | 'rise' | 'pop' | 'fade'
export type RevealElement = 'div' | 'span' | 'li' | 'p' | 'section' | 'ul' | 'ol'

const MOTION_CLASS: Record<RevealMotion, string> = {
  slide: 'ld-slide',
  rise: 'ld-rise',
  pop: 'ld-pop',
  fade: 'ld-fade-in',
}

/**
 * The delay of the child at `index` in a staggered list: `start + index * step` ms, the stagger part capped at `max` so
 * a long list does not keep its last items waiting.
 */
export function staggerDelay(index: number, step = 80, start = 0, max = Number.POSITIVE_INFINITY): number {
  return start + Math.min(Math.max(0, index) * step, max)
}

/** An inline style that sets an animation's start delay (`--ld-delay`). Empty when there is no delay. */
export function delayStyle(delay?: number, style?: CSSProperties): CSSProperties | undefined {
  if (!delay)
    return style
  return { ...style, '--ld-delay': `${delay}ms` } as CSSProperties
}

/** Plays an entrance animation once when it mounts. Switched off by reduced motion (see motion.css). */
export function Reveal({
  motion,
  delay,
  as: Tag = 'div',
  className = '',
  children,
}: {
  motion: RevealMotion
  delay?: number
  as?: RevealElement
  className?: string
  children: ReactNode
}) {
  return <Tag className={`${MOTION_CLASS[motion]} ${className}`.trim()} style={delayStyle(delay)}>{children}</Tag>
}

/**
 * Plays the same entrance on each child in turn, `step` ms apart. Each child element gets the animation class and
 * its delay added to its own `className` and `style`, so it must pass both to the DOM (any HTML element does). A
 * plain string or number child is wrapped in a span.
 */
export function Stagger({
  children,
  motion = 'rise',
  step = 80,
  start = 0,
  as: Tag = 'div',
  className = '',
}: {
  children: ReactNode
  motion?: RevealMotion
  step?: number
  start?: number
  as?: RevealElement
  className?: string
}) {
  const items = Children.toArray(children).map((child, index) => {
    const delay = staggerDelay(index, step, start)
    if (isValidElement<{ className?: string, style?: CSSProperties }>(child)) {
      const element = child as ReactElement<{ className?: string, style?: CSSProperties }>
      return cloneElement(element, {
        className: `${element.props.className ?? ''} ${MOTION_CLASS[motion]}`.trim(),
        style: delayStyle(delay, element.props.style) ?? element.props.style,
      })
    }
    return <span key={index} className={MOTION_CLASS[motion]} style={delayStyle(delay)}>{child}</span>
  })
  return <Tag className={className || undefined}>{items}</Tag>
}
