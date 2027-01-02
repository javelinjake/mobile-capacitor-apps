import type { ReactNode } from 'react'

/** Plain solid icons for the panel and its tabs, drawn in the text colour. Decorative: the labels name things. */
function Solid({ children, className = 'size-6' }: { children: ReactNode, className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">{children}</svg>
}

export type TabIconName = 'tools' | 'crew' | 'kit' | 'shelf' | 'hole'

const PATHS: Record<TabIconName, ReactNode> = {
  // A spade.
  tools: <path d="M9 2h6a1.5 1.5 0 0 1 0 3h-1.6v8H18v3.5C18 20 14.500 22.300 12 23c-2.500-.7-6-3-6-6.500V13h4.600V5H9a1.500 1.500 0 0 1 0-3z" />,
  // A hard hat over a face.
  crew: (
    <>
      <path d="M12 3a8 8 0 0 0-8 7.500H2.800a1.300 1.300 0 0 0 0 2.600h18.400a1.300 1.300 0 0 0 0-2.600H20A8 8 0 0 0 15 3.600V8h-1.700V3.100A8 8 0 0 0 12 3z" />
      <path d="M5.500 14.600h13a6.500 6.500 0 0 1-13 0z" />
    </>
  ),
  // A toolbox.
  kit: <path d="M9 3h6a2 2 0 0 1 2 2v2h3a2 2 0 0 1 2 2v4h-7v-1.500H9V13H2V9a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2zm0 2v2h6V5zM2 14.800h7v1.700h6v-1.700h7V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" />,
  // A shelf with a jar, a book and a ball on it.
  shelf: <path d="M3 17h18v3H3zM4 6h5v9.500H4zm1.200-2.500h2.600V5H5.200zM10.500 5h3.300v10.500h-3.300zM18 9.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" />,
  // Round again: an arrow into the ground.
  hole: <path d="M12 2a8 8 0 0 1 8 8h2.600L18.500 15l-4.100-5H17a5 5 0 0 0-10 0H4a8 8 0 0 1 8-8zM3 18h18l-2.500 4h-13z" />,
}

export function TabIcon({ name, className }: { name: TabIconName, className?: string }) {
  return <Solid className={className}>{PATHS[name]}</Solid>
}

/** One star of a find, earned or not. */
export function Star({ earned }: { earned: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-3.5 ${earned ? 'text-primary' : 'text-base-content/25'}`} fill="currentColor" aria-hidden="true">
      <path d="m12 2 3 6.700 7.300.8-5.500 4.900 1.600 7.200L12 17.900l-6.400 3.700 1.600-7.200L1.700 9.500 9 8.700z" />
    </svg>
  )
}
