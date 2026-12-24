import type { CSSProperties } from 'react'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Panel } from './Panel'

/** The edge of the village so far. */
export function EndPanel({ style, onStay, onAgain }: { style: CSSProperties, onStay: () => void, onAgain: () => void }) {
  const [isAsking, setAsking] = useState(false)
  return (
    <>
      <Panel
        title="You’re out!"
        style={style}
        onClose={onStay}
        footer={(
          <>
            <button type="button" className="btn flex-1" onClick={() => setAsking(true)}>Start again</button>
            <button type="button" className="btn btn-primary flex-1" onClick={onStay}>Stay here</button>
          </>
        )}
      >
        <p>One gate handle, and the gate opens. That’s one part of 60.</p>
        <p>The high street is round this corner. It gets built next.</p>
      </Panel>
      <ConfirmDialog
        open={isAsking}
        title="Start again?"
        body="Back to the first morning, with the gate shut. This one is gone for good."
        confirmLabel="Start again"
        onCancel={() => setAsking(false)}
        onConfirm={onAgain}
      />
    </>
  )
}
