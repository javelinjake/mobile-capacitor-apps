/** On everything about training that a qualified coach has not read yet. */
export function DraftNote({ what, className = '' }: { what: string, className?: string }) {
  return <p className={`border border-warning bg-base-100 p-3 text-sm ${className}`}>{`Draft ${what}. It has not yet been reviewed by a qualified coach. Train within your limits and stop if anything hurts.`}</p>
}
