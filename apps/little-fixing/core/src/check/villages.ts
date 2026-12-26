import type { Room, RoomId } from '../places/types'
import type { Village } from '../rules/types'
import type { OtherVillage } from '../rules/villages'
import { rooms } from '../places/rooms'
import { arriving, partsOf, villageOfPerson } from '../rules/villages'
import { isSpot } from '../simulate/walks'
import { partWords } from '../story/parts'
import { idle } from '../story/people'
import { villageStories } from '../story/villages'

/** What a village down the line still needs, in plain words: everything the rules, the maps and the story have to know about it. */

const HOW_MANY = { jobs: 6, side: 3, big: 2 } as const
/** Who has something to say about it at home. */
const AT_HOME = ['Bex', 'Arthur', 'Pat'] as const
/** Fine from the day you arrive, whoever you talk to first. */
const IDLE_LINES = 3

export function checkOtherVillage(village: Village, one: OtherVillage): string[] {
  return [...theJobs(village, one), ...theMaps(one), ...theWalks(one), ...theStory(one)].map(problem => `${one.name}: ${problem}`)
}

function theJobs({ extras }: Village, one: OtherVillage): string[] {
  const listed = partsOf(one)
  const written = extras.filter(({ set }) => set === one.id)
  return [
    ...(['jobs', 'side', 'big'] as const).filter(list => one[list].length !== HOW_MANY[list]).map(list => `“${list}” in villages.json has ${one[list].length} in it, and it should be ${HOW_MANY[list]}`),
    ...listed.filter(id => !written.some(part => part.id === id)).map(id => `${id} is in villages.json and not in rules/parts/${one.id}.json`),
    ...written.filter(({ id }) => !listed.includes(id)).map(({ id }) => `${id} is in rules/parts/${one.id}.json and in no list in villages.json`),
    ...written.filter(({ area }) => area !== one.id).map(({ id }) => `${id} is mended in ${one.name}, so its area should be “${one.id}”`),
    ...written.filter(({ who }) => villageOfPerson(who)?.id !== one.id).map(({ id, who }) => `${id} is for ${who}, who does not live there`),
    ...written.filter(({ id, findAfter }) => !one.jobs.includes(id) && findAfter).map(({ id }) => `${id} has a “findAfter”, and the story turns on it: somebody has to ask, or you could mend it and never be told why`),
    ...one.people.filter(person => !written.some(({ who }) => who === person)).map(person => `${person} has nothing to ask for`),
  ]
}

function theMaps(one: OtherVillage): string[] {
  const missing = one.rooms.filter(id => !(id in rooms))
  if (missing.length > 0)
    return missing.map(id => `there is no map of ${id} in places/villages`)
  const maps = one.rooms.map(id => rooms[id as RoomId])
  const outside = maps[0]!
  const uses = (kind: string) => outside.things.some(({ use }) => use.kind === kind)
  return [
    ...outside.id === one.id && outside.outside ? [] : [`the first of its rooms should be outdoors, and called ${one.id}`],
    ...maps.filter(({ area }) => area !== one.id).map(({ id }) => `the area of ${id} should be “${one.id}”`),
    ...outside.entrances['off-the-railcar'] ? [] : ['there is nowhere to get off: an entrance called “off-the-railcar”'],
    ...uses('railcar') ? [] : ['there is no railcar to get back on'],
    ...uses('bench') ? [] : ['there is no workbench for the travelling printer'],
    ...!one.gives.stall || uses('stall') ? [] : ['it gives you a stall, and there is no table for it'],
    ...partsOf(one).filter(id => !maps.some(({ things }) => things.some(({ use }) => use.kind === 'part' && use.part === id))).map(id => `${id} is not on any of its maps`),
    ...partsOf(one).filter(id => !maps.some(({ spots }) => spots[`by-${id}`])).map(id => `nobody has anywhere to stand to watch ${id} go in: a spot called “by-${id}”`),
    ...partsOf(one).filter(id => maps.some(room => isHidden(room, id))).map(id => `whoever stands at “by-${id}” is in front of it, and you would only ever get to talk to them`),
  ]
}

/** Somebody covers the tile they are on and the one behind their head, and a tap there is a word with them. */
function isHidden({ things, spots }: Room, id: string): boolean {
  const thing = things.find(({ use }) => use.kind === 'part' && use.part === id)
  const who = spots[`by-${id}`]?.at
  if (!thing || !who)
    return false
  return [...thing.at, ...thing.tap ?? []].every(({ x, y }) => x === who.x && (y === who.y || y === who.y - 1))
}

/** The robots walk by a rough table of how far everything is, and not by the maps. */
function theWalks(one: OtherVillage): string[] {
  const wanted = [`halt-${one.id}`, `bench-${one.id}`, ...one.gives.stall ? [`stall-${one.id}`] : [], ...partsOf(one).map(id => `part-${id}`)]
  return wanted.filter(spot => !isSpot(one.id, spot)).map(spot => `simulate/distances.json does not say where ${spot} is`)
}

function theStory(one: OtherVillage): string[] {
  const story = villageStories[one.id]
  if (!story)
    return ['there are no words for it in story/villages']
  const { scenes, atHome, finale } = story
  const castOf = scenes.flatMap(({ id, rooms: where = [], cast = [] }) => cast.map((who, place) => ({ who, spot: place === 0 ? `scene-${id}` : `scene-${id}-${place + 1}`, room: where[0] })))
  return [
    ...partsOf(one).filter(id => !partWords[id]).map(id => `nobody has written the words for ${id}`),
    ...one.people.filter(person => (idle[person] ?? []).length < IDLE_LINES).map(person => `${person} needs at least ${IDLE_LINES} things to say when nothing is wrong`),
    ...AT_HOME.filter(who => !atHome[who]?.length).map(who => `${who} has nothing to say about it at home`),
    ...scenes[0]?.id === arriving(one.id) ? [] : [`the first scene should be the one as you get off, “${arriving(one.id)}”`],
    ...scenes.some(({ opens }) => opens?.kind === 'finale' && opens.village === one.id) && finale.length > 0 ? [] : ['there is no last scene, with everybody in it'],
    ...scenes.filter(({ id, cast, leads }) => cast && !leads && id !== arriving(one.id)).map(({ id }) => `you could go home without “${id}”, and never know: it needs a “leads” to say that they are waiting`),
    ...castOf.filter(({ spot, room }) => room && !rooms[room]?.spots[spot]).map(({ who, spot, room }) => `${who} has nowhere to stand in ${room}: a spot called “${spot}”`),
  ]
}
