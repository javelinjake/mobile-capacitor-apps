import type { ContentBundle } from '../src/content'
import { describe, expect, it } from 'vitest'
import { BAND_IDS, parseConfig, STORY_CARD_TYPES, STORY_LINE_IDS } from '../src/config'
import { validateContent } from '../src/content'
import { ANY_ROLE, topicLabel } from '../src/edition'
import { MISS_KINDS } from '../src/misses'
import { storyCards } from '../src/story-cards'
import { EDITIONS } from './all-editions'

describe.each(EDITIONS.map(edition => [edition.id, edition] as const))('the %s edition', (_id, edition) => {
  const config = edition.config

  it('has defaults that pass their own checks', () => {
    expect(parseConfig({}, edition)).toEqual(config)
    expect(config.bands.map(band => band.id)).toEqual([...BAND_IDS])
  })

  it('names its topics and roles once each, and says each role in a sentence', () => {
    const topics = edition.topics.map(topic => topic.id)
    const roles = edition.roles.map(role => role.id)
    expect(topics.length).toBeGreaterThan(0)
    expect(new Set(topics).size).toBe(topics.length)
    expect(new Set(roles).size).toBe(roles.length)
    expect(roles.length).toBeGreaterThan(0)
    for (const role of edition.roles)
      expect(role.singular.trim() && role.plural.trim() && role.label.trim()).toBeTruthy()
    expect(roles).not.toContain(ANY_ROLE)
    expect(topicLabel(edition, topics[0]!)).toBe(edition.topics[0]!.label)
    expect(topicLabel(edition, 'retired-topic')).toBe('retired-topic')
  })

  it('has words for every miss and every story card', () => {
    for (const kind of MISS_KINDS)
      expect(config.misses.copy[kind].lines.length).toBeGreaterThan(0)
    for (const id of STORY_LINE_IDS)
      expect(config.storyCards.copy[id]).toHaveLength(2)
    for (const type of STORY_CARD_TYPES)
      expect(config.storyCards.priority[type]).toBeGreaterThan(0)
  })

  it('leaves no gap unfilled in a story card', () => {
    const signing = (index: number, person: string | null, fee: number, band: 'marquee' | 'free' | 'panic', panic: 'wrong' | 'timeout' | 'skip' | null = null) =>
      ({ index, personId: person, personShort: person, personName: person, fee, band, panic })
    const days = [
      [['A', 40, 'marquee'], ['B', 0, 'free'], [null, config.panicFee, 'panic', 'skip']],
      [['A', 40, 'marquee'], ['C', config.panicFee, 'panic', 'wrong'], ['D', 40, 'marquee']],
      [['A', 40, 'marquee'], ['C', config.panicFee, 'panic', 'wrong'], [null, config.panicFee, 'panic', 'timeout']],
    ] as const
    const finished = days.map((picks, i) => {
      const signings = picks.map(([person, fee, band, panic], index) => signing(index, person, fee, band, panic ?? null))
      return { userId: `u${i}`, name: `Mate ${i}`, totalSpend: signings.reduce((sum, s) => sum + s.fee, 0), signings }
    })
    const wide = { ...config, storyCards: { ...config.storyCards, max: 20 } }
    for (const members of [finished, finished.slice(0, 2), finished.slice(2)]) {
      for (const daysLeft of [0, 1, 3]) {
        const cards = storyCards({ finished: members, questionsPerDay: 3, config: wide, streaks: new Map([[members[0]!.userId, 4]]), weekLeader: { before: null, after: members[0]!.userId, daysLeft } })
        expect(cards.length).toBeGreaterThan(0)
        for (const card of cards)
          expect(card.lines.join(' ')).not.toMatch(/[{}]|undefined|null/)
      }
    }
  })

  it('has every push line', () => {
    for (const [key, line] of Object.entries(edition.copy.push))
      expect(line.trim(), key).not.toBe('')
  })

  it('takes only its own topics and roles in content', () => {
    const role = edition.roles[0]!.id
    const topic = edition.topics[0]!.id
    const people = [{ id: 'a', name: 'Someone Known', aliases: [], kind: role, fame: 50 }]
    const ids = Array.from({ length: config.questionsPerDay }, (_, i) => String(i))
    const question = (id: string) => ({ id, prompt: 'Name a…', topic, answerType: ANY_ROLE, answers: [{ person: 'a', share: 0.4 }] })
    const sound: ContentBundle = { people, questions: ids.map(question), matchdays: [{ slot: 1, questions: ids }] }
    expect(validateContent(sound, edition)).toEqual([])
    const wrong: ContentBundle = {
      ...sound,
      people: [{ ...people[0]!, kind: 'referee' }],
      questions: [{ ...question('0'), topic: 'tiddlywinks', answerType: 'referee' }, ...ids.slice(1).map(question)],
    }
    const problems = validateContent(wrong, edition).join('\n')
    expect(problems).toMatch(/has kind referee/)
    expect(problems).toMatch(/unknown topic tiddlywinks/)
    expect(problems).toMatch(/unknown kind referee/)
  })
})
