import type { CSSProperties, ReactNode } from 'react'
import { delayStyle } from './motion'

export type BannerTone = 'primary' | 'neutral' | 'error' | 'base' | 'inverse'
export type BannerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const TONES: Record<BannerTone, string> = {
  primary: 'bg-primary text-primary-content',
  neutral: 'bg-neutral text-neutral-content',
  error: 'bg-error text-error-content',
  base: 'bg-base-200 text-base-content',
  inverse: 'bg-base-content text-base-100',
}

/** Text size, vertical padding and how much of the theme's `--ld-slant` this size leans by. */
const SIZES: Record<BannerSize, { className: string, slant: number }> = {
  'xs': { className: 'text-lg py-0.5', slant: 0.5 },
  'sm': { className: 'text-2xl py-1', slant: 0.6 },
  'md': { className: 'text-3xl py-1.5', slant: 0.8 },
  'lg': { className: 'text-4xl py-1.5', slant: 1 },
  'xl': { className: 'text-6xl py-2', slant: 1.25 },
  '2xl': { className: 'text-8xl py-1', slant: 1.75 },
}

/**
 * A slanted broadcast bar: a caption strip whose right edge leans in. The colours are theme tokens and the lean,
 * face and case come from the theme's display variables (display.css), so it fits any app. Slides in from the left
 * unless `motion="none"`; `delay` staggers several (or use `BannerStack` with increasing delays).
 */
export function Banner({
  children,
  tone = 'primary',
  size = 'md',
  live = false,
  as: Tag = 'div',
  motion = 'slide',
  delay,
  className = '',
}: {
  children: ReactNode
  tone?: BannerTone
  size?: BannerSize
  /** A blinking dot before the text, for "LIVE" and "JUST IN". */
  live?: boolean
  as?: 'div' | 'h1' | 'h2' | 'p' | 'span'
  motion?: 'slide' | 'none'
  /** Start delay of the slide, in ms. */
  delay?: number
  className?: string
}) {
  const { className: sizeClass, slant } = SIZES[size]
  const style = delayStyle(delay, { '--ld-banner-slant': `calc(var(--ld-slant, 1.25rem) * ${slant})` } as CSSProperties)
  return (
    <Tag
      className={`ld-banner ld-display inline-block max-w-full ${TONES[tone]} ${sizeClass} ${motion === 'slide' ? 'ld-slide' : ''} ${className}`}
      style={style}
    >
      {live
        ? (
            <span className="inline-flex items-center gap-[0.35em]">
              <span className="ld-pulse inline-block size-[0.4em] shrink-0 rounded-full bg-current" aria-hidden="true" />
              <span>{children}</span>
            </span>
          )
        : children}
    </Tag>
  )
}

/** Banners stacked down the left edge, each as wide as its text, clipped so slides start off screen. */
export function BannerStack({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <div className={`flex flex-col items-start gap-1 overflow-hidden ${className}`}>{children}</div>
}
