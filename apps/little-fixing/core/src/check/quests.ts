import type { Quest, QuestThing, Reward, Step } from '../rules/quests'
import type { Part, Village } from '../rules/types'
import type { QuestWords } from '../story/quests'
import type { Reach } from './reach'
import { rooms } from '../places/rooms'
import { monthOf } from '../rules/calendar'
import { find } from '../rules/items'
import { theirs } from '../story/big-days/longest-night'
import { questWords } from '../story/quests'
import { scenes } from '../story/scenes'

/**
 * Whether every side quest can be done, whichever way you answer, and says something at every step. The next one anybody
 * writes is two bits of data and a file of words, so this is what tells them which bit they have left out.
 */
export function checkQuests(village: Village, reached: Reach, words: Record<string, QuestWords> = questWords): string[] {
  const { list } = village.quests
  const made = new Set(list.flatMap(({ steps }) => steps.flatMap(step => step.kind === 'make' ? [step.part] : [])))
  return [
    ...checkFair(village),
    ...list.flatMap((quest) => {
      const said = words[quest.id]
      const problems = said
        ? [...checkSteps(quest, said), ...checkAnswers(quest, said), ...checkThings(quest), ...checkWaits(village, quest, reached), ...checkParts(village, quest), ...checkGift(village, quest.gives), ...checkRemembered(quest)]
        : ['has no words']
      return problems.map(problem => `${said?.name ?? quest.id}: ${problem}`)
    }),
    ...Object.keys(words).filter(id => !list.some(quest => quest.id === id)).map(id => `${words[id]!.name}: has words, and is not in quests.json`),
    ...village.extras.filter(({ id, comesFrom }) => comesFrom === 'quest' && !made.has(id)).map(({ name }) => `${name}: comes from a quest, and none of them makes it`),
  ]
}

const nameOf = (step: { kind: string, part?: string }) => step.part ? `${step.kind} ${step.part}` : step.kind
const wanted = (step: Step) => step.kind === 'make' ? step.part : 'at' in step ? step.at : step.kind

/** The asking is the first step, and its words are the quest’s own. After that they go in pairs. */
function checkSteps({ steps }: Quest, words: QuestWords): string[] {
  const [first, ...rest] = steps
  const problems = first?.kind === 'hear' ? [] : ['has to start with somebody asking']
  if (rest.length !== words.steps.length)
    return [...problems, `has ${rest.length} steps after the asking, and words for ${words.steps.length}`]
  return [...problems, ...rest.flatMap((step, index) => {
    const said = words.steps[index]!
    const isSame = step.kind === said.kind && (step.kind !== 'make' || said.kind !== 'make' || step.part === said.part)
    return isSame ? [] : [`step ${index + 2} is “${nameOf(step)}”, and its words are for “${nameOf(said)}”`]
  })]
}

function checkAnswers({ steps, answers: both, takenAwayBy }: Quest, words: QuestWords): string[] {
  const answers: string[] = both ?? []
  const choices = steps.filter(({ kind }) => kind === 'choose').length
  return [
    ...choices === 1 && new Set(answers).size === 2 ? [] : ['has to have one choice in it, with two answers'],
    ...answers.filter(answer => !words.answers[answer]).map(answer => `has no words for the answer “${answer}”`),
    ...Object.keys(words.answers).filter(answer => !answers.includes(answer)).map(answer => `has words for “${answer}”, which nobody can answer`),
    ...(takenAwayBy ?? []).filter(answer => !answers.includes(answer)).map(answer => `what you make is taken away by “${answer}”, which nobody can answer`),
  ]
}

/** Every answer you could have given by a step: none before the choice, and after it either. */
function answersBy({ steps, answers }: Quest, step: number): (string | undefined)[] {
  return steps.slice(0, step).some(({ kind }) => kind === 'choose') ? [...answers ?? []] : [undefined]
}

function isThere(quest: Quest, { from = 1, until = quest.steps.length, answer }: QuestThing, step: number, given: string | undefined): boolean {
  return step >= from && step <= until && (answer === undefined || answer === given)
}

/** Whatever a step sends you to is on its map by then, whichever way you answered. */
function checkThings(quest: Quest): string[] {
  const { steps, things, stands } = quest
  const missing = steps.flatMap((step, index) => {
    const isIt = ({ id, part }: QuestThing) => step.kind === 'make' ? part === step.part : 'at' in step && id === step.at
    if (step.kind !== 'make' && !('at' in step))
      return []
    return answersBy(quest, index).some(answer => !things.some(thing => isIt(thing) && isThere(quest, thing, index, answer))) ? [`step ${index + 1}, “${wanted(step)}”, is nowhere on the maps by then`] : []
  })
  return [
    ...missing,
    ...things.filter(({ room }) => !(room in rooms)).map(({ id, room }) => `“${id}” is in “${room}”, which is not a room`),
    ...steps.flatMap(step => step.kind === 'make' && !stands[step.part] ? [`nobody has anywhere to stand to watch ${step.part} go in`] : []),
  ]
}

/** Nothing it waits for is missing, and its day can come. */
function checkWaits(village: Village, { from, month, needs = [], seen = [], steps }: Quest, { parts, areas }: Reach): string[] {
  const made = steps.flatMap(step => step.kind === 'make' && village.extras.some(({ id }) => id === step.part) ? [find(village, step.part)] : [])
  return [
    ...needs.filter(id => !parts.has(id)).map(id => `waits for “${id}”, which can never be mended`),
    ...seen.filter(id => !scenes.some(scene => scene.id === id)).map(id => `waits for “${id}”, which is not a scene`),
    ...month && monthOf(from) !== month ? [`starts on day ${from}, which is in ${monthOf(from)} and not in ${month}`] : [],
    ...made.flatMap(({ area, askAt = area }) => [area, askAt]).filter(area => !areas.has(area)).map(area => `is in “${area}”, where nobody can get to`),
  ]
}

/** It belongs to the place where what you make for it goes, and everybody in this village wants something made. */
function checkParts(village: Village, { who, steps }: Quest): string[] {
  if (!steps.some(({ kind }) => kind === 'make'))
    return ['has you make nothing, so it belongs to no place and is never counted']
  return steps.flatMap((step) => {
    if (step.kind !== 'make')
      return []
    const part = village.extras.find(({ id }) => id === step.part)
    if (!part)
      return [`makes “${step.part}”, which is not a part`]
    return [
      ...part.comesFrom === 'quest' && part.set === 'quests' ? [] : [`${part.name} should say it comes from a quest`],
      ...part.who === who ? [] : [`${part.name} is for ${part.who}, and it was ${who} who asked`],
      ...part.big ? [`${part.name} needs a large printer, which not everybody has`] : [],
      ...checkSkills(part).map(problem => `${part.name} ${problem}`),
    ]
  })
}

/** A skill and the fact it goes by come together. */
function checkSkills({ skills = [], fit, way, shape, gears, plate }: Part): string[] {
  const facts = { fit, way, shape, gears, plate }
  const asked: readonly string[] = skills
  return Object.entries(facts).filter(([skill, fact]) => asked.includes(skill) !== (fact !== undefined)).map(([skill, fact]) => fact === undefined ? `asks for the skill “${skill}”, and does not say how` : `says how for “${skill}”, and does not ask for the skill`)
}

/** On the Longest Night everybody has one thing to say about your year, and how a side quest ended is one of them, whichever way that was. */
function checkRemembered({ id, answers: both }: Quest): string[] {
  const answers: string[] = both ?? []
  return answers.filter(answer => !Object.values(theirs).some(words => words?.chose[id]?.[answer])).map(answer => `nobody brings up the answer “${answer}” on the Longest Night: that goes under “chose” for one of them, in story/big-days/longest-night-people.ts`)
}

/** What it comes to in the shops: what each part pays, and the present. */
function worthOf(village: Village, { steps, gives }: Quest): number {
  const { present, stamp } = village.quests.worth
  const pays = steps.flatMap(step => step.kind === 'make' ? village.extras.filter(({ id }) => id === step.part) : []).reduce((sum, part) => sum + part.pays, 0)
  if ('spool' in gives)
    return pays + (village.plastics.find(({ id }) => id === gives.spool)?.costs ?? 0)
  return pays + ('stamps' in gives ? gives.stamps * stamp : present)
}

/** They climb a little from the first to the last, in the order they come up, so nobody feels they were done for one. */
function checkFair(village: Village): string[] {
  const { list, worth: { apart, most } } = village.quests
  const inOrder = [...list].sort((one, other) => one.from - other.from || one.id.localeCompare(other.id)).map(quest => ({ quest, comesTo: worthOf(village, quest) }))
  return inOrder.flatMap(({ quest, comesTo }, index) => {
    const before = inOrder[index - 1]
    const name = questWords[quest.id]?.name ?? quest.id
    if (comesTo >= most)
      return [`${name}: comes to £${comesTo} with the present, and none of them should come to £${most}`]
    return before && Math.abs(comesTo - before.comesTo) > apart ? [`${name}: comes to £${comesTo} with the present, and “${questWords[before.quest.id]?.name ?? before.quest.id}” before it comes to £${before.comesTo}. Keep it within £${apart}`] : []
  })
}

/** The colour called Beach only ever comes from your own bottle tops. */
function checkGift(village: Village, gift: Reward): string[] {
  if ('finish' in gift)
    return gift.finish === 'beach' ? ['gives a spool of Beach, which is only ever your own'] : []
  if ('design' in gift)
    return village.designs.some(({ id }) => id === gift.design) ? [] : [`gives the design “${gift.design}”, which has no name`]
  if ('spool' in gift)
    return village.plastics.some(({ id }) => id === gift.spool) ? [] : [`gives a spool of “${gift.spool}”, which nobody sells`]
  return gift.stamps > 0 ? [] : ['gives no stamps at all']
}
