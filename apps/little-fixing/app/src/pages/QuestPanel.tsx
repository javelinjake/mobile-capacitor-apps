import type { Quest, Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { find, findQuest, giftFor, giftName, pounds, questAnswered, questLeft, questsOffered, questTaken, questWords, stepOf, village } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'

/** A side quest: yes or not now when somebody asks, and later on the two answers. */
export function QuestPanel({ page: { quest: id }, shown: { save }, style, play }: PageProps<'quest'>) {
  const quest = findQuest(village, id)!
  const { name, about } = questWords[id]!
  if (stepOf(save, quest)?.kind === 'choose')
    return <Choice quest={quest} style={style} play={play} />
  // Asked and answered already, and there is nothing to say no to.
  const isAsking = questsOffered(village, save).some(offered => offered.id === id)
  const leave = () => isAsking ? play.act(before => questLeft(village, before, id)) : play.closePage()
  return (
    <Panel
      title={name}
      style={style}
      onClose={leave}
      footer={(
        <>
          <button type="button" className="btn btn-outline px-3" onClick={leave}>Not now</button>
          <button type="button" className="btn btn-primary flex-1" onClick={() => play.act(before => questTaken(village, before, id))}>I’ll have a look</button>
        </>
      )}
    >
      <p className="text-lg">{about}</p>
      <p>{paysWords(save, quest)}</p>
      <p className="text-base-content/80">There’s no hurry, and no harm in not now.</p>
    </Panel>
  )
}

/** Two good answers. Neither is the main one, so A never chooses for you, and going away to think about it is fine. */
function Choice({ quest: { id, who, answers = ['', ''] }, style, play }: { quest: Quest } & Pick<PageProps, 'style' | 'play'>) {
  const { name, steps, answers: words } = questWords[id]!
  const { question } = steps.find(step => step.kind === 'choose')!
  return (
    <Panel
      title={name}
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-outline flex-1" onClick={play.closePage}>Let me think</button>}
    >
      <p className="text-lg">{question}</p>
      <ul className="flex flex-col gap-2" aria-label={`What to tell ${who}`}>
        {answers.map(answer => (
          <li key={answer}>
            <button type="button" className="btn btn-accent h-auto min-h-14 w-full flex-col items-start gap-0 px-3 py-1.5 text-left" onClick={() => play.act(before => questAnswered(village, before, id, answer))}>
              <span>{words[answer]!.label}</span>
              <span className="text-sm font-normal">{words[answer]!.about}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/** "£12 for the work, and a spool of PLA." */
function paysWords(save: Save, quest: Quest): string {
  const pays = quest.steps.reduce((sum, step) => sum + (step.kind === 'make' ? find(village, step.part).pays : 0), 0)
  return `${pounds(pays)} for the work, and ${giftName(giftFor(village, save, quest))}.`
}
