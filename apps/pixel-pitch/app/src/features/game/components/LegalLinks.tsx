import { LEGAL_LINKS, openLegal } from '@/lib/legal-links'

/** The links in a line, for the foot of the shop. */
export function LegalLinks() {
  if (LEGAL_LINKS.length === 0)
    return null
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1">
      {LEGAL_LINKS.map(link => (
        <button key={link.label} type="button" className="link min-h-11" onClick={() => openLegal(link.url)}>{link.label}</button>
      ))}
    </span>
  )
}
