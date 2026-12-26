import type { ObstacleId } from '../../games/pancake-race'
import type { Who } from '../../rules/types'

/** What is said as you go round: what is in the way at each chalk mark, what comes of a flip there, and who else has just dropped theirs. */

export interface ObstacleWords {
  /** What you can see as you come up to it, which is enough to know how high. */
  ahead: string
  /** It was the right height, or you caught it. */
  well: string
  /** Where it is now. */
  dropped: string
}

export const obstacleWords: Record<ObstacleId, ObstacleWords> = {
  washing: {
    ahead: 'Mrs Lall’s sheets are out on the line, right across the way, just over your head.',
    well: 'Under the sheets, and home in the pan. Mrs Lall lowers her opera glasses. “One is impressed.”',
    dropped: 'It’s on the line, between two pillowcases. Mrs Lall gives it a peg.',
  },
  gulls: {
    ahead: 'Two gulls, going round and round, up by the lamps. They’ve done this before.',
    well: 'It’s home before a gull can say anything. One of them says it anyway.',
    dropped: 'A gull has it. It brings half of it back. It’s the half with no sugar on.',
  },
  wind: {
    ahead: 'There’s a wind up there, at about the height of a hat. You can tell, because there goes Len’s hat.',
    well: 'The wind goes looking for it, and it’s home already. Len’s hat waves.',
    dropped: 'The wind has it. It goes in at Dev’s window, and you hear Dev say thank you.',
  },
  bunting: {
    ahead: 'Pat’s hung the bunting very low, so that everybody can read it. It says KEEP LEFT.',
    well: 'Under KEEP LEFT, on the left. Pat writes it down. It’s the good notebook.',
    dropped: 'It’s hung itself up with the flags. It says KEEP LEF now, and then a pancake.',
  },
  ducks: {
    ahead: 'Three ducks are crossing. They’ve seen you. They’re not going to hurry.',
    well: 'Up it goes, and the ducks go by, all three, and down it comes. The last one nods.',
    dropped: 'It’s on a duck. The duck stops to think, and decides that it was cold before.',
  },
  puddle: {
    ahead: 'There’s a puddle as wide as a bath. You’ll want to be looking at your feet.',
    well: 'Up it goes, and over you go, and you both come down. It gets a clap. So do you.',
    dropped: 'It’s in the puddle, and it floats. Wren says it’s a lily pad now, and it’s to be left.',
  },
  cat: {
    ahead: 'The cat’s asleep, right across the way. You’ll have to go round, and on tiptoe.',
    well: 'You’re right round the cat before it’s down. The cat opens one eye, and gives you a seven.',
    dropped: 'It’s on the cat. It’s warm, and it fits. Nobody’s going to be the one to move it.',
  },
  form: {
    ahead: 'Noor wants a signature as you go by. You’ll need a hand for the pen.',
    well: 'Up it goes, you sign, and down it comes. “And in block capitals,” says Noor, quite moved.',
    dropped: 'You’ve signed the pancake. Noor looks at both sides of it, and says it’ll do, and files it.',
  },
}

/** Under what happened to yours, in small letters. Two each, turn about. */
export const rivalWords: Partial<Record<Who, readonly [string, string]>> = {
  Wren: ['Wren’s is on top of a lamp. She says that’s where she was aiming.', 'Wren’s dropped hers, eaten it, and gone back for another.'],
  Kit: ['Kit’s was, basically, in the pan. And then, basically, it wasn’t.', 'Kit’s has gone down the slot of the post box. Second class.'],
  Fitz: ['Fitz’s is on his hat. He’s been told. He’s decided to leave it there.', 'Fitz’s has gone over the railings. He’s saying a few words.'],
  Tomasz: ['Tomasz ran so fast that his came down behind him.', 'Tomasz has stopped to say sorry to his. It’s on the floor.'],
}

/** What Sunita and the others say to you while you are at it. */
export const raceWords = {
  /** Before you go. */
  line: 'Low keeps it out of trouble, love, and high gives you time. That’s all I know. I’ve never won it.',
  /** Marta, when you say you’ll walk it. */
  walk: 'Oh, thank goodness. I’ll walk it too, then. I’ve been on my feet since five.',
  /** Everybody else, about the same. */
  allWalk: 'So everybody walks it. Arthur says that it’s still a race, if you’re all late together.',
  start: 'Attention please. The pancakes are about to depart. Would all pancakes please stay in their pans.',
  tooSoon: 'Not yet, love! It’s still going up!',
  chalk: 'Wait for the chalk, love! You’re very keen!',
  held: 'It comes down half in and half out, and the grip hangs on to it. Nobody saw. Well. Pat saw.',
  /** At the line, by how it went. */
  second: 'Marta’s first, by the width of a pancake. She’s got her coat on, and her shopping. You’re second.',
  third: 'Marta’s first. She’s gone home, put the oven on, and come back. You’re third, and that’s a good third.',
  fifth: 'Marta’s first. She’s reading a letter. You’re fifth, neck and neck with a pigeon.',
  last: 'Marta’s first. You’re last, and it’s the biggest cheer of the day. Arthur does a drum roll with his mouth.',
  together: 'And then it’s the last flip, the one that doesn’t count. All together, as high as you like.',
} as const

/** “Everybody drops one.” Whoever yours comes down on. */
export const LANDS_ON: readonly (readonly [who: Who, says: string])[] = [
  ['Len', 'Everybody drops one. Yours is on Len. Len hasn’t said anything, so nobody’s going to tell him.'],
  ['Arthur', 'Everybody drops one. Yours is on Arthur’s hat. It’s level. He’s checked it with his whistle.'],
  ['Mrs Lall', 'Everybody drops one. Yours is on Mrs Lall. She asks whether there is any lemon.'],
  ['Kit', 'Everybody drops one. Yours is on Kit. Basically, says Kit, it’s a beret.'],
  ['Marta', 'Everybody drops one. Yours is on Marta. It’s warm, she says, and it isn’t asking her for anything.'],
]
