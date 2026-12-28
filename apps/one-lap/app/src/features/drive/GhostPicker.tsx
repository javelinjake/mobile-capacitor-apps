import type { Row } from '@/lib/race/standings'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { LapRows } from '@/components/LapRows'
import { chooseRival } from '@/lib/race/rival'

/** Everybody's time on a level, to choose whose ghost to race. Today's track has a whole screen for this. */
export function GhostPicker({ track, rows, rival }: { track: string, rows: readonly Row[], rival: string | null }) {
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-words -mb-3 -ml-2 self-start short:-mb-2" onClick={() => setOpen(true)}>Choose a ghost to race</button>
      <BottomSheet open={isOpen} title="Whose ghost?" onClose={() => setOpen(false)}>
        <div className="-mx-1 rounded-box bg-paper p-2 text-tarmac">
          <LapRows
            rows={rows}
            isPicked={row => row.id === rival}
            onPick={(row) => {
              chooseRival(track, row.id)
              setOpen(false)
            }}
          />
        </div>
      </BottomSheet>
    </>
  )
}
