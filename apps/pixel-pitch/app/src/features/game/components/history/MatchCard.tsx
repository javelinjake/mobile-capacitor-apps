import type { MatchReport } from '@ld/pixel-pitch-core'
import { copyText, share } from '@ld/native'
import { milestoneWords } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { COMPETITION_NAME, scoreLine } from './history-words'

/** A deliberate share. Never include private report URLs, internal ids or player input. */
export function MatchCard({ report }: { report: MatchReport }) {
  const toast = useToast()
  const title = `Pixel Pitch · ${COMPETITION_NAME[report.competition]}`
  const score = `${report.ours.name} ${scoreLine(report)} ${report.theirs.name}`
  const honours = report.milestones?.map(item => `★ ${item.name} · ${milestoneWords(item)}`) ?? []
  const text = [title, score, ...honours].join('\n')
  async function send() {
    if (await share({ title, text, dialogTitle: 'Share match result' }) === 'unavailable')
      toast.push(await copyText(text) === 'copied' ? 'Result copied.' : 'Select the text above to copy it.', 'info')
  }
  return (
    <details className="bg-base-100 px-3">
      <summary className="min-h-12 cursor-pointer py-3 font-bold">
        Share result
        {honours.length ? ' and milestones' : ''}
      </summary>
      <div className="mb-3 flex flex-col gap-3 border-2 border-primary bg-raised p-4 text-center">
        <p className="text-sm font-bold text-primary">{title}</p>
        <p className="text-xl font-bold">{score}</p>
        {honours.map(line => <p key={line} className="text-warning">{line}</p>)}
      </div>
      <button type="button" className="btn btn-primary mb-3 min-h-12 w-full" onClick={send}>Share as text</button>
    </details>
  )
}
