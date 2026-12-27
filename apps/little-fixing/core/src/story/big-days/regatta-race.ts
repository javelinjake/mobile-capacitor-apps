import type { HullId, MomentKind, Sailor, Water, WeightAt, Wind } from '../../games/regatta'
import type { Line } from '../types'
import { tell, voice } from '../say'

/** What is said at the water’s edge: about your boat and the sea while you get ready, and then by Olwen, down a megaphone. */

const mags = voice('Mags')
const olwen = voice('Olwen')
const kit = voice('Kit')

/** Whoever has a boat in it. */
export type Racer = Extract<Sailor, 'you' | 'Dov' | 'Wren' | 'Noor' | 'Fitz' | 'Len'>
type PerRacer = Record<Racer, Line>

export const slipWords: {
  waters: Record<Water, Line>
  hulls: Record<HullId, Line>
  weights: Record<WeightAt, Line>
  /** What Mags says when you ask, about the water and then about each flag. */
  hints: Record<Water, Line>
  flags: Record<Wind, Line>
  sails: Record<Wind, Line>
} = {
  waters: {
    flat: tell('The harbour’s as flat as a tray this morning. You can see the clouds in it, and one gull, twice.'),
    chop: tell('Little pointy waves this morning, all in a hurry, and all in different directions.'),
    rollers: tell('Long slow rollers this morning, one after another, like somebody shaking out a sheet.'),
  },
  hulls: {
    wide: tell('Wide, and flat underneath. It bobs. You could stand a cup of tea on it.'),
    long: tell('Long and thin. It slips along. It leans a bit as well, and there’s nothing you can say to it.'),
    twin: tell('Two hulls, side by side. It can’t roll over. It hasn’t got anywhere to roll to.'),
  },
  weights: {
    front: tell('The nut goes at the front. The nose goes down, as if it’s looking for something.'),
    middle: tell('The nut goes in the middle. It sits dead level, and looks very reasonable.'),
    back: tell('The nut goes at the back. The nose comes up. It looks pleased with itself.'),
  },
  hints: {
    flat: mags('Flat as a plate! Long boat! Nut in the middle! It’ll go like a knife through butter! Go on!'),
    chop: mags('That’s chop! All elbows! Wide boat, nut at the back, nose UP! Go over it! Don’t argue with it!'),
    rollers: mags('Rollers! Two hulls! Nut at the front, so it runs down them! Like a tea tray on STAIRS!'),
  },
  flags: {
    ahead: tell('The flag’s blowing straight back at you, away from the finish.'),
    across: tell('The flag’s blowing sideways, straight out from the quay.'),
    behind: tell('The flag’s pointing at the finish, as hard as it can.'),
  },
  sails: {
    ahead: mags('Wind in your face! Haul it IN! Good and tight! Like tucking in a SHIRT!'),
    across: mags('Wind on your side! HALFWAY! Not in, not out! Like a door with somebody ASLEEP behind it!'),
    behind: mags('Wind behind you! Let it right OUT! Arms wide! Like seeing your MUM at a station!'),
  },
}

/** One for each heat, as they go. */
export const offWords: readonly Line[] = [
  olwen('And they’re OFF! Six boats! No engines! No brakes! No idea!'),
  olwen('Heat two, and away! Hold on to your hats! I’ve lost mine already!'),
  olwen('Last heat! It’s all to sail for! There they GO!'),
]

export const regattaWords: Record<Exclude<MomentKind, 'off'>, PerRacer> = {
  leads: {
    you: olwen('It’s the printed one in front! Look at those lines! You can COUNT them!'),
    Dov: olwen('“For Sale” leads! And the price has just gone up! I can see him changing the ticket!'),
    Wren: olwen('It’s the digger in front! A digger! At SEA! I’ve waited all my life to say that!'),
    Noor: olwen('The paper one’s in front! It’s been filled in, it’s been folded, and it’s FLYING!'),
    Fitz: olwen('It’s the courgette! Ladies and gentlemen, you’re being beaten by a courgette!'),
    Len: olwen('The tram’s in front! Look at it go! Look at it go! Oh, it’s stopped. That’s a stop.'),
  },
  last: {
    you: olwen('Here’s the printed one, at the back, seeing the sights! No rush! There’s chips in it!'),
    Dov: olwen('Dov’s at the back! He’s marked it down! Everything must go! It ISN’T going!'),
    Wren: olwen('The digger’s gone round in a circle! It’s digging! It’s only gone and stopped to DIG!'),
    Noor: olwen('The form’s gone a bit soft in the middle! Don’t we all, darling! Don’t we all!'),
    Fitz: olwen('The courgette’s gone sideways! I think it’s asleep! It’s hard to tell, with a courgette!'),
    Len: olwen('The tram’s waiting at the buoy! It’s letting people on! There’s nobody THERE, Len!'),
  },
  near: {
    you: olwen('Here comes the printed one! Up on the outside! Somebody wipe my glasses!'),
    Dov: olwen('It’s Dov! It’s Dov, with the ticket flapping! Will somebody just BUY it!'),
    Wren: olwen('The digger’s coming through! Bucket up! BUCKET UP!'),
    Noor: olwen('The paper one, dead straight! It’s inside the lines! I’ve never seen anything so TIDY!'),
    Fitz: olwen('It’s the courgette! Head down! Has it got a head? You’d never know it was LUNCH!'),
    Len: olwen('It’s the tram! Next stop, the finish! Everybody hold on to a strap!'),
  },
  home: {
    you: olwen('It’s the PRINTED one! By a nose! It hasn’t got a nose! By a LAYER!'),
    Dov: olwen('DOV! He’s won it! And he’s sold it! And he’s bought it BACK!'),
    Wren: olwen('It’s the DIGGER! The digger has WON! I want that on a MUG!'),
    Noor: olwen('NOOR has it! Approved! Stamped! FIRST!'),
    Fitz: olwen('The COURGETTE! It’s won! Somebody get that vegetable a towel!'),
    Len: olwen('The TRAM! On time! It’s never been on time! Somebody ring a BELL!'),
  },
}

/** As the last heat is added up, for whoever gets the bag. */
export const chipsWords: PerRacer = {
  you: kit('And last is you. So you get the chips. I’m not even sorry for you. I’m basically jealous.'),
  Dov: kit('Dov’s last. He’s got the chips. He’s already asked me what I’d give him for them.'),
  Wren: kit('Wren’s last. That’s the chips gone, then. No, they’re gone. She’s eaten them. That was quick.'),
  Noor: kit('Noor’s last. She’s got the chips. She’s asked for a receipt, and she’s dipped it in the vinegar.'),
  Fitz: kit('Fitz is last. I gave him the chips and he made a speech. They’ve gone cold. He’s still going.'),
  Len: kit('Len’s last. He’s got the chips. He’s handing them round. He’s asking to see people’s tickets.'),
}

export const regattaLines: Record<string, readonly Line[]> = {
  slip: Object.values(slipWords).flatMap(lines => Object.values(lines)),
  race: [...offWords, ...Object.values(regattaWords).flatMap(lines => Object.values(lines))],
  chips: Object.values(chipsWords),
}
