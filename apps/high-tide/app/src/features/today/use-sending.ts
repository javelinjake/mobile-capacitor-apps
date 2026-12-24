import type { SentResult } from '@ld/high-tide-core'
import { dailyRecordOf, resultToSend } from '@ld/high-tide-core'
import { copyText, share } from '@ld/native'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { wayToAnswer, writeCode } from '@/lib/results'
import { game } from '@/lib/save/game'
import { clipWords } from '@/lib/words'

/** The boast in front of the link or the code. */
function messageFor(result: SentResult): string {
  const { best, lostOn } = dailyRecordOf(game.getView().save, result.date)
  const how = clipWords({ scoops: best?.scoops ?? 0, left: best?.left ?? 0, wave: lostOn ?? 1 })
  const boast = best ? `Today’s beach on High Tide: ${how} Beat that.` : `Today’s beach on High Tide had my castle on wave ${lostOn}. Your turn.`
  return `${boast} ${wayToAnswer(result)}`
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
    if (outcome !== 'unavailable')
      return
    // No share sheet, as in some desktop browsers, so it goes on the clipboard instead.
    const wasCopied = await copyText(messageFor(result))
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
