import type { RoomId } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Outcome } from './outcome'
import { placeAtTheBigDay } from '../places/big-days'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { isFromAway } from '../rules/away'
import { bigDayToDo } from '../rules/big-day'
import { boxesToLay } from '../rules/boxes'
import { waitingAtHome } from '../rules/house'
import { find } from '../rules/items'
import { ask, asksToday, canGo, fit, hasCracked, isDoingAgain, isForJob, wantsAnother } from '../rules/jobs'
import { questsOffered, questsToMention } from '../rules/quests'
import { doingItAgain } from '../story/bench'
import { livingWithIt } from '../story/big-days'
import { partWords } from '../story/parts'
import { idle } from '../story/people'
import { scenes } from '../story/scenes'
import * as told from '../story/told'
import { kindly } from './bench'
import { saysOfBigDays, stillToHear, talkBigDay } from './big-days'
import { gateTalk } from './book'
import { isNear } from './down-the-line'
import { jobState } from './job-state'
import { partyTalk } from './party'
import { thanksFor } from './plans'
import { lettingItSlip, presentGiven, presentLabel } from './presents'
import { questGiveLabel, questReminders, talkQuest, waitsToHear } from './quests'
import { playScene, sceneWith } from './scenes'
import { hasSomethingSmall, smallTalkLabel, talkSmall } from './small-things'

/** Talking to somebody: a scene that is due, hello at a party, what they are waiting for, what they would like mended, or the weather. */

/** Another of something you mended long ago, which you hand over rather than fit. */
export function handingOver(village: Village, save: Save, who: Who): string | null {
  return save.asked.find(id => find(village, id).who === who && wantsAnother(village, save, id) && save.carrying.some(isForJob(id))) ?? null
}

export function talkLabel(village: Village, save: Save, who: Who): string {
  const gift = handingOver(village, save, who)
  return gift ? `Give ${who} ${partWords[gift]!.carry}` : questGiveLabel(village, save, who) ?? presentLabel(village, save, who) ?? smallTalkLabel(save, who) ?? `Talk to ${who}`
}

const aboutIt = (id: string) => `about-${id}`

/** Whoever it belongs to tells you about something you found for yourself. They would have asked in the same words. */
export function hearAbout(save: Save, id: string): Outcome {
  return { save: { ...save, seen: [...save.seen, aboutIt(id)] }, says: partWords[id]!.asks }
}

export function talkTo(village: Village, save: Save, who: Who): Outcome {
  const gift = handingOver(village, save, who)
  if (gift) {
    const after = fit(village, save, gift, 0)
    return { save: after, says: [{ who, words: told.anotherGiven(save.day) }, ...told.paid(who, after.cash - save.cash)] }
  }

  // What A says it will do. If you have something of theirs for a side quest as well, that is what it says first.
  const present = questGiveLabel(village, save, who) ? null : presentGiven(village, save, who)
  if (present)
    return present

  // Something hot goes cold, and an evening is only an evening.
  const small = talkSmall(save, who)
  if (small)
    return small

  const scene = sceneWith(village, save, who)
  if (scene)
    return playScene(village, save, scene)

  const hello = partyTalk(save, who) ?? gateTalk(save, who)
  if (hello)
    return hello

  // Before anything you took on yourself: what they have to ask is news, and that is not.
  const [next] = asksToday(village, save).filter(part => part.who === who)
  if (next)
    return { save: ask(village, save, next.id), says: partWords[next.id]!.asks }

  // What came in a letter is posted here, and is nobody’s in the village.
  const jobs = save.asked.filter(id => find(village, id).who === who && !isFromAway(id))
  const untold = jobs.find(id => save.found.includes(id) && !isDoingAgain(village, save, id) && !save.seen.includes(aboutIt(id)))
  if (untold)
    return hearAbout(save, untold)

  const quest = talkQuest(village, save, who)
  if (quest)
    return quest

  const bigDay = talkBigDay(village, save, who)
  if (bigDay)
    return bigDay

  const thanks = thanksFor(save, who)
  if (thanks)
    return thanks

  const turn = save.day * 5 + Math.floor(save.minute / 7)
  const reminders = [...jobs.map(id => reminder(village, save, id)), ...questReminders(village, save, who)]
  // Standing at a big day, that is what there is to talk about. Anywhere else it is every other time, so it hides nothing.
  const ofTheDay = saysOfBigDays(save, who)
  const isThere = placeAtTheBigDay(save, who, room => canGo(save, rooms[room].area)) !== null
  if (ofTheDay.length > 0 && (isThere || turn % 2 === 0)) {
    const lines = isThere ? [...ofTheDay, ...reminders] : ofTheDay
    return { save, says: [{ who, words: lines[(isThere ? turn : turn / 2) % lines.length]! }] }
  }
  if (reminders.length > 0)
    return { save, says: [{ who, words: reminders[turn % reminders.length]! }] }

  const wish = lettingItSlip(village, save, who)
  if (wish)
    return wish

  const kind = kindly(village, save, who, turn)
  if (kind)
    return { save, says: [{ who, words: kind }] }

  return smallTalk(village, save, who, turn)
}

/** Nobody says a thing again until they have said all the others. Half the time the newest comes first, until you have heard it. */
function smallTalk(village: Village, save: Save, who: Who, turn: number): Outcome {
  const heard = save.heard[who] ?? []
  const lines = [...livingWithIt[who] ?? [], ...idle[who]].map((line, place) => ({ ...line, place })).filter(({ when }) => !when || when(village, save))
  const fresh = lines.filter(({ place }) => !heard.includes(place))
  const newest = lines.at(-1)!
  const longestAgo = heard.map(place => lines.find(line => line.place === place)).find(line => line !== undefined)
  const isNews = turn % 2 === 0 && fresh.includes(newest)
  const { place, says } = isNews ? newest : fresh[Math.floor(turn / 2) % fresh.length] ?? longestAgo!
  return { save: { ...save, heard: { ...save.heard, [who]: [...heard.filter(other => other !== place), place] } }, says: [{ who, words: says }] }
}

function reminder(village: Village, save: Save, id: string): string {
  const { carry, cracked, waiting, measured } = partWords[id]!
  if (isDoingAgain(village, save, id))
    return doingItAgain[save.day % doingItAgain.length]!
  if (wantsAnother(village, save, id))
    return told.anotherPlease(carry, save.day)
  if (hasCracked(village, save, id))
    return cracked
  return jobState(save, id) === 'asked' ? waiting : measured
}

/** Somewhere you could walk to, as the day stands. `here` is the room you are in, and nothing means home: nobody down the line is in reach from there. */
export function isInReach(village: Village, save: Save, who: Who, here: RoomId | null = null): boolean {
  const place = whereIs(village, save, who)
  return place !== null && canGo(save, rooms[place.room].area) && isNear(here, rooms[place.room].area)
}

/** Whoever has something to tell you, something broken, or a side quest you said yes to and have to talk over. */
export function needsYou(village: Village, save: Save): Who[] {
  const waiting = scenes.flatMap(({ with: whom }) => whom && sceneWith(village, save, whom) ? [whom] : [])
  return [...new Set([...waiting, ...asksToday(village, save).map(({ who }) => who), ...waitsToHear(village, save)])]
}

/** All of those, and whoever has a new side quest worth mentioning. The line at the bottom counts these, and the bed gets you up for them. */
export function callsForYou(village: Village, save: Save): Who[] {
  return [...new Set([...needsYou(village, save), ...questsToMention(village, save).map(({ who }) => who)])]
}

/** Everybody, whether or not you have said that it can wait, whoever runs a big day that is waiting for you, whoever has a hot flask for you or the evening free, and anybody with something to say to you at one: they have a little bubble over their head. */
export function wantsYou(village: Village, save: Save): Who[] {
  const others = [bigDayToDo(save)?.setUp.host, hasSomethingSmall(save)].filter(who => who != null)
  return [...new Set([...needsYou(village, save), ...questsOffered(village, save).map(({ who }) => who), ...others, ...stillToHear(village, save)])]
}

/** Somebody has something for you, there is a box to lay out or a plate in the queue, or something at home has gone and you have not been to look, and none of it minds waiting. `here` is the room you are in. */
export function isAnythingWaiting(village: Village, save: Save, here: RoomId | null = null): boolean {
  return save.plates.length > 0 || boxesToLay(save).length > 0 || waitingAtHome(village, save) !== null || wantsYou(village, save).some(who => isInReach(village, save, who, here))
}
