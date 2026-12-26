import type { PageProps } from '@/components/page-props'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { Lines, Words } from '@/features/notebook/Lines'
import { setPage } from '@/features/notebook/set-words'

/** One place out of the notebook’s map: its repairs, its side quests, and what you get when there is nothing left to put right. */
export function SetPanel({ page: { set }, shown: { save, room }, style, play }: PageProps<'set'>) {
  const { title, shut, repairs, repairsDone, repairsToCome, quests, questsDone, questsToCome, gifts, stop } = setPage(save, set, room)
  return (
    <Panel
      title={title}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <button type="button" className={`btn flex-1 ${stop ? 'btn-outline' : 'btn-primary'}`} onClick={play.closePage}>Back to the map</button>
          {stop ? <button type="button" className="btn btn-primary px-4" onClick={() => play.catchTram(stop)}>Ride there</button> : null}
        </>
      )}
    >
      {shut.map(words => <p key={words} className="lf-why">{words}</p>)}
      <section>
        <Heading words="Repairs" done={repairsDone} />
        <Lines label="Repairs" rows={repairs} toCome={repairsToCome} picture={({ id, isRight }) => isRight ? <Icon id={id} times={2} /> : <span className="lf-box" />} />
      </section>
      {quests.length + questsToCome > 0
        ? (
            <section>
              <Heading words="Side quests" done={questsDone} />
              <Lines label="Side quests" rows={quests} toCome={questsToCome} picture={({ isRight }) => <span className="lf-box" data-ticked={isRight || undefined} />} />
            </section>
          )
        : null}
      <section className="flex flex-col gap-2">
        <h2 className="text-xl text-primary">When it’s all put right</h2>
        {gifts.map(({ when, words }, index) => (
          <div key={when ?? index}>
            {when ? <h3 className="text-sm">{when}</h3> : null}
            <Words words={words} />
          </div>
        ))}
      </section>
    </Panel>
  )
}

function Heading({ words, done }: { words: string, done: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-primary">
      <h2 className="text-xl">{words}</h2>
      <span className="text-sm">{done}</span>
    </div>
  )
}
