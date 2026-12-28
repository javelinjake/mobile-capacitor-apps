import type { Card, Save } from '../rules/types'
import { hasGotRound } from './when'

/** What is pinned to the notice board on the high street: the ends of people’s cards, and all the other bits of paper. */

/** What it is for, and anything else that needs saying. Only ever add to the end of the list, or a card that is up now changes its mind. */
export const cardEndings: string[] = [
  'For a surprise. Don’t tell Pat.',
  'No hurry. I’ve managed since Easter.',
  'The last lot went to my sister, and so did my sister.',
  'It’s for a bet. I’ll say no more.',
  'I’d like to stop borrowing next door’s.',
  'One’s for spares. They’re all for spares, really.',
  'I’ve told everybody I’ve already got them.',
  'For the raffle. Third prize. Don’t be offended.',
  'The cat had the others. The cat isn’t sorry.',
  'I’ll be the one looking pleased.',
  'For a visitor. They’re coming to see if we’ve got any.',
  'Yes, again.',
  'They’re not for a boat. If anybody asks.',
  'My nephew says you can’t buy them. So.',
  'Somewhere between now and Christmas would be lovely.',
  'I had plenty. Then I lent one.',
  'For the shed. The shed knows.',
  'I’ve drawn a picture on the back, but it’s of a duck.',
  'For somebody who’s been very patient. It’s me.',
  'If I’m out, leave them with whoever’s in.',
  'I counted twice. Then I sat down.',
  'For a wedding. Not mine. Not yet.',
  'It’s a long story, and it ends with a hammer.',
  'I’ve cleared a shelf for them already.',
  'Please. I’ve run out of string.',
  'For next door. They haven’t asked. They sighed.',
  'I’ll pay in coins, and I’ll have counted them.',
  'They were on a list. I’ve lost the list, but not that bit.',
  'For the window sill. It’s looking bare since the marrow.',
  'You’ll know which house. It’s the one without any.',
  'It’s so I can say I’ve got one of yours.',
  'I dropped the others in the harbour. One at a time. Don’t ask.',
  'For a present. I’ve started the wrapping.',
  'My knees would like it noted that it’s for the bottom drawer.',
  'For a friend. A real one. I know how that sounds.',
  'The seagull’s got mine, and I’m not going up there.',
  'I would’ve asked in person, but you looked busy.',
  'It’s only a small emergency.',
  'For after the clocks change. I like to be ready.',
  'Thank you. I’ve said it now, so I don’t forget.',
]

/** Wren is not old enough to have this much, so a card for it has to say where it is coming from. */
const A_LOT_FOR_WREN = 20
export const wrensMoney = [
  'It’s all my birthday money, and next year’s. Mum’s signed for it.',
  'I sold Fitz a frog. It was already his frog. He said it was worth it.',
  'I’ve been saving since I was four. I was going to buy a horse.',
]

export function endingOf({ note, who, pays }: Pick<Card, 'note' | 'who' | 'pays'>): string {
  const endings = who === 'Wren' && pays > A_LOT_FOR_WREN ? wrensMoney : cardEndings
  return endings[note % endings.length]!
}

/** Everything else on it. Two of these are up on any day, and tomorrow it is another two. */
const notices: string[] = [
  'Found: one glove. Wanted: whoever’s got the other glove.',
  'Lost: a good pencil. It knows who it is.',
  'Choir practice, Thursday. Quiet ones especially welcome.',
  'For sale: a drum. Quick sale. Please.',
  'Whoever’s been straightening the signs: thank you, and please stop.',
  'Free to a good home: courgettes. Free to any home: courgettes.',
  'The knitting circle is now a triangle. All welcome.',
  'Would the owner of the pink bicycle come and get it out of the tree.',
  'Lost: my place, in a book about boats. It was getting good.',
  'Beginners’ yoga is off. Joyce has done her back.',
  'Swap: one left wellington, for the other left wellington.',
  'Reminder: the clocks go forward. The clocks on the hill go where they like.',
  'Found: a set of teeth, in the sea. Smiling.',
  'Piano lessons. Bring a piano.',
  'Whoever took the bench from outside the flats, it was wet paint. We’ll know.',
  'Local history talk: “The Year Nothing Happened”. Part four.',
  'Wanted: somebody tall, for a minute.',
  'Dog walker available. Dog wanted.',
  'The seagull is not to be given chips. The seagull has been told.',
  'Lost: one hour, on Tuesday afternoon, somewhere near the bakery.',
  'Quiz night. Last week’s answers are still being looked into.',
  'Marrow update: bigger.',
  'Would whoever is ringing the station and saying “choo” please ring again. Arthur enjoyed it.',
  'This space is saved for Pat.',
  'Things that have stopped squeaking this week: four. Thank you. We know who it was.',
  'Lost: one screw. It was holding something up. We’re about to find out what.',
  'The lost property box is lost. If you find it, put it in the lost property box.',
  'Slow bicycle race, Sunday. Last one home wins. Some of last year’s are still out.',
  'Found: a spring, on the high street. It went past quite fast.',
  'Evening class in knots. Everybody who came last week is still there.',
  'For sale: a printer. The paper kind. It’s jammed. It’s been jammed since 2009.',
  'Wanted: a teapot lid. Any lid. We’re past being fussy.',
  'Swap: a left-handed mug, for the other sort.',
  'Whoever measured the post box, please say how it did.',
  'The jumble sale made £14. The jumble has been put back where it was found.',
  'Free: one ladder. Collect it from the top.',
]
const A_DAY = 2
/** Until the F is back. */
const LOST_AN_F = 'Lost: one F. It’s about as tall as a ladder.'

export function noticesOn(save: Save): string[] {
  const first = (save.day * A_DAY) % notices.length
  const today = notices.slice(first, first + A_DAY)
  return hasGotRound('missing-f')(save) ? today : [LOST_AN_F, ...today.slice(1)]
}
export const allNotices = [LOST_AN_F, ...notices]

/** What is said as you leave things with somebody: the next one each time, for as many cards as you ever see to. */
export function leftWith(who: string, money: string, count: number, cardsDone: number): string {
  const them = count === 1 ? 'it' : 'them'
  const ways = [
    `You leave ${them} with ${who}. ${money}, and the drawing pin back.`,
    `${who}’s out. There’s a flowerpot, and there’s ${money} under the flowerpot.`,
    `“Already?” says ${who}. It’s ${money}, out of a tin marked “Not this tin”.`,
    `You leave ${them} on the step. ${money} comes back out through ${who}’s letterbox.`,
    `${who} has ${money} ready, in an envelope. It says “Whoever comes” on the front.`,
    `${who} looks at ${count === 1 ? 'it' : 'every one of them'}, and nods. ${money}, and a biscuit for the road.`,
  ]
  return ways[cardsDone % ways.length]!
}

export const boardWords = {
  noCards: 'Nobody’s after anything today. It’s a good morning to be a drawing pin.',
  open: 'Anything a card asks for comes out of your box. There’s no hurry.',
}
