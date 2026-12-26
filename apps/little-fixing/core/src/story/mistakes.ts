import type { Showing } from '../rules/neat'
import { goesBackwards } from './bench-more'

/**
 * What you see when you look at something you mended that did not come out right, a line for each thing that can go wrong
 * with it. It works all the same, and nobody minds. None of these gives away what it ought to have been made of.
 */
export const mistakeWords: Record<string, Partial<Record<Showing, string>>> = {
  // Your place.
  'gate-handle': { droops: 'The handle has started to droop. It looks like it’s had some news.' },
  'printer-feet': { droops: 'The feet are spreading out. The printer looks as if it’s paddling.' },
  'shelf-pegs': { droops: 'The pegs have begun to lean. All the jumpers are sitting at one end.' },
  'shower-bracket': { droops: 'The bracket is bowing. The shower points at your knees now. They’ve never been cleaner.' },

  // The high street.
  'radio-knob': { droops: 'The knob’s gone a bit soft. You turn it to the cricket, and it leans back towards the news.' },
  'digger-wheel': { droops: 'One wheel has gone a bit oval. The digger nods as it goes along.' },
  'washing-machine-foot': { droops: 'The foot is sagging. The machine leans over, as if it’s trying to read your paper.' },
  'music-box-key': { droops: 'There’s a bend in the key. It still winds. It looks a little embarrassed.' },
  'cup-hooks': { droops: 'The hooks are drooping. Twelve cups are leaning over to see what’s for lunch.' },
  'steam-tap-knob': { droops: 'The knob has slumped. It’s turning into the shape of Sunita’s hand.' },
  'letterbox-flap': { droops: 'The flap has gone wavy. It looks like it’s smiling.' },
  'parcel-scale-feet': { droops: 'The feet have sunk. Every parcel weighs a little bit more on the left.' },
  'missing-f': { droops: 'The F is leaning over. LITTLE FIXING, with a sigh in the middle.' },
  'tram-lever': { droops: 'There’s a curve in the lever now. Len says it’s pointing the way.' },
  'vent-clips': { droops: 'The clips are bending. The greenhouse roof is open about as far as a yawn.' },

  // The harbour.
  'hatch-catch': {
    'droops': 'The catch has started to sag. It’s holding on like the last guest at a party.',
    'too-tight': 'The catch squeaks round on its pin, and there’s a mallet beside it. The gulls squeak back.',
  },
  'net-floats': { droops: 'The floats have gone egg-shaped. They still bob. They bob sideways.' },
  'fog-bell-pad': { droops: 'The pad has gone saggy. The bell says bong, and then, a bit later, ong.' },
  'crane-switch': {
    'droops': 'The switch is leaning over. Noor has put up a sign asking it not to.',
    'too-loose': 'The switch rattles on its stalk. “Rattle: noted,” it says on the clipboard.',
  },
  'fender-plugs': {
    'droops': 'The plugs are sagging. The fenders look as if they’ve been told a very long story.',
    'too-loose': 'The plugs rattle whenever a boat goes by. It sounds like six small maracas.',
  },
  'tide-clock-hand': {
    'droops': 'The hand is drooping. It’s always a bit nearer low tide than it ought to be.',
    'too-loose': 'The hand rattles on its spindle. High water’s at 4:12, give or take a wobble.',
  },
  'lantern-clips': { droops: 'The clips are sagging. The lanterns have all come down to be nearer the water.' },
  'reel-handle': {
    'droops': 'The handle’s bowed. Dov says it’s a left-handed one now, and that’s extra.',
    'too-tight': 'The handle squeaks going on, and it takes a mallet to get it off. Dov sells mallets.',
    'too-loose': 'The handle rattles round on its shaft. Dov says there’s no charge for the noise.',
  },
  'salt-shaker-lid': {
    'droops': 'The lid’s gone wavy. The salt comes out at one side, as if it’s pouring tea.',
    'too-tight': 'The lid squeaks when it comes off. There’s a mallet by the salt. People think it’s for the fish.',
    'too-loose': 'The lid rattles. You shake the salt, and it sounds like a very small tambourine.',
  },
  'queue-post-tops': {
    'droops': 'The tops have slumped down over the posts, like hats on a hot day.',
    'too-loose': 'The tops rattle when the rope moves. The queue has started doing it on purpose.',
  },
  'big-wheel-gear': {
    'droops': 'The gear has a sag in it. The big wheel slows down near the top, as if to look at the view.',
    'too-tight': 'The gear squeaks once every time round. Olwen has put the mallet in the act.',
  },

  // The allotments.
  'hose-joint': {
    'droops': 'The joint is drooping. The hose has taken to watering your shoes.',
    'too-tight': 'The joint squeaks going on, and comes off with a mallet. The marrow doesn’t care for the noise.',
    'too-loose': 'The joint rattles when the hose is on. The marrow gets most of it. The path gets the rest.',
  },
  'marrow-cradle': { droops: 'The cradle’s sagging. The marrow has slid down to one end, and looks very comfortable.' },
  'water-butt-tap': {
    'droops': 'The tap points at the ground a bit more than it did. So does the water, to be fair.',
    'too-tight': 'The tap squeaks when you turn it. There’s a mallet beside it, with a ribbon on.',
  },
  'hive-spacers': { droops: 'The spacers are bending. It’s nine and a half at the top. The bees are being polite about the rest.' },
  'hive-roof-catch': { droops: 'The catch is sagging. The brick is watching it closely.' },
  'seed-drill-wheel': {
    'droops': 'The wheel’s gone a bit square. The carrots will be coming up in groups.',
    'too-tight': 'The wheel squeaks all the way up the row. There’s a mallet in with the seeds.',
  },
  'scarecrow-hand': { droops: 'His hand is drooping. He’s stopped waving. He looks like he’s offering you a crisp.' },
  'station-clock-hand': { droops: 'The long hand is bending. It’s right at half past, when there’s nowhere further to droop.' },

  // The pier.
  'coin-scoop': { droops: 'The scoop is bowing in the middle. The pennies have started to gather there and talk.' },
  'claw-finger': {
    droops: 'The finger’s gone limp. The claw only strokes the bear now. The bear seems happier.',
    snapped: 'The finger’s tied on with string. It picks up the bear very gently, and everybody holds their breath.',
  },
  'ghost-train-jaw': {
    'droops': 'His jaw hangs open all the time now. He looks like he’s just remembered something.',
    'too-tight': 'His jaw squeaks open. There’s a mallet on the floor beside him, which does help the mood.',
    'snapped': 'His jaw is tied up with string, with a bow on top. He looks like he’s had a tooth out.',
  },
  'hook-a-duck-rings': { droops: 'The rings have gone floppy. You can still hook a duck. It takes longer, for both of you.' },
  'fair-organ-keys': { droops: 'The keys are drooping. It plays the whole tune, only a little bit sadder.' },
  'dodgem-corner': { droops: 'Her corner’s sagging. Number seven looks as if she’s been in a fight with a cushion.' },
  'candyfloss-guard': {
    droops: 'The guard is leaning out. The dog has moved to where it’s leaning.',
    snapped: 'The guard’s tied on with string. The string has gone pink. The dog is very interested in the string.',
  },
  'helter-skelter-hooks': {
    droops: 'The hooks are drooping. Now and then a mat slides off, and goes down on its own.',
    snapped: 'The hooks are held up with string. It looks like washing day at the top of a tower.',
  },
  'stall-pegs': {
    droops: 'The pegs are bending. The awning leans further to the left. It must be a good story.',
    snapped: 'The pegs are tied together with string. Bex did the bows. She’s very proud of the bows.',
  },

  // The old station.
  'guards-whistle': {
    'droops': 'The whistle has started to sag. It goes peep, downhill.',
    'sticks-out': 'A corner of the whistle sticks out. Tomasz sits down on one side now.',
  },
  'signal-lever-cap': {
    droops: 'The cap on lever four is slumping. The sock has been asked to stand by.',
    snapped: 'The cap’s tied on with string. There’s a notice about the string.',
  },
  'ticket-machine-gear': {
    'droops': 'Something in there has gone soft. The ticket comes out slowly, and leans on you.',
    'sticks-out': 'One tooth sticks out. Every ticket gets a little notch in it. Arthur says it’s for security.',
  },
  'bench-end-caps': {
    'droops': 'The caps are sagging off the ends. The bench looks like it’s taken its shoes off.',
    'too-loose': 'The caps rattle when you sit down. Arthur says it’s applause.',
  },
  'suitcase-wheel': {
    'droops': 'One wheel is sagging. The suitcase stands at a slant, as if it’s listening for a train.',
    'sticks-out': 'A bit sticks out of one wheel. You can hear it coming. Click. Click. Click.',
  },
  'model-train-coupling': {
    'droops': 'The coupling has gone slack. The carriages still follow the engine, but they think about it first.',
    'sticks-out': 'A bit of the coupling sticks out. The tiny man has looked up from his tiny paper.',
  },

  // The works.
  'works-door-crank': {
    droops: 'There’s a bend in the crank. The door opens when it’s ready, and not before.',
    snapped: 'The crank’s bound up with string, like an arm in a sling. The door’s being very gentle with it.',
  },
  'pattern-drawer-pulls': {
    'droops': 'The pulls are drooping. Twelve surprised faces have turned into twelve sleepy ones.',
    'sticks-out': 'Each of the pulls has a bit that sticks out. Twelve faces, and now they’ve got noses.',
  },
  'skylight-catch': {
    'droops': 'The catch is sagging. The skylight is open a crack, about one beak wide.',
    'too-tight': 'The catch squeaks when it slides, and there’s a mallet under it. The pigeon has moved along a bit.',
    'too-loose': 'The catch rattles in the wind. The pigeon taps back.',
  },
  'canteen-urn-tap': {
    'droops': 'The tap is drooping. The tea comes out at an angle. People have learnt where to stand.',
    'too-tight': 'The tap squeaks, and there’s a mallet by the sugar. It does let everybody know the tea’s up.',
  },
  'belt-roller': {
    droops: 'The roller is sagging. The boxes go down a bit, and then up a bit. They seem to like it.',
    backwards: 'Everything on the belt goes back to where it came from, and has a think.',
  },
  'telescope-focus-knob': {
    'droops': 'The small door is open. There’s a new note on it. “It’s gone soft. So have I. No hurry.”',
    'too-tight': 'The small door is open. There’s a new note on it. “It squeaks. I use a mallet. Gently.”',
    'too-loose': 'The small door is open. There’s a new note on it. “It rattles. The stars look cold.”',
  },

  // The hill.
  'dome-wheel': {
    droops: 'One wheel has a flat side now. The dome goes round with a small bump in it.',
    backwards: 'The wheel goes round the other way. Ida pushes it wrong on purpose now, so it comes out right.',
  },
  'star-map-pins': { droops: 'The pins are drooping. All the stars have slipped down a bit, as if it’s later than you thought.' },
  'walking-stick-foot': {
    'droops': 'The foot’s gone soft on one side. The stick leans, as if it’s waiting for a bus.',
    'too-loose': 'The foot rattles on the path. You always know when Ida’s coming. She says that’s only fair.',
  },
  'lighthouse-door-handle': { droops: 'The handle has started to droop. It opens. You give it a pat on the way through.' },
  'lens-gear': {
    'droops': 'One piece of the gear is sagging. The light goes round with a small bow in it.',
    'too-tight': 'It squeaks, once a turn. There’s a mallet on the top stair. It’s mostly there for company.',
    'snapped': 'One piece is tied up with string. A ton of glass goes round on it, and has made no complaints.',
    'sticks-out': 'One corner sticks out a little. You get to know it. It comes past every time round.',
    'backwards': 'The light goes round the other way now. No boat has noticed. Ida has, and she rather likes it.',
  },
}

/** For anything that has no words of its own. */
const ANYTHING: Record<Showing, string> = {
  'droops': 'It’s drooping a bit. It’s still doing its job.',
  'too-tight': 'It squeaks, and there’s a mallet beside it.',
  'too-loose': 'It rattles. It’s holding, though.',
  'snapped': 'It’s tied up with string. It’s good string.',
  'sticks-out': 'A bit of it sticks out. You could hang a coat on it.',
  'backwards': 'It goes backwards. It gets there all the same.',
}

/** `board` is its board of pegs, when it has one: there are words for each of those going backwards already. */
export function mistakeLook(id: string, showing: Showing, board?: string): string {
  const back = showing === 'backwards' && board !== undefined ? goesBackwards[board]?.words : undefined
  return mistakeWords[id]?.[showing] ?? back ?? ANYTHING[showing]
}

/** What the person whose it is might say, whoever they are. Nobody is cross, and nobody is in a hurry. */
export const kindWords: Record<Showing, readonly string[]> = {
  'droops': [
    'That thing you made me has started to droop. I’ve got quite fond of it. No hurry.',
    'It’s sagging a bit, but it’s still doing its job. I’m the same by about four o’clock.',
  ],
  'too-tight': [
    'It squeaks now. I quite like it. I always know when somebody’s there.',
    'It’s a bit tight, that’s all. I’ve stopped noticing the squeak. I’d miss it.',
  ],
  'too-loose': [
    'It rattles a little. It’s nice to know it’s still there.',
    'There’s a bit of a wobble in it, but it works. You should hear it when it’s windy.',
  ],
  'snapped': [
    'It snapped, so I’ve tied it up with string. It’s good string. It hasn’t moved since.',
    'I gave it a bandage. It’s mended, as far as I’m concerned.',
  ],
  'sticks-out': [
    'There’s a bit that sticks out. I’ve hung my coat on it.',
    'I like the bit that sticks out. It says hello when I walk past.',
  ],
  'backwards': [
    'It goes backwards now. I’ve turned my chair round, and it’s perfect.',
    'It does go the other way. I’ve got used to it. I’d only get it wrong if you changed it.',
  ],
}
