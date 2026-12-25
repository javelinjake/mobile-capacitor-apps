import type { SentResult } from '@ld/two-point-two-core'
import { copyText, share } from '@ld/native'
import { resultToSend } from '@ld/two-point-two-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { stopName, today } from './clock'
import { wayToAnswer, writeCode } from './results'
import { game } from './save/game'
import { telemetry } from './services/telemetry'
import { timeWords } from './words'

/** The boast in front of the link or the code. */
function messageFor(result: SentResult): string {
  const boast = result.time === undefined ? 'my wheel fell off. Your turn.' : `${timeWords(result.time)}. Beat that.`
  return `${stopName(result.date, today())} on Two Point Two: ${boast} ${wayToAnswer(result)}`
}

/** Sending your go to a mate, asking for a name first if there is not one yet. */
export function useSending(date: string) {
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)

  async function send() {
    const result = resultToSend(game.getView().save, date)
    if (!result)
      return
    const outcome = await share({ text: messageFor(result) })
    if (outcome === 'cancelled')
      return
    telemetry.track('daily_shared', result.time === undefined ? { wheel: 'lost' } : { wheel: 'on', time: result.time })
    if (outcome !== 'unavailable')
      return
    // No share sheet, as in some desktop browsers, so it goes on the clipboard instead.
    const wasCopied = await copyText(messageFor(result)) === 'copied'
    toast.push(wasCopied ? 'Copied. Paste it to whoever you like.' : `Send them this: ${writeCode(result)}`)
  }

  return {
    isAsking,
    stopAsking: () => setAsking(false),
    start() {
      if (game.getView().save.name === undefined)
        setAsking(true)
      else
        void send()
    },
    takeName(name: string) {
      setAsking(false)
      game.change(save => ({ ...save, name }))
      void send()
    },
  }
}
