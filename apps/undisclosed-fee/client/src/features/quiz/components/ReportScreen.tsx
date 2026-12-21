import { ScreenContent, SegmentedControl } from '@ld/mobile-ui'
import { InlineAlert, useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { useSummary } from '../../../hooks/use-game'
import { gameApi } from '../../../lib/game/game-api'
import { formatError } from '../../../utils/format-error'

/** "My answer should have counted": a person checks it, and a fee changes only if they accept. */
export function ReportScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { data: summary } = useSummary()
  const [index, setIndex] = useState('0')
  const [typed, setTyped] = useState('')
  const [why, setWhy] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  return (
    <>
      <WindowHeader title="Answer check" onBack={() => navigate(-1)} />
      <ScreenContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (!summary)
              return
            setPending(true)
            gameApi.report({ day: summary.day, index: Number(index), typed, why: why || undefined })
              .then(() => {
                setSent(true)
                toast.push('Sent. A person will check it.', 'success')
              })
              .catch(reason => toast.push(formatError(reason), 'error'))
              .finally(() => setPending(false))
          }}
        >
          <p className="text-xl">Think your answer should have counted? Send it to us and a person will check it.</p>
          <div className="flex flex-col gap-2">
            <span className="ld-label text-sm text-base-content/70">Which question</span>
            <SegmentedControl variant="blocks" label="Which question" value={index} onChange={setIndex} options={['0', '1', '2', '3', '4'].map(value => ({ value, label: `Q${Number(value) + 1}` }))} />
            {summary?.signings[Number(index)] ? <p className="text-base text-base-content/70">{summary.signings[Number(index)]!.prompt}</p> : null}
          </div>
          <label className="flex flex-col gap-2">
            <span className="ld-label text-sm text-base-content/70">What you typed</span>
            <input className="input h-14 w-full border-0 bg-neutral text-xl text-neutral-content" required maxLength={80} placeholder="The name you entered" value={typed} onChange={event => setTyped(event.target.value)} />
          </label>
          <label className="flex flex-col gap-2">
            <span className="ld-label text-sm text-base-content/70">Why it should count (optional)</span>
            <textarea className="textarea min-h-28 w-full border-0 bg-neutral text-lg text-neutral-content" maxLength={500} value={why} onChange={event => setWhy(event.target.value)} />
          </label>
          <InlineAlert>If we accept it, your fee and total are corrected and we'll tell you.</InlineAlert>
          <button type="submit" className="btn btn-primary ld-display min-h-14 text-2xl" disabled={pending || sent || !typed.trim() || !summary}>{sent ? 'Sent for review' : 'Send for review'}</button>
          <button type="button" className="btn btn-outline ld-display min-h-12 text-xl" onClick={() => navigate('/summary')}>Back to my window</button>
        </form>
      </ScreenContent>
    </>
  )
}
