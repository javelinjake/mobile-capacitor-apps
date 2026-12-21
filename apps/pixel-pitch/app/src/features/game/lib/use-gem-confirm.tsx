import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'

/** One gem spend to ask about. */
export interface GemSpend {
  gems: number
  /** What the gems buy, read after "on": "an energy refill". */
  what: string
  /** A line after the balance, when there is something the player should know first. */
  note?: string
  run: () => void
}

/**
 * Asks before every gem spend: gems are what players buy with money, and a tap is easy to make by mistake. `ask`
 * opens the question (a spend of no gems, such as a kit change with the Licence, goes straight through); render
 * `dialog` once in the component. Cancel is the focused, safe choice.
 */
export function useGemConfirm(balance: number) {
  const [asking, setAsking] = useState<GemSpend | null>(null)
  const ask = (spend: GemSpend) => (spend.gems > 0 ? setAsking(spend) : spend.run())
  const dialog = (
    <ConfirmDialog
      open={asking !== null}
      title={asking ? `Spend ${asking.gems} gems on ${asking.what}?` : ''}
      body={asking ? [`You will have ${Math.max(0, balance - asking.gems)} gems left.`, asking.note].filter(Boolean).join(' ') : ''}
      confirmLabel={asking ? `Spend ${asking.gems} gems` : ''}
      onCancel={() => setAsking(null)}
      onConfirm={() => {
        const spend = asking
        setAsking(null)
        spend?.run()
      }}
    />
  )
  return { ask, dialog }
}
