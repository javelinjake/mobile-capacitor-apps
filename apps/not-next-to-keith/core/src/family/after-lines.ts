import type { Feature, Person, Seating, Wedding } from '../types'
import { createRng } from '@ld/utils/random/rng'
import { isNear, seatsBetween } from '../rules/neighbours'

/** Where the speaker has to have ended up for a line to make sense. Every part given has to be true. */
export interface Scene {
  /** Sitting beside all of these people. Two names means sitting between them. */
  nextTo?: readonly Person[]
  opposite?: Person
  near?: Feature
  /** The speaker is one of today's couple: married to this person, or to anybody. */
  married?: Person | 'anybody'
}

export interface AfterLine {
  /** Who says it. 'newlywed' is anyone at this table who was in the couple last time. */
  by: Person | 'newlywed'
  says: string
  when?: Scene
}

/** One line from the family after each wedding, picked by who ended up next to whom. */
export const AFTER_LINES: readonly AfterLine[] = [
  // Nan
  { by: 'nan', says: 'I’ll sit between them. I’ve done it since 2009.', when: { nextTo: ['keith', 'jean'] } },
  { by: 'nan', says: 'I can see the cake, I can hear Keith. One out of two.', when: { near: 'cake', nextTo: ['keith'] } },
  { by: 'nan', says: 'Lovely view of the cake. I shan’t be moving.', when: { near: 'cake' } },
  { by: 'nan', says: 'Pat’s been no help. Lovely company, though.', when: { nextTo: ['pat'] } },
  { by: 'nan', says: 'Jean’s told me about the marrow again.', when: { nextTo: ['jean'] } },
  { by: 'nan', says: 'I’ve put a napkin in for Tony. He’ll miss the pudding.', when: { nextTo: ['tony'] } },
  { by: 'nan', says: 'That music’s very near, isn’t it?', when: { near: 'speaker' } },
  { by: 'nan', says: 'Everybody’s sitting. I’d call that a good wedding.' },
  { by: 'nan', says: 'I’ve seen worse tables. I’ve run worse tables.' },
  // Keith
  { by: 'keith', says: 'I’ve prepared a few words. Eleven minutes, tops.', when: { near: 'speaker' } },
  { by: 'keith', says: 'I’ll just see if they need a hand in there.', when: { near: 'kitchen' } },
  { by: 'keith', says: 'I’ve been put by the cake. Finally, some trust.', when: { near: 'cake' } },
  { by: 'keith', says: 'By the door again. Handy for greeting people.', when: { near: 'door' } },
  { by: 'keith', says: 'Tony and I are sharing a taxi. He doesn’t know yet.', when: { nextTo: ['tony'] } },
  { by: 'keith', says: 'Pat’s on my side. They nodded.', when: { nextTo: ['pat'] } },
  { by: 'keith', says: 'Jean looked over. I think that was a wave.', when: { opposite: 'jean' } },
  { by: 'keith', says: 'I said to Dev, I was there in 1998. I’d have seen it.', when: { nextTo: ['dev'] } },
  { by: 'keith', says: 'Bev’s let me try the wine. Just the one sniff.', when: { nextTo: ['bev'] } },
  { by: 'keith', says: 'Best seat in the house. I always say that.' },
  { by: 'keith', says: 'Nobody’s said a thing about where I’m sitting. Result.' },
  // Jean
  { by: 'jean', says: 'I can’t hear him from here. Perfect.', when: { opposite: 'keith' } },
  { by: 'jean', says: 'Nan’s in the way of him. Nan’s wonderful.', when: { nextTo: ['nan'] } },
  { by: 'jean', says: 'Pat agrees with me about the caravan. I think.', when: { nextTo: ['pat'] } },
  { by: 'jean', says: 'By the door. If he starts a toast, I’m off.', when: { near: 'door' } },
  { by: 'jean', says: 'Have you seen the size of that marrow on the buffet?', when: { near: 'kitchen' } },
  { by: 'jean', says: 'I’ve not looked at him once. I’ve counted.' },
  // Mo and Dev
  { by: 'mo', says: 'He can’t look me in the eye. Straight across, and nothing.', when: { opposite: 'dev' } },
  { by: 'mo', says: 'I’ve got the speech, the rings and the good chair.', when: { near: 'speaker' } },
  { by: 'mo', says: 'Keith says he remembers 1998. He was asleep.', when: { nextTo: ['keith'] } },
  { by: 'mo', says: 'Best man again. I keep the suit by the door now.' },
  { by: 'dev', says: 'I didn’t move it. I’ve been saying so since 1998.', when: { opposite: 'mo' } },
  { by: 'dev', says: 'I’ve got the hat on one side. I’ve seen nothing.', when: { nextTo: ['sofia'] } },
  { by: 'dev', says: 'By the speaker, so I can’t hear Mo. Thank you.', when: { near: 'speaker' } },
  { by: 'dev', says: 'It was a green piece. I’m only saying.' },
  // Sofia
  { by: 'sofia', says: 'Plenty of room for the hat. Somebody thought about this.' },
  { by: 'sofia', says: 'Nobody’s sat behind me. I did check.', when: { near: 'door' } },
  { by: 'sofia', says: 'The hat and the cake are in all the photos.', when: { near: 'cake' } },
  { by: 'sofia', says: 'Dev’s holding the hat. He’s one of the good ones.', when: { nextTo: ['dev'] } },
  // Ray and Bev
  { by: 'ray', says: 'Straight across from Bev. We’re being very grown up.', when: { opposite: 'bev' } },
  { by: 'ray', says: 'It’s my weekend with the air fryer. I’ll be going at ten.', when: { near: 'door' } },
  { by: 'ray', says: 'The chips here aren’t as good as mine.', when: { near: 'kitchen' } },
  { by: 'ray', says: 'I’m fine. We’re all fine. Is there bread?' },
  { by: 'bev', says: 'I’ve brought my own. I’ll share it if he doesn’t ask.', when: { opposite: 'ray' } },
  { by: 'bev', says: 'By the music, with my own bottle. I’m set.', when: { near: 'speaker' } },
  { by: 'bev', says: 'Pat knows about the chips. Pat won’t say.', when: { nextTo: ['pat'] } },
  { by: 'bev', says: 'Nobody ask me about kitchen appliances.' },
  // Tony and Pat
  { by: 'tony', says: 'Chair by the door, taxi at ten. Lovely.', when: { near: 'door' } },
  { by: 'tony', says: 'I asked Pat a simple question. That was 2011.', when: { opposite: 'pat' } },
  { by: 'tony', says: 'It’s half past nine. I’m not saying anything.' },
  { by: 'pat', says: 'I’ve got one on each side of me. I’m saying nothing.', when: { nextTo: ['keith', 'jean'] } },
  { by: 'pat', says: 'Jean’s got a point. So has he, mind.', when: { nextTo: ['jean'] } },
  { by: 'pat', says: 'Oh, I can see both sides from here.' },
  // The couples
  { by: 'chloe', says: 'It’s my wedding and I still had to do the seating.', when: { married: 'anybody' } },
  { by: 'chloe', says: 'One table, and we still needed Nan to sort it out.', when: { married: 'marcus' } },
  { by: 'marcus', says: 'My mum asked who Keith was. I said, you’ll see.', when: { married: 'anybody' } },
  { by: 'marcus', says: 'Our wedding was smaller. It was not quieter.' },
  { by: 'priya', says: 'I had a spreadsheet. It had a tab just for Keith.', when: { married: 'anybody' } },
  { by: 'priya', says: 'I’d have put Jean one more along. But it’s lovely.' },
  { by: 'tom', says: 'I said yes twice today. Once to Priya, once to Keith.', when: { married: 'priya' } },
  { by: 'tom', says: 'I think everyone’s right, actually.' },
  // Whoever was married last time you played
  { by: 'newlywed', says: 'We only got back this morning. Who did this table?' },
  { by: 'newlywed', says: 'It’s much nicer when it isn’t your own.' },
  { by: 'newlywed', says: 'We’ve still got some of our cake, if anyone runs out.' },
  { by: 'newlywed', says: 'Our photos came back. Keith’s in all of them.' },
]

function isMarriedTo(wedding: Wedding, speaker: Person, other: Person | 'anybody'): boolean {
  if (!wedding.couple.includes(speaker))
    return false
  return other === 'anybody' || wedding.couple.includes(other)
}

function isTrue(scene: Scene, speaker: Person, seating: Seating, wedding: Wedding): boolean {
  const chair = seating[speaker]
  if (chair === undefined)
    return false
  const gapTo = (other: Person) => {
    const theirs = seating[other]
    return theirs === undefined ? 0 : seatsBetween(chair, theirs, wedding.seats)
  }
  if (scene.nextTo && !scene.nextTo.every(other => gapTo(other) === 1))
    return false
  if (scene.opposite && gapTo(scene.opposite) !== wedding.seats / 2)
    return false
  if (scene.near && !isNear(wedding, chair, scene.near))
    return false
  if (scene.married && !isMarriedTo(wedding, speaker, scene.married))
    return false
  return true
}

/** How particular a line is to this table. The more it says about who sat where, the better it lands. */
function howFitting(line: AfterLine): number {
  if (line.by === 'newlywed')
    return 1
  const scene = line.when
  if (!scene)
    return 0
  // Sitting between two people is the best joke at any table, so it beats everything else.
  const isBetween = (scene.nextTo?.length ?? 0) > 1
  const parts = [scene.nextTo, scene.opposite, scene.near, scene.married].filter(part => part !== undefined)
  return isBetween ? 3 : parts.length
}

export interface SpokenLine { by: Person, says: string }

/**
 * The line for a finished wedding. The best fitting ones are kept, and the wedding's id picks between them, so the same
 * wedding always gets the same line. `lastCouple` is whoever was married the last time you played.
 */
export function lineAfter(wedding: Wedding, lastCouple: readonly Person[] = []): SpokenLine {
  const seating: Seating = Object.fromEntries(wedding.answer.map((person, chair) => [person, chair]))
  const newlywed = wedding.guests.find(person => lastCouple.includes(person))
  const speakerOf = (line: AfterLine) => line.by === 'newlywed' ? newlywed : line.by

  const possible = AFTER_LINES.filter((line) => {
    const speaker = speakerOf(line)
    return speaker !== undefined && isTrue(line.when ?? {}, speaker, seating, wedding)
  })
  const best = Math.max(...possible.map(howFitting))
  const line = createRng(`after:${wedding.id}`).pick(possible.filter(candidate => howFitting(candidate) === best))
  return { by: speakerOf(line)!, says: line.says }
}
