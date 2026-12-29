import type { ReactNode } from 'react'

/** A white card of settings rows. */
export function Panel({ children }: { children: ReactNode }) {
  return <ul className="settings-panel divide-y divide-ink/20 rounded-box bg-white px-4.5 py-1.5">{children}</ul>
}
