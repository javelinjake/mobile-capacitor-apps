/** The thirty places there are for an egg, on the high street and at home, and what happens at each. */

export interface HidingWords {
  /** In the middle of a sentence: “It’s on top of the lamp.” */
  name: string
  /** As you put one there. */
  put: string
  /** Somebody comes by, and goes on by. `{who}` is whoever it is. */
  past: string
  /** Somebody comes by, and that is that. */
  found: string
}

export const hidingWords: Record<string, HidingWords> = {
  'letterbox': {
    name: 'in the post office letterbox',
    put: 'In the letterbox, just inside the flap. It’s got no stamp on. Pat’s pretending not to mind.',
    past: '{who} posts a drawing of an egg. It goes in past the egg.',
    found: 'The letterbox won’t shut. {who} says that’s because it’s full of egg.',
  },
  'post-box': {
    name: 'on top of the post box',
    put: 'On top of the post box. Pat can see it from the counter, and has got to say nothing until lunch.',
    past: '{who} leans on the post box, to have a think about where an egg would be.',
    found: '{who} says good morning to the post box, and the post box has got an egg on.',
  },
  'lamp': {
    name: 'on top of the lamp',
    put: 'On top of the lamp. Len gave you a leg up. That’s a two-man lamp, that is.',
    past: '{who} walks all the way round the lamp, and says that it’s a lamp.',
    found: '{who} gives the lamp a shake, and an egg comes down. It’s always worth shaking a lamp.',
  },
  'tomatoes': {
    name: 'in with the tomatoes',
    put: 'In the crate, with the tomatoes. It’s the only one there without a little green hat.',
    past: '{who} picks it up, says that it’s a funny-looking tomato, and puts it back.',
    found: '{who} picks out a nice ripe one, and it rattles.',
  },
  'egg-box': {
    name: 'in a box of real eggs',
    put: 'In Sunita’s egg box, in the gap. Five from the hens, and one from you.',
    past: '{who} counts six eggs in the box, and says it’s a shame that they’re only real ones.',
    found: 'Six eggs. {who} knocks on each of them, and the last one says “tock”.',
  },
  'tea-board': {
    name: 'behind the tea board',
    put: 'Behind the board that says TEA. It never did say tea and what.',
    past: '{who} reads the board. It says TEA. {who} agrees with it.',
    found: '{who} looks round the back of the board, to see if it says anything else.',
  },
  'awning': {
    name: 'on the café awning',
    put: 'On the awning. It’s rolled into the dip where the rain goes, and it looks very settled.',
    past: '{who} stands right underneath it, out of the sun, and says there’s nothing for miles.',
    found: '{who} pokes the awning from below, and an egg hops off it.',
  },
  'cakes': {
    name: 'on the cake plate',
    put: 'On the plate, between two cakes. Bex has put a little fork next to it.',
    past: '{who} asks Bex for that one, and then has the one next to it instead.',
    found: '{who} tries it, with the little fork, and says it’s a bit firm.',
  },
  'cup-sign': {
    name: 'on the sign with the cup on it',
    put: 'On the café’s sign, just above the cup. It looks as if somebody’s about to dunk it.',
    past: '{who} looks at the sign for a very long time, and goes in for a biscuit.',
    found: '{who} says that the cup’s got a hat on, and then thinks about it.',
  },
  'tulips': {
    name: 'in with Len’s tulips',
    put: 'In with Len’s tulips. He’s planted them ten centimetres apart, so it had to breathe in.',
    past: '{who} says that there’s nothing in there but tulips, and one fat one.',
    found: '{who} smells every single tulip, and one of them doesn’t smell of anything.',
  },
  'stones': {
    name: 'behind the stones',
    put: 'Behind the stones, under the big sign. It’s much the roundest one there, and it isn’t letting on.',
    past: '{who} counts the stones. There are five. There have only ever been four.',
    found: '{who} goes to skim one of the stones, and gets quite a surprise.',
  },
  'big-sign': {
    name: 'on the big sign, by the gull',
    put: 'On the big sign, next to the gull. The gull looks at it, and then at you, and moves up a bit.',
    past: '{who} waves to the gull. The gull points at the egg with its whole head. {who} waves again.',
    found: 'The gull’s sitting next to an egg. {who} tells it that it’s too young.',
  },
  'drainpipe': {
    name: 'up the drainpipe',
    put: 'Up the bottom of the drainpipe. If it rains, it’ll be the first to know.',
    past: '{who} shouts “hello” up the drainpipe. It says “hello” back, but as if it’s got a cold.',
    found: '{who} blows up the drainpipe, as hard as a person can, and has to duck.',
  },
  'basket': {
    name: 'in Dev’s bicycle basket',
    put: 'In Dev’s basket, with his sandwiches. He has them at four in the morning. He’ll be so pleased.',
    past: '{who} rings the bell on Dev’s bicycle. Twice. And then just once more.',
    found: '{who} says that one of Dev’s sandwiches has gone very round and very hard.',
  },
  'arthur': {
    name: 'on top of Arthur',
    put: 'On Arthur’s cap. “Attention please,” he says, very quietly. “I shan’t be moving until one.”',
    past: '{who} asks Arthur if he’s seen any eggs. He says he can’t look up at the moment.',
    found: '“Arthur,” says {who}, “you’ve got an egg on.” “Attention please,” says Arthur. “So I have.”',
  },
  'bus-stop': {
    name: 'on top of the bus stop',
    put: 'On top of the bus stop. It’s the first thing to turn up there since ten past.',
    past: '{who} waits at the bus stop, in case an egg comes along.',
    found: '{who} looks up, to see when the next bus is, and it’s an egg.',
  },
  'telescope': {
    name: 'down the telescope',
    put: 'In the big end of the telescope. From the other end, it’s going to be a very large egg.',
    past: '{who} looks through the telescope, and says it’s gone dark in France.',
    found: '{who} looks in at the wrong end of the telescope, and an egg looks back.',
  },
  'fitz-hat': {
    name: 'under Fitz’s hat',
    put: 'Under Fitz’s hat. He puts it back on very slowly, like a man with a full cup.',
    past: 'Fitz says good morning to {who}, and doesn’t lift his hat. He always lifts his hat.',
    found: '{who} asks Fitz why his hat’s so high up. He has a look. “Would you credit it,” he says.',
  },
  'lifebelt': {
    name: 'in the lifebelt',
    put: 'In the middle of the lifebelt. If it falls in, it’s the safest egg in Little Fixing.',
    past: '{who} looks through the lifebelt, at the sea, and says that there aren’t any in there.',
    found: '{who} puts an arm through the lifebelt, and it comes back with an egg on the end.',
  },
  'bin': {
    name: 'on the bin, with the chips',
    put: 'On the bin, next to half a bag of chips. The gull puts one foot on the bag. The egg’s not its business.',
    past: '{who} asks the gull if those are its chips. It turns out that they are.',
    found: '{who} asks the gull very nicely, and the gull lets go of the wrong thing.',
  },
  'bench': {
    name: 'under Len’s bench',
    put: 'Under Len’s bench, round the back of a leg. Len’s moved his feet over. He says he hasn’t.',
    past: '{who} sits down right on top of it, and asks Len if he’s seen any eggs.',
    found: '{who} gets down to ask Len’s boots about it, and there it is.',
  },
  'sandwiches': {
    name: 'in with Marta’s sandwiches',
    put: 'In with Marta’s sandwiches. They’re cheese. Marta says that this is the closest she gets to a holiday.',
    past: '{who} has one of Marta’s sandwiches, and tells her that it’d be nicer with egg.',
    found: '{who} only wanted a sandwich.',
  },
  'tub': {
    name: 'in the flower tub',
    put: 'In the tub, down among the flowers. A bee has a look at it, and goes to tell the others.',
    past: '{who} asks a bee. The bee knows. The bee isn’t saying.',
    found: '{who} says that one of those isn’t a flower, and counts them again to be sure.',
  },
  'sandcastle': {
    name: 'in the sandcastle',
    put: 'In at the front door of the sandcastle. It’s got a sea view, and nobody upstairs.',
    past: '{who} says that it’s a very good sandcastle, and goes round it ever so carefully.',
    found: '{who} bends down to see who lives in the sandcastle. It’s an egg.',
  },
  'deckchairs': {
    name: 'in with the deckchairs',
    put: 'In with the deckchairs, where the stripes are. It’s got the best seat on the front.',
    past: '{who} tries to put up a deckchair, to stand on. Eleven minutes go by.',
    found: '{who} puts up a deckchair, sits down in it, and gets straight up again.',
  },
  'hut-roof': {
    name: 'on the roof of hut 2',
    put: 'On the roof of number 2. Numbers 1 and 3 are being very good about it.',
    past: '{who} knocks at all three huts, and asks each of them nicely.',
    found: '{who} counts the huts. One. Two. Egg.',
  },
  'cat': {
    name: 'under the cat',
    put: 'Under the cat. You ask, and the cat goes up, and then the cat goes down. It’s all very quick.',
    past: '{who} strokes the cat for quite some time. The cat doesn’t say a word.',
    found: 'The cat gets up, and has a stretch. {who} looks at the egg, and then at the cat, and says “well done”.',
  },
  'doorstep': {
    name: 'on your own doorstep',
    put: 'On your own doorstep. You nearly say good morning to it.',
    past: '{who} steps over it, and knocks on your door, to ask you if you’ve seen any.',
    found: '{who} knocks on your door, looks down, and says never mind.',
  },
  'water-butt': {
    name: 'in the water butt',
    put: 'In your own water butt. It floats. None of the others have got a pool.',
    past: '{who} looks at a face in the water, and says it’s got a very big nose today.',
    found: '{who} goes in up to the elbow, and comes out with an egg, and a wet elbow.',
  },
  'beans': {
    name: 'in with the beans',
    put: 'In with the beans. Bex only planted them on Sunday. She’s going to be over the moon.',
    past: '{who} tells the beans that they’re coming along very nicely.',
    found: '{who} has found the biggest bean in the world.',
  },
}
