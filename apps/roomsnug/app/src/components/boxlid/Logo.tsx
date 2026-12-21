import type { Theme } from '@ld/roomsnug-content/themes'
import { useFitWidth } from '@ld/ui'
import { useState } from 'react'
import { APP_NAME } from '@/config/app.config'
import { Emblem } from './Emblem'

/** Text sizes in rem, so the logo follows the reader's text size; every other measure is a share of it (em). */
const SIZE = {
  // 50px: the home screen.
  lg: 'text-[3.125rem]',
  // 20px: the lobby header.
  md: 'text-[1.25rem]',
  // 17px: other screen headers.
  sm: 'text-[1.0625rem]',
} as const

export type LogoSize = keyof typeof SIZE

/**
 * The logo: two stacked tiles, the first word in white on ink, the second on the theme's accent, tilted opposite
 * ways, with the second d of the first word leaning into the first. Built from live text so it follows the theme. The
 * measures are the same as in `brand/build.ts`, which draws the files.
 *
 * The element includes the clear space (half the text size all round). A theme's emblem is shown only at `lg`. When
 * the text is too big for the space, it shrinks to fit, never below 16px.
 */
export function Logo({ size = 'sm', emblem = null, as: Tag = 'span', className = '' }: {
  size?: LogoSize
  emblem?: Theme['emblem']
  as?: 'span' | 'h1'
  className?: string
}) {
  const [node, setNode] = useState<HTMLElement | null>(null)
  useFitWidth(node, true)
  const [top, bottom] = APP_NAME.toLowerCase().split(' ')
  const lean = top.indexOf('dd') + 1
  return (
    <Tag ref={setNode} className={`m-0 inline-block p-[0.5em] font-normal leading-none ${SIZE[size]} ${className}`}>
      <span role="img" aria-label={APP_NAME} className="ld-display inline-flex flex-col items-start whitespace-nowrap not-italic leading-none tracking-normal">
        <span aria-hidden="true" className="relative flex -rotate-4 items-baseline bg-neutral px-[0.29em] py-[0.17em] text-neutral-content normal-case">
          <span>{top.slice(0, lean)}</span>
          <span data-lean="" className="ml-[0.08em] inline-block origin-bottom [transform:rotate(-8deg)_translateY(-0.05em)]">{top.charAt(lean)}</span>
          <span>{top.slice(lean + 1)}</span>
          {size === 'lg' ? <Emblem name={emblem} className="absolute -top-[0.75em] -right-[0.63em] w-[1.5em] rotate-[14deg]" /> : null}
        </span>
        <span aria-hidden="true" className="relative -mt-[0.14em] ml-[1.6em] rotate-3 border-[length:max(3px,0.07em)] border-neutral bg-primary px-[0.26em] py-[0.11em] text-primary-content normal-case">{bottom}</span>
      </span>
    </Tag>
  )
}
