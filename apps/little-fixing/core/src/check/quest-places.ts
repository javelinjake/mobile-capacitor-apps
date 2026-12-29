import type { Room } from '../places/types'
import type { Save, Village } from '../rules/types'
import { beside, isFree, isThere } from '../places/looking'
import { rooms } from '../places/rooms'
import { newSave } from '../rules/save'
import { waysFrom } from '../rules/walk'
import { questWords } from '../story/quests'

/** Whether everything a side quest puts on a map can be got to, and leaves room for everything else. */

/** Everything mended, and this far into every quest at once, with the same one of the two answers for all of them. That is more than there could ever be. */
export function everyQuestAt(village: Village, step: number, answer: 0 | 1): Save {
  const quests = village.quests.list.map(({ id, steps, answers }): [string, Save['quests'][string]] => {
    const done = Math.min(step, steps.length)
    const hasChosen = answers !== undefined && steps.slice(0, done).some(({ kind }) => kind === 'choose')
    return [id, { step: done, day: 80, ...(hasChosen ? { answer: answers[answer] } : {}) }]
  })
  const fitted = village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])
  return { ...newSave(0), day: 90, open: village.areas.map(({ id }) => id), hasTicket: true, place: 'works-3', fitted: Object.fromEntries(fitted), quests: Object.fromEntries(quests) }
}

/** What is wrong with one map like this, in plain words, each with the name of whatever it is wrong with. */
export function cutOff(room: Room, save: Save): { name: string, problem: string }[] {
  const [first] = Object.values(room.entrances)
  const ways = waysFrom(room, tile => isFree(room, save, tile, []), first!.at)
  const canReach = (at: readonly { x: number, y: number }[]) => beside(ways, at) !== null
  const where = room.name.toLowerCase()
  return [
    ...room.things.filter(thing => isThere(save, thing) && !canReach(thing.at)).map(({ id }) => ({ name: id, problem: `nobody can get to “${id}” in ${where}` })),
    ...room.doors.filter(({ at }) => !canReach(at)).map(({ name }) => ({ name, problem: `the way from ${where} to ${name.toLowerCase()} is blocked` })),
    ...Object.entries(room.spots).filter(([, { at }]) => !isFree(room, save, at, [])).map(([name]) => ({ name, problem: `“${name}” in ${where} is where somebody stands, and there is something on it` })),
  ]
}

/** Every step of every quest, either way, in every room that one of them puts something in. */
export function checkQuestPlaces(village: Village): string[] {
  const { list } = village.quests
  const where = [...new Set(list.flatMap(({ things }) => things.map(({ room }) => room)))].flatMap(id => id in rooms ? [rooms[id as Room['id']]] : [])
  const steps = Array.from({ length: Math.max(0, ...list.map(quest => quest.steps.length)) }, (_, index) => index + 1)
  const found = steps.flatMap(step => ([0, 1] as const).flatMap((answer) => {
    const save = everyQuestAt(village, step, answer)
    return where.flatMap(room => cutOff(room, save))
  }))
  const whose = (name: string) => list.find(({ things, stands }) => things.some(({ id }) => id === name) || Object.keys(stands).some(part => name === `by-${part}`))
  return [...new Set(found.map(({ name, problem }) => {
    const quest = whose(name)
    return `${quest ? questWords[quest.id]?.name ?? quest.id : 'Side quests'}: ${problem}`
  }))]
}
