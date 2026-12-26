import type { PartWords } from '../types'
import { tell, voice } from '../say'

const cole = voice('Mr Cole')
const olwen = voice('Olwen')
const kit = voice('Kit')
const bex = voice('Bex')

/** The pier. */
export const pierParts: Record<string, PartWords> = {
  'coin-scoop': {
    thing: 'the penny falls',
    carry: 'the scoop',
    where: 'in the arcade',
    broken: 'A shelf of pennies, leaning out over the edge. Not one of them has the nerve.',
    asks: [cole('The penny falls won’t push. Pennies just sit there. I know how they feel.')],
    waiting: 'It’s at the back, under the light that flickers. They all flicker. The saddest one.',
    measured: 'The full width of the shelf. Pennies rub along it from noon till ten, poor things.',
    fitted: [cole('They’re falling. How marvellous. How awful. Listen to them go.')],
    mended: 'A few pennies fall. A few more think about it.',
    cracked: 'The scoop has worn through. I’d begun to hope, so that’s my fault. Another, if you can bear it.',
  },
  'claw-finger': {
    thing: 'the claw',
    carry: 'the finger',
    where: 'in the arcade',
    broken: 'A claw machine. The claw has two fingers, and is pointing at a small bear.',
    asks: [
      cole('The claw has two fingers. It can only point at the prizes.'),
      cole('It’s more honest, I suppose.'),
    ],
    waiting: 'Put your arm in by the chute. The bear won’t mind. He’s stopped expecting things.',
    measured: 'A knuckle, and a long finger. It has to bend and never snap. We could all do with that.',
    fitted: [cole('It nearly held one. That’s exactly right. Don’t make it any better.')],
    mended: 'It picks up the bear. It thinks about it. It puts down the bear.',
    cracked: 'It’s pointing again. A child asked what it meant. I said I didn’t know. A finger, please?',
  },
  'ghost-train-jaw': {
    thing: 'the ghost',
    carry: 'the jaw',
    where: 'on the ghost train',
    broken: 'A ghost with no lower jaw. He looks less frightening than surprised.',
    asks: [
      cole('My ghost has lost his jaw.'),
      cole('He was built by hand, you know. There’s a mark behind his ear.'),
    ],
    waiting: 'He’s round the second bend. Do act frightened. It means a lot to him.',
    measured: 'The hinge, the jaw and one tooth. It’s dry and dark in there, and he drops very gently.',
    fitted: [
      cole('He’s dreadful. He’s perfect. A child has already cried.'),
      tell('Behind his left ear, pressed into the wood, there are two small letters. M F.'),
    ],
    mended: 'He drops. His jaw drops. Yours does too, a bit.',
    cracked: 'His jaw came off in a lady’s handbag. She was thrilled. He’s not himself. Another?',
  },
  'hook-a-duck-rings': {
    thing: 'the ducks',
    carry: 'the rings',
    where: 'on the pier',
    broken: 'Thirty plastic ducks, going round. There’s nothing to hook. They look relaxed.',
    asks: [olwen('Thirty ducks, no rings. At the moment it’s only Duck.')],
    waiting: 'Any duck will do! They’re all the same size! Except Gerald. Not Gerald.',
    measured: 'One ring, wide enough for a duck. They’ll be floating about in that water all day.',
    fitted: [olwen('Roll up! Every one a winner! Statistically about one in nine!')],
    mended: 'Thirty ducks, with rings on. They’ve stopped looking relaxed.',
    cracked: 'A few of the rings have split. The ducks think it’s over. It is not over! Another set?',
  },
  'fair-organ-keys': {
    thing: 'the fair organ',
    carry: 'the keys',
    where: 'on the pier',
    broken: 'A fair organ, painted all over, with six gaps in its keys. It’s smiling anyway.',
    asks: [
      olwen('The fair organ’s got six teeth out.'),
      olwen('It plays, but it sounds like it’s telling you bad news.'),
    ],
    waiting: 'Have a look in its mouth. It won’t bite. It hasn’t the teeth.',
    measured: 'A key, and the pin it rocks on. It’s dry in there, and they only want pressing gently.',
    fitted: [
      olwen('Hear that? That’s the tune it played the night the light went out.'),
      olwen('Wait there. I’ve got something of yours.'),
      tell('A torn quarter of a drawing. It’s been keeping the draught out of the organ.'),
      tell('It’s that big round thing with teeth. In the corner, one word: HURRIED.'),
    ],
    mended: 'It plays the whole tune. You’ve had bits of it in your head for days.',
    cracked: 'It’s lost a key. It’s telling people bad news again. One man had to sit down. Another set?',
  },
  'dodgem-corner': {
    thing: 'number seven',
    carry: 'the corner',
    where: 'on the dodgems',
    broken: 'Dodgem number seven, parked on her own. One corner is bare metal.',
    asks: [
      olwen('Number seven’s lost a corner. Nobody will drive her.'),
      olwen('She’d be hurt, if anyone could catch her.'),
    ],
    waiting: 'She’s at the back, sulking. Have a word with her first. Then measure her.',
    measured: 'Long, deep, and a bolt to hold it on. She gets hit for a living, so it has to squash.',
    fitted: [olwen('Try her. Go on. Hit me. HARDER.')],
    mended: 'Number seven, with somebody at the wheel. She’s pretending not to notice.',
    cracked: 'Her corner’s split. That’s not your fault. That’s popularity. She’d like another one.',
  },
  'candyfloss-guard': {
    thing: 'the candyfloss drum',
    carry: 'the guard',
    where: 'on the pier',
    broken: 'A candyfloss drum with no guard. Everything near it is slightly pink.',
    asks: [
      kit('I do candyfloss now as well. It went on a dog.'),
      kit('The dog’s fine. The dog’s thrilled.'),
    ],
    waiting: 'Stand upwind. No, the other upwind. Right, now you’re pink. Sorry.',
    measured: 'How high it goes, and what it clips to. It’s sticky, so it gets a hot wash every hour.',
    fitted: [kit('It’s all staying in the drum. Bit boring. Safer. Here, have a big one.')],
    mended: 'All the pink is on the inside now. A dog is sitting next to it, hoping.',
    cracked: 'Guard’s gone. I’ve done a pram. And a vicar. The dog’s back. Any chance of another?',
  },
  'helter-skelter-hooks': {
    thing: 'the mat rail',
    carry: 'the hooks',
    where: 'up the helter-skelter',
    broken: 'A rail with nothing on it. Every mat is at the bottom, in a heap, having had a lovely time.',
    asks: [
      olwen('All the mats are at the bottom of the helter-skelter.'),
      olwen('Gravity. Nobody’s bringing them up.'),
    ],
    waiting: 'It’s right at the top. Come down the quick way. Everybody does, that’s the trouble.',
    measured: 'One rail, at the very top of the tower. There’s nothing up there but sun and gulls.',
    fitted: [olwen('Mats at the top. Now it’s a ride and not a tall shed.')],
    mended: 'A row of mats on a row of hooks. You could just have one go.',
    cracked: 'The hooks have gone, and it’s a shed again! A lovely tall shed! Could you do some more?',
  },
  'stall-pegs': {
    thing: 'the awning',
    carry: 'the pegs',
    where: 'on the pier',
    broken: 'A folded awning and a table. A gull is standing on the awning, to help.',
    asks: [
      bex('We could have a stall here on Saturdays.'),
      bex('I’ve got a table. I’ve got an awning. I’ve got no pegs.'),
    ],
    waiting: 'I’m holding it down with my foot. Take your time. Don’t take all your time.',
    measured: 'A pole at each corner. There’s sun out here, and a sea wind that wants that awning.',
    fitted: [bex('It’s up! It’s crooked! It’s ours! Same time next week?')],
    mended: 'Your stall. It leans a bit to the left, as if it’s listening.',
    cracked: 'A peg’s split. The awning’s been to see the dodgems. I got it back. Some more pegs?',
  },
}
