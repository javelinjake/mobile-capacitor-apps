import { BottomSheet } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { useSave } from '@/lib/save/game'
import { canRemind, turnRemindersOff, turnRemindersOn } from '@/lib/services/reminders'

/** Asked once, after his first feed, when it means something. The phone’s own question only comes after a yes to this one. */
export function AskAboutReminders() {
  const { feeds, settings } = useSave()
  const toast = useToast()

  async function sayYes() {
    if (!await turnRemindersOn())
      toast.push('Your phone said no. You can let him in its settings.')
  }

  return (
    <BottomSheet open={canRemind && feeds > 0 && settings.reminders === 'ask'} title="Shall he tell you when he’s doubled?" onClose={turnRemindersOff}>
      <div className="mx-auto flex max-w-md flex-col gap-2.5 pb-1">
        <p className="mb-2 text-[1.0625rem]">Two reminders at the very most, one when he’s doubled and one when he’s hungry. Never between 9 pm and 8 am.</p>
        <button type="button" className="btn btn-primary btn-main" onClick={() => void sayYes()}>Yes, tell me</button>
        <button type="button" className="btn btn-words" onClick={turnRemindersOff}>No, I’ll look in on him</button>
      </div>
    </BottomSheet>
  )
}
