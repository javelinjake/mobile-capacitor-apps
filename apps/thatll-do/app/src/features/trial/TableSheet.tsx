import type { TrialEntry } from '@ld/thatll-do-core'
import { BottomSheet, CopyField } from '@ld/mobile-ui'
import { copyText, share } from '@ld/native'
import { useToast } from '@ld/ui'
import { LeaveTable } from '@/components/LeaveTable'

/** The code to give to mates, and the way off the table. */
export function TableSheet({ open, entry, onClose }: { open: boolean, entry: TrialEntry, onClose: () => void }) {
  const toast = useToast()
  const invite = `Join my table for the weekly sheepdog trial in That’ll Do. The code’s ${entry.code}.`

  async function copyIt(code: string) {
    if (await copyText(code) === 'unavailable')
      throw new Error('No clipboard')
  }

  async function sendIt() {
    if (await share({ text: invite }) === 'unavailable')
      toast.push('Couldn’t open that here. Copy the code instead.', 'error')
  }

  return (
    <BottomSheet open={open} title="Your table" onClose={onClose}>
      <div className="mx-auto flex max-w-[34rem] flex-col gap-4 pb-1">
        <p className="text-lg font-medium leading-snug">Give mates this code. They press Weekly trial, then Play against mates.</p>
        <CopyField
          label="Table code"
          value={entry.code}
          copyLabel="Copy it"
          shareLabel="Send it"
          copy={copyIt}
          onShare={() => void sendIt()}
          onCopyError={() => toast.push('Couldn’t copy it. Press and hold the code instead.', 'error')}
        />
        <LeaveTable words="Leave the table" className="btn btn-plain self-center" onLeft={onClose} />
      </div>
    </BottomSheet>
  )
}
