import type { BookShellId, HowFull, NoTopId, RowId } from '../rules/book'
import type { Who } from '../rules/types'
import type { Scene } from './types'
import { EVERYTHING, isEverybodyAtTheGate } from '../rules/book'
import { tell, voice } from './say'

/** Every word about the book: the page, what it gives you, and the morning after the last of it. */

interface RowWords {
  name: string
  /** What there is to be had for finishing it. */
  gives: string
  /** Once it is. */
  full: string
}

export const bookWords: Record<RowId, RowWords> = {
  'repairs': { name: 'Repairs', gives: 'Something on every hook in your room.', full: 'Something on every hook. Nothing rattles.' },
  'neat': { name: 'Neat repairs', gives: 'Every hook in brass.', full: 'Every hook in brass. It looks like a trombone.' },
  'house': { name: 'Your house', gives: 'A shelf, a dry cupboard, and a party.', full: 'Nothing drips. You’ve had a party about it.' },
  'quests': { name: 'Side quests', gives: 'Two drawings, and a village that remembers.', full: 'All of them, and they still bring it up.' },
  'villages': { name: 'Down the line', gives: 'A drawing from each, and something for home.', full: 'All three put right. One of them’s level.' },
  'presents': { name: 'Presents', gives: 'A photograph of everybody, for your wall.', full: 'Everybody’s got theirs. You’ve got everybody.' },
  'designs': { name: 'Drawings', gives: 'Something to make for everybody.', full: 'All of them. Not one is any use. They’re lovely.' },
  'finds': { name: 'Finds', gives: 'A tray with no gaps in it.', full: 'A tray with no gaps in it. The sea’s run out.' },
  'ducks': { name: 'Ducks', gives: 'A full bath, before you get in.', full: 'All the way round the bath. One’s a pigeon.' },
  'big-days': { name: 'Big days', gives: 'A whole year. Each comes round again.', full: 'You’ve been to all of them. They’d like you back.' },
  'postcards': { name: 'Postcards', gives: 'A wall with no wall showing.', full: 'You can’t see the wall. You can see everywhere else.' },
  'printers': { name: 'Printers sent', gives: 'A map with wool all over it, and news.', full: 'There’s one everywhere. Pat’s run out of wool.' },
  'plans': { name: 'Village plans', gives: 'All of it out there, to walk past.', full: 'All built. People have started leaning on them.' },
  'chapters': { name: 'Chapters', gives: 'The whole story, so far.', full: 'All of the story there is, so far.' },
  'small-things': { name: 'January to March', gives: 'Something to do on a dark morning.', full: 'You got everybody through it. It’s nearly light by six.' },
}

/** Where to go for more of a line that is not full: a place, a day or somebody, and never what you will find there. */
export const bookNext = {
  mend: (place: string) => `Try ${place} next.`,
  soon: 'Somebody will ask before long.',
  ticket: 'The rest are past the tram. Len has your ticket.',
  again: 'Any hook that isn’t brass can be done again, from the board in your room.',
  neat: 'Get it right at the bench, and its hook turns brass.',
  home: 'Something at home wants looking at.',
  homeSoon: 'Give it time. Something at home always goes.',
  asking: (who: string) => `${who} is after a word.`,
  underWay: 'You’ve started one. It’s in your notebook.',
  givenWay: 'Something you made is giving way. It comes back to your notebook.',
  quietly: 'People ask when they’ve nothing else on their minds.',
  month: (month: string) => `Somebody will ask in ${month}.`,
  railcar: (village: string) => `The railcar goes to ${village}, from the old station.`,
  moreTrack: 'The railcar doesn’t go to the next one yet.',
  give: 'Stop and talk. People let slip what they’d love.',
  draw: 'You need a drawing first.',
  kerb: 'Take something off the kerb on a Wednesday, and take it to bits.',
  drawings: 'Look at what side quests, the railcar and your own house give you.',
  tide: 'Walk along the beach. The tide brings a few every month.',
  sandbank: 'Mags will row you out to the sandbank.',
  sandbankLater: 'The rest are further out. Put the harbour right, and Mags will row you.',
  ducks: 'There’s a free go at the pond on the pier every day.',
  bigDay: (weekday: string, month: string) => `One you’ve not been to is on a ${weekday}, in ${month}.`,
  post: 'A letter comes on a Monday. Mend what’s in it, and post it at Pat’s.',
  plans: 'They’re on the board in the post office.',
  smallThings: 'There’s something small most days, from January to March.',
  printers: 'Choose somewhere on Pat’s map. Then wait for the post.',
  printersLater: 'The rest haven’t written to you yet. They will.',
  story: 'The story so far says what’s next. It’s under the map.',
} as const

export const BOOK = 'The book'
/** The things there is no end of. */
export const noTopWords: Record<NoTopId, { name: string, why: string }> = {
  letters: { name: 'Letters mended', why: 'People keep writing. You keep writing back.' },
  puzzles: { name: 'Puzzles done', why: 'There’s no such thing as all of them.' },
}
export const blankLines = (count: number): string => count === 1 ? 'One more line is blank. It fills in when its time comes.' : `${count} more lines are blank. They fill in when their time comes.`

/** At the top of the page, however far you have got. */
export const bookSays: Record<HowFull, { title: string, says: readonly string[] }> = {
  'filling': { title: 'Everything so far', says: ['It’s all in here, and none of it’s in a hurry. Anything you miss comes round again.'] },
  'more-now': { title: 'There’s more now.', says: ['You did fill this in. Then the village thought of some more. What it gave you is still yours.'] },
  'come-loose': { title: 'Nearly everything', says: ['You did fill this in. Something’s come loose since. It’ll still be there when you’ve had your tea.'] },
  'full': { title: 'That’s everything. So far.', says: [
    'There’s nothing left to fill in. The village carries on, and these still change:',
  ] },
}

/** When there is nothing left to do, what is still different from one day to the next. */
export const STILL_CHANGES: readonly string[] = [
  'There’s a letter from somewhere else on a Monday.',
  'There’s a new puzzle in the tin every day.',
  'Pat’s got a map, and somebody on it could always use another printer.',
  'The big days come round every year, and never go quite the same way.',
  'The tide leaves something else on the beach, and Dov still wants it sorted.',
]

export const bookShellWords: Record<BookShellId, { name: string, share: string }> = {
  wood: { name: 'Wood', share: 'Nearly a quarter of the book' },
  silk: { name: 'Silk', share: 'A good part of the book' },
  glow: { name: 'Glow', share: 'Most of the book' },
  brass: { name: 'Brass', share: 'All of the book' },
}

const pat = voice('Pat')

export const gateScenes: Scene[] = [
  {
    id: EVERYTHING,
    rooms: ['garden'],
    // Mags is over the lane, so it begins when you are down the path beside Pat, with everybody in sight.
    cast: ['Mags', 'Pat'],
    leads: 'Everybody’s at your garden gate',
    when: (_, save) => isEverybodyAtTheGate(save),
    says: [
      tell('It’s everybody. They’re all down your lane. Nobody knocked. They were waiting for you to get up.'),
      pat('I’ve counted. I did it twice, because I didn’t believe it the first time.'),
      pat('That’s everything.'),
      tell('Nobody says a word. Mags is finding it very hard.'),
      pat('So far.'),
    ],
    opens: { kind: 'book' },
  },
]

/** Who the line at the bottom sends you to say hello to, once Pat has said it. The rest are there for anybody who walks along. */
export const HELLO_FIRST: readonly Who[] = ['Mags', 'Pat', 'Len', 'Wren', 'Bex', 'Merrin']

/** The same, for somebody finding their own way. */
export const SAY_HELLO = 'Everybody’s at your gate. Say hello'

/** One thing each, the first time you talk to them that morning. */
export const atTheGate: Record<Who, string> = {
  'Bex': 'I’ve not made tea. There’s thirty of them. I looked at the kettle, and it looked at me.',
  'Len': 'Not bad. I’ve had a good think about it, and that’s what I’m going with. Not bad.',
  'Pat': 'I used two notebooks. The second one’s mostly ducks.',
  'Wren': 'I went round with a torch, looking for something you’d missed. I looked under the tram. Nothing.',
  'Marta': 'Wren’s been up since five about this. So I’ve been up since five about this. Well done, you.',
  'Dev': 'It’s morning, isn’t it? I thought it looked different. Well done. I’m off to bed.',
  'Mrs Lall': 'One doesn’t clap in the street. One is wearing gloves, however, so nobody will know.',
  'Sunita': 'I’ve brought a flask, love. It’s got nothing wrong with it. I keep checking.',
  'Noor': 'I looked for the form for this. There isn’t one. I’ve had to just be pleased.',
  'Mags': 'WELL DONE! Sorry! Pat said wait! I waited! It was AWFUL! WELL DONE!',
  'Dov': 'I’d offer you something for the lot. I can’t, though. I’ve worked it out, and I haven’t got it.',
  'Kit': 'I’ve left the chips on. This is worth a chip. It’s worth about four.',
  'Fitz': 'I came to see whether it was true. It is. I have nothing to add, and I would like that noted.',
  'Joyce': 'I told the bees, dear. You have to tell them things. They went quiet, and then they went round twice.',
  'Arthur': 'This is an announcement. Everything has arrived. There is nothing further to announce.',
  'Tomasz': 'I got here last night! I wasn’t going to miss it! I had a very nice sleep in your hedge!',
  'Ines': 'I’ve got to the last page of my notebook. You’re on it. I’ll need another notebook.',
  'Olwen': 'EVERYTHING! The whole LOT! I’d have brought the organ, but it won’t go round the corner!',
  'Mr Cole': 'It’s dreadfully bright out here, isn’t it? I wouldn’t have come for anybody else.',
  'Ida': 'I climbed that hill for years looking for something finished. It was down here. Eat something.',
  'Hilda': 'I’LL JUST SAY IT QUIETLY! WELL DONE! Sorry. That was my quiet one. It’s the lane. It’s got an echo.',
  'Cyril': 'You got up at seven exactly. I wasn’t timing it. I was, but only because I was here.',
  'Bea': 'I’m allowed one bang. I’ve been saving it. Are you ready? Bang.',
  'Perpetua': 'I’ve said good morning to your gate. We’re old friends now. It opened for me by itself.',
  'Osk': 'I counted it after Pat did. Four times. It’s everything, all four times. I could cry.',
  'Jory': 'I was, er, going to make a speech. I’ve written it on my hand. It says, er. “Well done.”',
  'Morwenna': 'Look at them all, stood up straight. I hummed the whole way here. I needn’t have, at this end.',
  'Stan': 'We’ve got everybody level. It took an hour. Nobody move. You can move. Nobody else.',
  'Dot': 'I brought the grape. It’s a different grape. I thought you’d like to see it not going anywhere.',
  'Merrin': 'I saw all the lamps go on over here, so I rowed across. I’ve told the light I’ll be late.',
}
