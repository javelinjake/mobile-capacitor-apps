import type { CompareRow } from '@ld/mobile-ui'
import type { RevealCell, RevealResponse } from '@ld/undisclosed-fee-core'
import { CompareGrid } from '@ld/mobile-ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { Link } from 'react-router'
import { bandTone } from '../../../lib/game/band-tone'
import { StoryCards } from './StoryCards'

const KEY = [
  { label: 'Bargain or better', className: 'bg-primary' },
  { label: 'Solid', className: 'bg-base-200 shadow-[inset_0_0_0_1px_var(--color-base-content)]' },
  { label: 'Big money', className: 'bg-base-200 opacity-60' },
  { label: 'Panic', className: 'bg-error' },
]

/** What the cell colours mean, cheapest first, and the outline. */
function GridKey() {
  return (
    <ul aria-label="Colour key" className="flex flex-wrap gap-x-3 gap-y-1 pt-2 text-xs text-base-content/70">
      {KEY.map(item => (
        <li key={item.label} className="ld-label flex items-center gap-1">
          <span aria-hidden="true" className={`inline-block size-3 ${item.className}`} />
          {item.label}
        </li>
      ))}
      <li className="ld-label flex items-center gap-1">
        <span aria-hidden="true" className="inline-block size-3 shadow-[inset_0_0_0_2px_var(--color-base-content)]" />
        Cheapest on its own
      </li>
    </ul>
  )
}

/** Up to two reactions and a count of the rest, small enough for a cell's corner. */
function ReactionBadge({ reactions }: { reactions: RevealCell['reactions'] }) {
  if (reactions.length === 0)
    return null
  const shown = [...reactions].sort((a, b) => b.count - a.count).slice(0, 2)
  // Everything beyond the two emojis shown, so "🔥😂+3" is five reactions.
  const rest = reactions.reduce((sum, r) => sum + r.count, 0) - shown.length
  return (
    <span className="inline-flex items-center gap-px rounded-full bg-base-100/85 px-1 py-0.5 text-xs text-base-content">
      {shown.map(r => <span key={r.emoji} className={r.mine ? 'rounded-full ring-1 ring-primary' : ''}>{r.emoji}</span>)}
      {rest > 0 ? <span className="ld-tabular pl-0.5 font-semibold">{`+${rest}`}</span> : null}
    </span>
  )
}

function reactionWords(reactions: RevealCell['reactions']): string {
  if (reactions.length === 0)
    return ''
  return `, reactions ${reactions.map(r => `${r.emoji} ${r.count}`).join(', ')}`
}

export interface Reacting { cell: RevealCell, name: string }

/**
 * One league's answers: who has played, then the stories and the grid, or the locked note until the player has played.
 * `past` is a closed day opened from Past days: the same grid, with nothing said about "today".
 */
export function RevealBody({ data, past = false, onReact, onAnswers }: { data: RevealResponse, past?: boolean, onReact: (reacting: Reacting) => void, onAnswers: (index: number) => void }) {
  const played = data.members.filter(m => m.finished).length
  const members = [...data.members].sort((a, b) => Number(b.isMe) - Number(a.isMe))
  const rows: CompareRow[] = data.questions.map((question) => {
    // The row's cheapest valid answer is outlined, when one answer is cheaper than every other: the one to beat.
    const fees = members.flatMap(m => (question.cells[m.userId] && !question.cells[m.userId]!.panic ? [question.cells[m.userId]!.fee] : []))
    const lowest = Math.min(...fees)
    const best = fees.length > 1 && fees.filter(fee => fee === lowest).length === 1 ? lowest : null
    return {
      id: String(question.index),
      label: <button type="button" data-press className="ld-label min-h-11 underline decoration-dotted" onClick={() => onAnswers(question.index)}>{`Q${question.index + 1}`}</button>,
      cells: Object.fromEntries(members.map((member) => {
        const cell = question.cells[member.userId]
        if (!cell)
          return [member.userId, { title: '', locked: true }]
        return [member.userId, {
          // A miss shows its tag ("Flop", "Fax late"); the joke is in the reaction sheet.
          title: <span className="ld-display">{cell.panic ? (cell.miss?.tag ?? 'Panic') : cell.name}</span>,
          value: <span className="ld-display">{formatFee(cell.fee)}</span>,
          badge: <ReactionBadge reactions={cell.reactions} />,
          tone: bandTone(cell.band),
          marked: best !== null && !cell.panic && cell.fee === best,
          onSelect: () => onReact({ cell, name: member.isMe ? 'your' : `${member.name}'s` }),
          selectLabel: `${member.isMe ? 'Your' : `${member.name}'s`} answer to question ${question.index + 1}: ${cell.panic ? `panic buy${cell.panic === 'wrong' ? ` on ${cell.name}` : ''}${cell.miss ? `, ${cell.miss.tag}` : ''}` : cell.name}, ${formatFee(cell.fee)}${reactionWords(cell.reactions)}. React`,
        }]
      })),
    }
  })

  return (
    <>
      <div className="flex items-baseline justify-between px-4">
        <span className="ld-display text-2xl">{data.league.name}</span>
        <span className="ld-label text-sm text-base-content/70">{`${played} of ${data.members.length} played`}</span>
      </div>
      {!data.unlocked
        ? (
            <section className="flex flex-col gap-3 px-4">
              <p className="text-xl">Play today's five to see what your mates signed. Nobody sees answers before they've played.</p>
              <Link to="/play" className="btn btn-primary ld-display min-h-14 text-2xl">Play today's five</Link>
            </section>
          )
        : (
            <>
              <StoryCards cards={data.cards} label={past ? 'That day\'s stories' : undefined} />
              <div className="px-4">
                <CompareGrid
                  caption={past ? 'Everyone\'s answers that day' : 'Everyone\'s answers today'}
                  pinnedColumn={members.find(m => m.isMe)?.userId}
                  rowHeader={<abbr title="Questions" className="no-underline">Qs</abbr>}
                  columns={members.map(m => ({ id: m.userId, label: <span className="ld-label">{m.isMe ? 'You' : m.name}</span> }))}
                  rows={rows}
                  totals={{ label: <span className="ld-label">Spend</span>, cells: Object.fromEntries(members.map(m => [m.userId, m.totalSpend === null ? <span className="ld-label text-sm">{past ? 'Did not play' : 'Yet to play'}</span> : <span className="ld-display text-xl">{formatFee(m.totalSpend)}</span>])) }}
                  // On a closed day an empty cell is a day that member missed; nothing is being kept from anyone.
                  lockedLabel={past ? 'Missed' : 'Locked'}
                />
                <GridKey />
                <p className="pt-1 text-sm text-base-content/70">Tap a question for every valid answer. Tap an answer to react.</p>
              </div>
            </>
          )}
    </>
  )
}
