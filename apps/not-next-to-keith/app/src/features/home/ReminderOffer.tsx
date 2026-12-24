import { BottomSheet } from '@ld/mobile-ui'
import { shouldOfferReminder } from '@ld/not-next-to-keith-core'
import { useToast } from '@ld/ui'
import { FacePicture } from '@/components/faces/Face'
import { timeInWords } from '@/lib/clock'
import { game, useSave } from '@/lib/save/game'
import { canRemind, turnReminderOn } from '@/lib/services/reminder'

/** Offered once, after the third wedding, on the way back home. Whatever they say, it is never asked again. */
export function ReminderOffer() {
  const save = useSave()
  const toast = useToast()
  const { at } = save.settings.reminder

  function close() {
    game.change(current => ({ ...current, reminderOffered: true }))
  }

  async function accept() {
    close()
    if (!await turnReminderOn(at))
      toast.push('Your phone said no. You can allow it in the phone’s settings.')
  }

  return (
    <BottomSheet open={canRemind() && shouldOfferReminder(save)} title="A nudge each morning?" onClose={close}>
      <div className="flex items-center gap-3.5">
        <FacePicture person="nan" size={68} />
        <p className="text-lg leading-snug">{`I can give you a shout at ${timeInWords(at)}, love. Never once you’ve done the day’s wedding.`}</p>
      </div>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" className="btn btn-primary btn-main" onClick={() => void accept()}>Yes please, Nan</button>
        <button type="button" className="btn btn-quiet" onClick={close}>No thanks</button>
      </div>
      <p className="mt-3 text-center text-base text-ink">You can change it in Settings.</p>
    </BottomSheet>
  )
}
