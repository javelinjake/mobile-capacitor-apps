import type { Month } from '../rules/calendar'
import type { PlanTurn } from '../rules/plan-list'
import type { Line } from './types'
import { tell } from './say'

/** What goes on at the village plans once they are up, and what somebody asks you half way through three of them. */

/** Whoever is on the bench or under the roof. `looks` is which of the six in a crowd they are. */
export interface Passer { looks: number, says: string }

export const onTheBench: readonly Passer[] = [
  { looks: 2, says: 'Somebody’s on the bench with a flask and two cups. “In case,” they say. You’re the case.' },
  { looks: 0, says: 'Somebody’s doing a crossword on the bench. “It’s big and wet, three letters,” they say. You both look at it.' },
  { looks: 4, says: 'Somebody’s asleep on the bench, sitting up. There’s a gull beside them, keeping their place.' },
  { looks: 1, says: 'Somebody’s knitting on the bench. It’s got one sleeve. They say that it’s for the sea.' },
  { looks: 5, says: 'Somebody’s eating a sandwich on the bench, very low down, with their back to the gulls.' },
  { looks: 3, says: 'Somebody’s writing a postcard on the bench. “Dear all,” it says. They’ve been stuck there a while.' },
  { looks: 2, says: '“I only sat down to do my shoe up,” they say. That was an hour ago. It’s still undone.' },
  { looks: 0, says: 'Somebody’s drawing the sea. They’ve done the top half. They’re waiting for the rest to keep still.' },
  { looks: 4, says: 'Somebody’s got earphones in. It’s a recording of the sea. It isn’t as good, they say.' },
  { looks: 1, says: 'Somebody’s holding two stones. “Which?” they say. You point. They put both in their pocket.' },
  { looks: 5, says: 'Somebody moves up for you. Nobody says anything. It’s one of the better chats you’ve had.' },
  { looks: 3, says: 'Somebody’s counting boats, out loud. “One,” they say. It’s been one since breakfast.' },
]

/** With nobody on it, you can have it. */
export const youSit: readonly string[] = [
  'You sit down and look at the sea. It doesn’t do anything. It does it very well.',
  'You sit. A boat goes from one end to the other. You feel as though you helped.',
  'You sit on the bench. It doesn’t creak. You listen for quite a while, to be sure.',
  'You sit down. So does a gull. You both act as though you’d thought of it first.',
  'You sit, and count eleven waves. None of them needs anything mended.',
  'You sit down and shut your eyes. When you open them it’s the same sea, a bit further along.',
]

export const underTheRoof: readonly Passer[] = [
  { looks: 1, says: 'Somebody’s under the roof with their hood still up. They haven’t noticed. You don’t say anything.' },
  { looks: 3, says: 'Somebody’s under the roof with a dog. The dog’s outside it. The dog likes weather.' },
  { looks: 5, says: '“I’m not getting the bus,” they say. “I just like the noise it makes on the roof.”' },
  { looks: 0, says: 'Somebody’s under the roof with five wet bags, and one dry loaf, held like a baby.' },
  { looks: 2, says: 'Somebody keeps putting one hand out past the edge of the roof. Still wet. In it comes again.' },
  { looks: 4, says: 'Somebody’s on the phone, under the roof. “No, a ROOF,” they say. “Yes. Over the TOP of me.”' },
  { looks: 1, says: 'Two buses have gone by. “I’ll get the next one,” they say. They’ve got a biscuit on the go.' },
  { looks: 5, says: 'Somebody’s reading the timetable, under the roof. They say that it’s slow, but it picks up on Sundays.' },
]

/** What is up in the raised beds, a month at a time. May is what the plan says anyway. Nobody has to do anything about it. */
export const inTheBeds: Partial<Record<Month, string>> = {
  June: 'Strawberries, in the raised beds, and a sign: “Take one.” Somebody’s underlined “one”, twice.',
  July: 'Onions, standing up very straight. The trowel’s on its string. The slugs have been spoken to.',
  August: 'Beetroot. Everybody’s hands are purple, and nobody will say whose idea it was.',
  September: 'Carrots. One had two legs, so it’s been put back, to see if it grows any more of them.',
  October: 'Two small pumpkins. Fitz comes to look at them after dark. He says that he’s just passing.',
  November: 'Leeks, in both beds. Everything else has gone in to get warm. Leeks don’t notice.',
  December: 'Leeks, with a bit of tinsel on. There’s a robin on the edge, waiting for somebody to dig.',
  January: 'Soil, and four jam jars upside down on it. There’s nothing in them yet. They’re being hopeful.',
  February: 'There’s something green, under one of the jam jars. Nobody’s allowed to breathe on it.',
  March: 'Seedlings, with a lolly stick for each row. The sticks say “peas”, “beans” and “not sure”.',
  April: 'The “not sure” has come up. It’s taller than the beans. Everybody’s still not sure.',
}

/** Something about one of the bigger plans that somebody asks you when it is half built. Either is a good answer. */
export interface TurnWords {
  asks: Line
  question: string
  options: Partial<Record<PlanTurn, { name: string, about: string, done: string }>>
}

export const turnWords: Record<'bandstand' | 'path' | 'small-village', TurnWords> = {
  'bandstand': {
    asks: tell('There’s a note tied to it, from Olwen. “HALF a bandstand! On MY pier! Now, the ROOF! Stripes or stars?”'),
    question: 'What’s to go on the roof?',
    options: {
      stripes: { name: 'Stripes', about: 'Like a deckchair that’s done well for itself.', done: 'The bandstand, in stripes. There’s a tune on Wednesday and Sunday evenings, if it’s dry. Bring a deckchair.' },
      stars: { name: 'Stars', about: 'So that there are always some, whatever the weather.', done: 'The bandstand, with stars on. There’s a tune on Wednesday and Sunday evenings, if it’s dry. The stars stay up.' },
    },
  },
  'path': {
    asks: tell('There’s a note under a stone, from Ida. “It’s got as far as the top. They’ll want to stop. What at?”'),
    question: 'What’s to go by the post?',
    options: {
      seat: { name: 'A flat stone', about: 'For sitting on, until you’ve got your breath back.', done: 'The path goes over the hill, to Fitz’s. The flat stone by the post is warm. Somebody’s only just got up.' },
      bell: { name: 'A bell', about: 'One ring, and Fitz puts the kettle on.', done: 'The path goes over the hill, to Fitz’s. You ring the bell. A long way off, somebody fills a kettle.' },
    },
  },
  'small-village': {
    asks: tell('There’s a peg in the grass, with your hat on, and a note from Wren. “THIS IS YOU. WHERE DO YOU GO.”'),
    question: 'Where’s the tiny you to go?',
    options: {
      step: { name: 'On your own front step', about: 'So that there’s always somebody in.', done: 'The village, up to your ankles. There’s a tiny you on a tiny step, waving. You wave back.' },
      sea: { name: 'Down by the sea', about: 'So that you’ve always got the afternoon off.', done: 'The village, up to your ankles. The tiny you’s down by the sea, with nothing to carry at all.' },
    },
  },
}
