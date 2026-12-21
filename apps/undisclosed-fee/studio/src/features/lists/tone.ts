/** The badge colour for how a list's first pass against its source went. */
export const verdictTone = (verdict: string | undefined) => (verdict === 'matches' ? 'badge-success' : verdict === 'differences' ? 'badge-warning' : 'badge-ghost')
