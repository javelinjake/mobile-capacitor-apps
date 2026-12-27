import type { BenchResult, SkillId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Bench } from '@/features/bench/skill-page'
import { find, isInTheGame, knackOf, layerDown, measure, plateSettled, printJob, settled, sharedLayerDown, usualWay, village } from '@ld/little-fixing-core'
import { useState } from 'react'
import { SKILL_PAGES } from '@/features/bench/skill-pages'
import { useCalm } from '@/lib/use-calm'

/**
 * Everything done at the bench, on one page: something on the mat, and what to do about it beside it, laid out like
 * measuring. `features/bench/skill-page.ts` says how to add a skill.
 */
export function BenchPanel(props: PageProps<'bench'>) {
  const { part, skill } = props.page
  // One skill can come straight after another, and each begins afresh.
  return isInTheGame(skill) ? <OneSkill key={`${part} ${skill}`} {...props} skill={skill} /> : null
}

function OneSkill({ page: { part: id, at }, skill, shown: { save }, style, play }: PageProps<'bench'> & { skill: keyof typeof SKILL_PAGES & SkillId }) {
  const [start] = useState(() => ({ village, save, part: find(village, id), printer: at?.printer }))
  const isCalm = useCalm()
  const knack = knackOf(start.save, skill)
  const SkillPage = SKILL_PAGES[skill]

  /** With the plastic chosen you have said go, so this was the last thing before the print starts. */
  function startPrint(result: BenchResult | 'lost', isUsual: boolean) {
    const { printer, plastic, bench } = at!
    // The printer's page is under this one. It is finished with as well, unless there is another go to be had.
    if (result !== 'lost')
      play.closePage()
    play.act(before => isUsual
      ? printJob(village, usualWay(village, before, id, skill, printer).save, printer, id, plastic!, bench)
      : layerDown(village, before, printer, id, plastic!, result, bench))
  }

  function finish(result: BenchResult | 'lost', isUsual = false) {
    // On a plate with other things, it goes back to the plate, and that starts it.
    if (at?.isShared && skill === 'layer' && !isUsual)
      return play.act(before => sharedLayerDown(village, before, at.printer, id, at.plastic!, result))
    if (at?.plastic && !at.isShared)
      return startPrint(result, isUsual)
    if (result === 'lost')
      return play.closePage()
    play.act((before) => {
      const after = isUsual ? usualWay(village, before, id, skill, at?.printer) : settled(village, before, id, skill, result, at?.printer)
      return at ? after : { ...after, save: measure(after.save, id) }
    })
  }

  const bench: Bench = {
    start,
    plastic: at?.plastic ?? null,
    save,
    knack,
    isCalm,
    finish,
    finishPlate: plate => play.act(before => plateSettled(village, before, id, plate, at?.printer)),
    usualWay: knack === 'usual' ? () => finish('neat', true) : null,
    // Whatever happens here, what you measured on the way is still measured.
    notNow: () => at ? play.closePage() : play.act(before => ({ save: measure(before, id), says: [] })),
    play,
    style,
  }
  return <SkillPage bench={bench} />
}
