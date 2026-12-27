import type { AnyClockId, ClockId } from '../../games/clocks-forward'
import type { Who } from '../../rules/types'
import type { Idle } from '../people'
import { isAnHourOut } from '../../rules/clocks'

/** What is said as you go round the clocks: how each of them looks, what there is to do to it, and what it thinks of that. */

export interface ClockWords {
  /** On the list, once it is found. */
  name: string
  /** All that Arthur can remember of it, until then. */
  clue: string
  /** As you come up to it. `{now}` is the time, `{was}` is what it says instead, and the rest are filled in on the page. */
  looks: string
  /** What there is to do, by the rules’ own name for it. */
  moves: Record<string, string>
  /** What comes of that, and `on` for once it is done. */
  says: Record<string, string> & { on: string }
}

export const villageClocks: Record<AnyClockId, ClockWords> = {
  'kitchen': {
    name: 'The cooker',
    clue: 'One of them can cook. He’s nearly sure of that.',
    looks: 'Bex has left a note about the cooker’s clock: {order}, and then thump it. She’s drawn the thump.',
    moves: { bell: 'The bell', pan: 'The pan', flake: 'The snowflake', thump: 'Thump it' },
    says: {
      right: 'It beeps. It’s either agreed with you, or it’s put the oven on.',
      all: 'It says HELLO, and it’s flashing. All that it wants now is a thump.',
      wrong: 'It’s defrosting. It doesn’t say what. From the top, then. The note says {order}.',
      on: 'You thump it, just where the dent is, and it’s {now}. You get a biscuit, from the good tin.',
    },
  },
  'post-office': {
    name: 'The post office',
    clue: 'One of them’s wrong already, and it’s wrong on purpose.',
    looks: 'It’s ten minutes fast, and it’s always been ten minutes fast. Pat’s very particular about that.',
    moves: { back: 'Back a bit', on: 'On a bit', stop: 'Stop there' },
    says: {
      turning: 'Round it goes. It’s {now}, and the clock says {says}.',
      short: 'That’s not an hour. That’s a tea break. Pat looks at you, over the scales.',
      right: 'It’s exactly right. Pat looks at it in horror. “But people will think they’ve got TIME.”',
      long: 'That’s more than ten minutes fast. Even the post doesn’t want to be there that early.',
      on: 'An hour on, and ten minutes fast. Pat breathes out. “There. Now you can trust it.”',
    },
  },
  'cafe': {
    name: 'The cuckoo',
    clue: 'One of them lives in with the big plates, and only comes out for cake.',
    looks: 'Sunita’s got the cuckoo out of the cupboard. She only comes out twice a year, for the hour.',
    moves: { listen: 'Open her door', wait: 'Wait for her', cuckoo: 'Say “cuckoo”' },
    says: {
      stops: 'She says it {times}, and then she stops, and looks at you. She’s one short, and she knows.',
      waits: 'You wait for her. She waits for you. Somebody puts down a teaspoon, so as to hear.',
      on: '“Cuckoo,” you say. She thinks about it, and nods, and shuts her door. There’s a small round of applause.',
    },
  },
  'flats': {
    name: 'Dev’s four',
    clue: 'One of them’s four of them. That’s as far as he’d got.',
    looks: 'Dev’s four alarm clocks, and Dev, asleep on his feet. Touch one of the clocks, and it sets off another.',
    moves: { 'clock-0': 'The first one', 'clock-1': 'The second one', 'clock-2': 'The one at the wall', 'clock-3': 'The loud one' },
    says: {
      'both': 'That one’s on, and it’s set another one off, and now that’s on as well. Dev sways a bit.',
      'woke': 'That one’s on, but it woke another, and that’s put itself back. “Toast,” says Dev, quite clearly.',
      'huff': 'That one’s gone back, in a huff, and another one’s gone on, to show it how. Dev leans on the wall.',
      'neither': 'They’ve both gone back. It’s the first thing that they’ve ever agreed on.',
      'alone': 'The one at the wall goes on, and it doesn’t wake anybody. It keeps itself to itself.',
      'alone-back': 'The one at the wall goes back again. It doesn’t say why. You can only see its feet.',
      'mutters': '“{next},” says Dev, in his sleep. He’s never been wrong about them.',
      'on': 'All four, and not one of them rang. Dev’s still asleep. He’s asleep an hour later than he was.',
    },
  },
  'allotments': {
    name: 'The sundial',
    clue: 'One of them hasn’t got any hands, and it’s out in all weathers.',
    looks: 'There’s no hand on a sundial, so you’ll have to talk it round. It’s got {carved} carved on it.',
    moves: { sun: 'The sun’s up earlier as well', first: 'You’d still be first', asked: 'I’m asking you', sunny: 'This is a sunny one' },
    says: {
      'not-sun': 'A small cloud goes over. It’s not a sundial you can win round with astronomy.',
      'not-first': '“First at what?” says Joyce. The shadow hasn’t moved. It’s got its arms folded, for a shadow.',
      'not-asked': 'It heard you. It’s got another three hundred years to think about it.',
      'not-sunny': 'It has a look at the sky. It’s seen a sunny one before. It wasn’t moved by that one, either.',
      'on': 'Round it comes, a whole hour, like somebody getting up out of a low chair. “Well!” says Joyce.',
    },
  },
  'station': {
    name: 'The departures board',
    clue: 'One of them clatters. He can hear it from his bed.',
    looks: 'The hour’s fallen out of the departures board. There are four flaps on the bench, and one of them’s it.',
    moves: { now: '{hour}', was: '{old}', soon: 'SOON', tea: 'TEA' },
    says: {
      'not-was': 'That’s the one that fell out. It fell out because it knew.',
      'not-soon': 'It says SOON. Everybody on the platform sits down again. It isn’t wrong, as such.',
      'not-tea': 'It says TEA. The whole platform gets up and goes, and somebody has to run after them.',
      'on': 'Clatter, clatter, clack. {hour}. You can hear Arthur hear it, all the way from the tram stop.',
    },
  },
  'works': {
    name: 'Tomasz’s',
    clue: 'One of them’s Tomasz’s. He’s underlined that, and he can’t think why.',
    looks: 'Tomasz’s alarm clock says {now}. It is {now}. He never got round to putting it back, in October.',
    moves: { on: 'Put it on an hour', leave: 'Leave it alone' },
    says: {
      early: '“Now it’s FAST! I’m EARLY!” says Tomasz. It takes a while to get it off him, and put it back.',
      on: 'You leave it alone. “It’s been wrong since October!” says Tomasz. “I thought you were all on holiday!”',
    },
  },
  'arcade': {
    name: 'Mr Cole’s',
    clue: 'One of them’s been getting younger since 1987.',
    looks: 'Mr Cole’s clock has run backwards since 1987. Most days it’s got its face to the wall, to be kind.',
    moves: { on: 'Turn it on an hour', back: 'Turn it back an hour' },
    says: {
      'two-out': '“And now it’s two hours out,” says Mr Cole. “I did that for nineteen years.” He puts it back.',
      'on': 'Back an hour, which is on an hour. “Marvellous,” says Mr Cole. “It’ll soon be the day I bought it.”',
    },
  },
  'harbour': {
    name: 'The tide clock',
    clue: 'One of them only does the sea, and it’s got the one hand.',
    looks: 'Nobody can tell a tide clock anything. You wait for three waves, and then you turn the key.',
    moves: { wait: 'Wait for a wave', pin: 'Turn the key' },
    says: {
      'wave-0': 'Here’s one. It comes right up, has a look at the clock, and goes back to tell the others.',
      'wave-1': 'That was a bigger one. Noor’s written it down. The hand’s gone on by twenty minutes.',
      'wave-2': 'There was a hat in that one. It’s taken the hat away with it again. Nobody here has lost a hat.',
      'wave-3': 'That’s only a small one. It says sorry, all the way along the wall, the way that small ones do.',
      'wave-4': 'That one got Mags. “THANK YOU!” says Mags. She’s been meaning to wash that coat.',
      'on': 'You turn the key, and there it stays. Noor’s got the form out, for an hour, borrowed from the sea.',
    },
  },
  'much-rattling': {
    name: 'Cyril’s',
    clue: 'And there’s one that isn’t on the list, down the line. He’d never ask. He’s only mentioning it.',
    looks: 'Eighty-eight turns, and Cyril’s done eighty-five. He’s saved you the rest, and dusted the handle.',
    moves: { wind: 'Wind it' },
    says: {
      'wind-1': 'Eighty-six. “She likes you,” says Cyril. “She doesn’t creak like that for just anybody.”',
      'wind-2': 'Eighty-seven. The big hand gives a shiver, and goes up on its toes.',
      'on': 'Eighty-eight. It strikes, a whole hour on, and then it’s so quiet that you can hear Cyril smile.',
    },
  },
}

/** What is carved on the sundial, by what there is to say to it. A different one every year: somebody has added to it. */
export const CARVED: Record<string, string> = {
  sun: '“I GO BY THE SUN”',
  first: '“I WAS HERE FIRST”',
  asked: '“NOBODY ASKED ME”',
  sunny: '“SUNNY HOURS ONLY”',
}

/** Arthur’s list, or what there is of it. */
export const listWords = {
  lost: 'Arthur’s still looking for the list. He’s got the pencil, so it can’t have gone far.',
  found: 'That’s all nine. Everybody comes out, to see whether it feels any different. It does, a bit.',
  oneOver: 'That’s all nine, and there’s one over, down the line. Cyril would never ask.',
  arthurs: 'Arthur’s doing the ones that you can’t get to. He won’t say how.',
} as const

/** Where it was. Each of these is said once you are done, and it is lost again by the next spring. */
export const LIST_WAS = [
  'Arthur’s found the list. It was in his hat. It says “1. Put list in hat.”',
  'Arthur’s found the list. He was standing on it. It’s got all nine on it, and a very clear footprint.',
  'Arthur’s found the list. Tomasz had it. He’d been running about with it since Thursday, to be helpful.',
  'Arthur’s found the list. It was under the clock at the station, so that he’d know where to look.',
] as const

/** What a clock that nobody put on says, to anybody who looks at it, until October. */
export const stillOut: Record<ClockId, string> = {
  'kitchen': 'The cooker’s an hour out. Tea’s at the usual time. It’s only the cooker that thinks it’s early.',
  'post-office': 'The post office clock’s an hour out, and ten minutes fast. Pat’s put a sign up: “ADD UP.”',
  'cafe': 'The cuckoo’s an hour out, so she’s staying out until October. She’s got a napkin, and a view.',
  'flats': 'Dev’s four alarm clocks, an hour out, all four. He’s up an hour later. He looks marvellous.',
  'allotments': 'The sundial’s an hour out. It isn’t the one that’s wrong, it says. It says so in stone.',
  'station': 'The board’s got no hour in it. Next to the hole, Arthur’s put “ASK ARTHUR”.',
  'works': 'Somebody’s put Tomasz’s clock on, and it was right. He’s early for everything. He’s having a lovely time.',
  'arcade': 'Mr Cole’s clock is an hour out, in its own direction. It’s got its face to the wall again.',
  'harbour': 'The tide clock’s an hour out. The tide’s been very good about it, Noor says. It’s come in anyway.',
}

/** And what comes of that, from whoever has to live with it. Among everything else they say, and gone again in October. */
export const livingWithIt: Partial<Record<Who, Idle[]>> = {
  'Bex': [out('kitchen', 'We’ve been having our tea at what the cooker calls four o’clock, love. I feel quite grand.')],
  'Pat': [out('post-office', 'My clock’s an hour out. Nobody’s said a word. They’ve all just been very gentle with me.')],
  'Sunita': [out('cafe', 'She does ten at eleven, love, the cuckoo. People stop with the cup half way. I’ve sold a lot more cake.')],
  'Dev': [out('flats', 'I’ve been getting up at the wrong time since March. It’s the best I’ve slept in years.')],
  'Joyce': [out('allotments', 'The sundial never did go on. I think it’s pleased. It’s got moss on it, in the shape of a smile.')],
  'Len': [out('station', 'There’s no hour on that board. Everybody asks me instead. That’s nice, that is.')],
  'Tomasz': [out('works', 'I’m an hour early for EVERYTHING! I’ve seen a sunrise! I didn’t know that they did those!')],
  'Mr Cole': [out('arcade', 'It’s an hour further out than it was. We’ll meet it coming the other way, one of these days. Marvellous.')],
  'Noor': [out('harbour', 'The tide clock’s an hour out, so I go down and look at the sea. I’d recommend it. I’ve put it in the book.')],
}

function out(clock: ClockId, says: string): Idle {
  return { when: (_, save) => isAnHourOut(save, clock), says }
}
