import type { Theme } from '@ld/roomsnug-content/themes'

/**
 * A theme's emblem, drawn here and looked up by name: a theme file never carries markup. Decorative, so hidden from
 * screen readers. It takes its colours from the theme. `Logo` pins it to the top right corner of its top tile; the
 * logo files never include one.
 */
const EMBLEMS: Record<NonNullable<Theme['emblem']>, () => React.JSX.Element> = {
  'santa-hat': () => (
    <svg aria-hidden="true" viewBox="0 0 124 92" className="w-full">
      <g stroke="var(--color-neutral)" strokeWidth="5" strokeLinejoin="round">
        <path d="M16 62C18 34 40 12 66 12C88 12 104 28 104 48C96 40 86 36 78 40C74 46 76 56 78 62Z" fill="var(--rs-accent)" />
        <rect x="6" y="56" width="82" height="22" rx="11" fill="var(--color-neutral-content)" />
        <circle cx="106" cy="52" r="11" fill="var(--color-neutral-content)" />
      </g>
    </svg>
  ),
}

export function Emblem({ name, className = '' }: { name: Theme['emblem'], className?: string }) {
  return name ? <span className={`block ${className}`}>{EMBLEMS[name]()}</span> : null
}
