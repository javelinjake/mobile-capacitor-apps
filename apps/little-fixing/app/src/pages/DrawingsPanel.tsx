import type { Design } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { presentPutBack, presentTaken, village, yourDesigns } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { aboutIt, armWords, drawingsWords, given, letSlip, lookWords, madeOf, takesAndSells, whereItIs } from '@/features/drawings/words'
import { portraitUrl } from '@/world/art/people'

/** Your drawings: things nobody needs, to print for the stall or to give away. One out of the box goes under your arm from here. */
export function DrawingsPanel({ shown: { save }, style, play }: PageProps<'drawings'>) {
  const [chosen, choose] = useState<Design | null>(null)
  const { underArm } = save.giving
  if (chosen)
    return <OneDrawing save={save} design={chosen} style={style} play={play} onBack={() => choose(null)} />

  const slips = letSlip(save)
  const presents = given(save)
  return (
    <Panel
      key="all"
      title="Your drawings"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Back to the notebook</button>}
    >
      <p>{drawingsWords(save)}</p>
      {underArm
        ? (
            <section aria-label="Under your arm" className="lf-under-arm">
              <Icon id={underArm} />
              <p className="min-w-0 flex-1">
                <span className="block text-lg">{armWords(underArm)}</span>
                <span className="block text-sm">Under your arm. Find whoever it’s for.</span>
              </p>
              <button type="button" className="btn btn-outline shrink-0 px-3" onClick={() => play.act(presentPutBack, true)}>Put it back</button>
            </section>
          )
        : null}
      <ul aria-label="Drawings" className="flex flex-col gap-1.5">
        {yourDesigns(village, save).map(design => (
          <li key={design.id}>
            <button type="button" className="lf-wanted" onClick={() => choose(design)}>
              <Icon id={design.id} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg">{design.name}</span>
                <span className="block text-sm">{whereItIs(save, design)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {slips.length > 0 ? <People title="What people let slip" rows={slips.map(({ who, words }) => ({ who, words: `“${words}”` }))} /> : null}
      {presents.length > 0 ? <People title="Presents you’ve given" rows={presents} /> : null}
    </Panel>
  )
}

function People({ title, rows }: { title: string, rows: { who: Parameters<typeof portraitUrl>[0], words: string }[] }) {
  return (
    <section>
      <h2 className="text-xl text-primary">{title}</h2>
      <ul>
        {rows.map(({ who, words }) => (
          <li key={who} className="lf-row">
            <span className="lf-face"><img src={portraitUrl(who)} alt="" width={42} height={54} /></span>
            <div className="min-w-0">
              <h3 className="text-lg">{who}</h3>
              <p className="text-sm">{words}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

type OneProps = Pick<PageProps<'drawings'>, 'style' | 'play'> & { save: PageProps['shown']['save'], design: Design, onBack: () => void }

/** One of them: what it is, how many there are, and one to take with you. */
function OneDrawing({ save, design, style, play, onBack }: OneProps) {
  const made = madeOf(save, design.id)
  const [wanted, setWanted] = useState<string | null>(null)
  const key = wanted !== null && made.includes(wanted) ? wanted : made[0] ?? null

  function take() {
    if (key === null)
      return
    play.act(before => presentTaken(village, before, key), true)
    onBack()
  }

  return (
    <Panel
      key={design.id}
      title={design.name}
      style={style}
      onClose={onBack}
      footer={(
        <>
          <button type="button" className={`btn btn-outline ${key ? 'px-3' : 'flex-1'}`} onClick={onBack}>Back</button>
          {key ? <button type="button" className="btn btn-primary flex-1 px-1" onClick={take}>Take one to give</button> : null}
        </>
      )}
    >
      <div className="lf-drawing"><Icon id={key ?? design.id} times={6} /></div>
      <p className="text-lg">{aboutIt(save, design)}</p>
      <p>{takesAndSells(save, design)}</p>
      {made.length > 0
        ? (
            <section>
              <h2 className="text-xl text-primary">In the box</h2>
              <ul aria-label="Which one to take" className="flex flex-wrap gap-1.5">
                {made.map(one => (
                  <li key={one}>
                    <button type="button" className="lf-choice px-3!" aria-pressed={one === key} onClick={() => setWanted(one)}>{lookWords(save, one)}</button>
                  </li>
                ))}
              </ul>
            </section>
          )
        : <p className="text-primary">None in the box. Any printer of yours can make one, whenever you like.</p>}
    </Panel>
  )
}
