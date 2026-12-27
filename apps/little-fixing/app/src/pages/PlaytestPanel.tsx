import type { PageProps } from '@/components/page-props'
import type { Stored } from '@/features/playtest/villages'
import type { Kept } from '@/game/kept'
import { dayInWords, pounds } from '@ld/little-fixing-core'
import { SettingsRow } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { goBack, ownVillage, skipTo } from '@/features/playtest/aside'
import { comeTo, headingOf } from '@/features/playtest/come-to'
import { goToTomorrow, POUNDS, putMoneyIn } from '@/features/playtest/helpers'
import { MOMENTS } from '@/features/playtest/moments'
import { MonthButtons } from '@/features/playtest/MonthButtons'
import { byMonth } from '@/features/playtest/months'
import { openStored } from '@/features/playtest/villages'

const TROUBLE = {
  skip: 'Your own village couldn’t be put to one side, so nothing has changed.',
  back: 'Your own village couldn’t be read. It’s still there, and nothing has changed.',
  stale: 'That one doesn’t open with today’s rules. Nothing has changed.',
} as const

/** Skips about the year, for whoever is testing. Only a test build has it. */
export function PlaytestPanel({ shown: { save }, style, play }: PageProps<'playtest'>) {
  /** Undefined until it has been looked for. The rows wait for that, or the first of them would come late and push the rest down under a thumb. */
  const [own, setOwn] = useState<Kept | null | undefined>()
  /** Where they would like to go, until they have said they are sure. */
  const [asked, setAsked] = useState<Stored | 'own' | null>(null)
  const [says, setSays] = useState('')
  const list = useRef<HTMLElement>(null)
  useEffect(() => {
    void ownVillage().then(setOwn, () => setOwn(null))
  }, [])

  // The page goes with the village it was opened in, so only what went wrong is left to say.
  async function go(to: Stored | 'own') {
    setAsked(null)
    if (to === 'own')
      return await goBack().catch(() => false) || setSays(TROUBLE.back)
    const kept = openStored(to)
    if (!kept)
      return setSays(TROUBLE.stale)
    return await skipTo(kept).catch(() => false) || setSays(TROUBLE.skip)
  }

  return (
    <Panel
      title="Playtest"
      beside="Test build only"
      style={style}
      onClose={play.closePage}
      footer={(
        <div className="flex flex-1 flex-col">
          <p role="status" className={says ? 'pb-2' : undefined}>{says}</p>
          <div className="flex gap-2">
            <button type="button" className="btn flex-1" onClick={() => comeTo(list.current)}>Months</button>
            <button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Back</button>
          </div>
        </div>
      )}
    >
      {own === undefined
        ? null
        : (
            <>
              <ul className="lf-rows">
                {own ? <SettingsRow label="Back to my own village" description={`As you left it, on ${dayInWords(own.save.day, own.save.day)}`} onClick={() => setAsked('own')} /> : null}
                <SettingsRow label="Go to tomorrow" description="The rest of today goes by, and you wake up at home" onClick={() => goToTomorrow(play)} />
                <SettingsRow label={`Put £${POUNDS} in the tin`} description={`There’s ${pounds(save.cash)} in it now`} onClick={() => putMoneyIn(play)} />
              </ul>
              <MonthButtons ref={list} />
              {byMonth().map(({ month, stored }) => (
                <section key={month} aria-label={month} className="flex flex-col gap-1">
                  <h2 id={headingOf(month)} tabIndex={-1} className="scroll-mt-3 text-xl text-primary outline-none">{month}</h2>
                  <ul className="lf-rows">
                    {stored.map(one => <SettingsRow key={one.id} label={MOMENTS[one.id].name} description={MOMENTS[one.id].about} onClick={() => setAsked(one)} />)}
                  </ul>
                </section>
              ))}
            </>
          )}
      <ConfirmDialog
        open={asked !== null}
        title={asked === 'own' ? 'Back to your own village?' : asked ? `Skip to “${MOMENTS[asked.id].name}”?` : ''}
        body={asked === 'own' || own
          ? `The one you’re in now is gone for good. Your own is safe${own ? `, as you left it on ${dayInWords(own.save.day, own.save.day)}` : ''}.`
          : `Your village as it is, on ${dayInWords(save.day, save.day)}, is put safely to one side first. “Back to my own village” on this page gives it back.`}
        confirmLabel={asked === 'own' ? 'Go back' : 'Skip to it'}
        onCancel={() => setAsked(null)}
        onConfirm={() => {
          if (asked)
            void go(asked)
        }}
      />
    </Panel>
  )
}
