import type { OddCard, Save } from '@ld/little-fixing-core'
import { hasFor, oddCardWords } from '@ld/little-fixing-core'
import { inYourBox } from './words'

/** The odd card: a question, and something to press for each thing you could say or hand over. What is not in your box can wait, all week. */
export function OddOne({ save, card, onAnswer }: { save: Save, card: OddCard, onAnswer: (answer: string) => void }) {
  const { title, asks, answers } = oddCardWords[card.id]!
  return (
    <article aria-label={title} className="lf-paper lf-odd">
      <h2 className="text-lg">{title}</h2>
      <p>{asks}</p>
      <p className="text-sm">{card.who}</p>
      <div className="lf-odd-answers">
        {card.answers.map(answer => (
          <button key={answer.id} type="button" className="btn btn-primary" disabled={!hasFor(save, answer)} onClick={() => onAnswer(answer.id)}>
            <span>{answers[answer.id]!.name}</span>
            {answer.takes ? <span className="text-sm">{inYourBox(save, answer.takes.item)}</span> : null}
          </button>
        ))}
      </div>
    </article>
  )
}
