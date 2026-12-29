import { findQuest, questWords, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { openPage } from '../page'
import { readyFor } from '../side-quests'

afterEach(cleanup)

const TABLE = findQuest(village, 'wobbly-table')!
const { name, answers, steps } = questWords['wobbly-table']!
const PAGE = { kind: 'quest', quest: 'wobbly-table' } as const
/** Sunita has just told you about her table. */
const asked = () => openPage(PAGE, { save: readyFor(TABLE) })
/** You have leant on it, and she would like to know what you think. */
const choosing = () => openPage(PAGE, { save: readyFor(TABLE, 2) })
const button = (label: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name: label })
const tell = () => within(screen.getByRole('list', { name: 'What to tell Sunita' }))

describe('the page when somebody asks for a hand', () => {
  it('says what it is about, what it pays, and that there is no hurry', () => {
    // 1. Set up: Sunita has asked, on the first day she can
    asked()

    // 2. Do one thing: read it
    const words = screen.getByRole('dialog', { name }).textContent

    // 3. Check: the money, the present, and no pressing you
    expect(words).toContain(questWords['wobbly-table']!.about)
    expect(words).toMatch(/£\d+ for the work, and a spool of PLA\./)
    expect(words).toContain('There’s no hurry, and no harm in not now.')
  })

  it('starts it when you say yes, with A or a thumb', () => {
    // 1. Set up: the page, long enough to have read it
    const { container, shown } = asked()

    // 2. Do one thing: press the button A presses
    fireEvent.click(mainButton(container, LOOK_FIRST)!)

    // 3. Check: it was the yes, the page has gone, she says so, and it has begun
    expect(shown().page).toBeNull()
    expect(shown().line?.words).toBe(questWords['wobbly-table']!.yes[0]!.words)
    expect(shown().save.quests['wobbly-table']).toEqual({ step: 1, day: TABLE.from })
  })

  it.each<[string, (page: ReturnType<typeof asked>) => void]>([
    ['the button', () => fireEvent.click(button('Not now'))],
    ['B', ({ session }) => session.pressB()],
    ['Back on an Android phone', ({ session }) => void session.goBack()],
    ['Escape', ({ container }) => fireEvent.keyDown(container.querySelector('[role=dialog]')!, { key: 'Escape' })],
  ])('takes not now for an answer, from %s', (_, leave) => {
    // 1. Set up: the page
    const page = asked()

    // 2. Do one thing: leave it
    leave(page)

    // 3. Check: nothing has begun, nobody minds, and they know when to ask again
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.quests['wobbly-table']).toEqual({ step: 0, day: TABLE.from, nos: 1 })
    expect(page.shown().line?.words).toBe(questWords['wobbly-table']!.notNow[0]!.words)
  })
})

/** How many lines some words take, at about so many letters to a line. */
function linesOf(words: string, wide: number): number {
  const lines = ['']
  for (const word of words.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim()
    if (longer.length <= wide)
      lines[lines.length - 1] = longer
    else
      lines.push(word)
  }
  return lines.length
}

describe('the page with a choice on it', () => {
  it('fits a small phone on its side, so both answers can be seen at once', () => {
    // 1. Set up: every choice there is. On 667 by 375 the words have 178 points between them: 32 a line for the name, 26 for the question and 20 for what an answer comes to
    const choices = Object.values(questWords).flatMap(({ name, steps, answers }) => steps.flatMap(step => step.kind === 'choose' ? [{ name, question: step.question, comesTo: Object.values(answers).map(({ about }) => about) }] : []))

    // 2. Do one thing: measure them all
    const tall = choices.map(({ name, question, comesTo }) => ({ name, height: linesOf(name, 24) * 32 + linesOf(question, 32) * 26 + comesTo.reduce((sum, about) => sum + linesOf(about, 36) * 20, 0) }))

    // 3. Check: there is one for every quest, and none of them has to be scrolled
    expect(tall).toHaveLength(village.quests.list.length)
    expect(tall.filter(({ height }) => height > 178)).toEqual([])
  })

  it('asks, and has both answers as buttons with what each comes to', () => {
    // 1. Set up: far enough in to choose
    choosing()

    // 2. Do one thing: read them out, as a screen reader would
    const [first, second] = tell().getAllByRole('button').map(({ textContent }) => textContent)

    // 3. Check: the question, and two answers in full, as big as a thumb
    screen.getByText(steps.flatMap(step => step.kind === 'choose' ? [step.question] : [])[0]!)
    expect([first, second]).toEqual(TABLE.answers!.map(answer => `${answers[answer]!.label}${answers[answer]!.about}`))
    expect(tell().getAllByRole('button').every(({ className }) => className.includes('min-h-14'))).toBe(true)
  })

  it.each([0, 1] as const)('keeps answer %i for good, and she says something nice about it', (which) => {
    // 1. Set up: far enough in to choose
    const { shown } = choosing()
    const answer = TABLE.answers![which]

    // 2. Do one thing: press that one
    fireEvent.click(tell().getAllByRole('button')[which]!)

    // 3. Check: it is in the save, the page has gone, and she is talking about that one
    expect(shown().save.quests['wobbly-table']).toMatchObject({ step: 3, answer })
    expect(shown().page).toBeNull()
    expect(shown().line?.words).toBe(answers[answer]!.says[0]!.words)
  })

  it('never lets A choose for you', () => {
    // 1. Set up: the page, open for a minute
    const { container } = choosing()

    // 2. Do one thing: see what A would press
    const pressed = mainButton(container, 60_000)

    // 3. Check: nothing
    expect(pressed).toBeNull()
  })

  it.each<[string, (page: ReturnType<typeof choosing>) => void]>([
    ['the button', () => fireEvent.click(button('Let me think'))],
    ['B', ({ session }) => session.pressB()],
  ])('lets you think about it, from %s, and is there again when you come back', (_, leave) => {
    // 1. Set up: the page
    const page = choosing()
    const { shown, session } = page
    const before = shown().save.quests

    // 2. Do one thing: go away and think, and come back
    leave(page)
    const away = shown().page
    session.open(PAGE)

    // 3. Check: nothing was decided while you were gone
    expect(away).toBeNull()
    expect(shown().line).toBeNull()
    expect(shown().page).toEqual(PAGE)
    expect(shown().save.quests).toEqual(before)
  })
})
