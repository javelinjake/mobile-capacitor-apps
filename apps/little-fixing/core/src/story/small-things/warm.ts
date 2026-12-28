import type { WarmWords } from './types'

/** Something you mended has frozen up, and somebody has the kettle on. The flask has a cup on it that you printed. */
export const warm: Record<string, WarmWords> = {
  'warm-tap': {
    hint: 'The butt’s frozen. Bex has the kettle on',
    did: 'thawed out the water butt',
    gives: 'The water butt’s frozen solid at the allotments. Here, a flask. It’s got your cup on it. Mind, it’s hot.',
    take: 'Take the flask to the water butt, before it cools',
    hot: 'You pour it over the tap. It creaks, it drips, and it goes. You and Joyce have what’s left.',
    cool: 'It’s hardly warm now, but nor is the tap for long. You hold it in your glove a while. There it goes.',
  },
  'warm-letters': {
    hint: 'The letterbox is stuck. Sunita has a flask',
    did: 'thawed out Mrs Lall’s letterbox',
    gives: 'Mrs Lall’s letterbox has frozen, with half a letter in it. Take her this. The biscuit’s for you.',
    take: 'Take the flask to the letterbox, before it cools',
    hot: 'One slosh, and the flap swings. The letter falls in. “It’s for next door,” says Mrs Lall, through the slot.',
    cool: 'It’s gone cool. You breathe on the hinge as well, and between you it lets go. The letter was a bill.',
  },
  'warm-signal': {
    hint: 'The signal’s frozen. Fitz has a flask',
    did: 'thawed out the signal lever',
    gives: 'Arthur’s signal’s stuck at STOP, and everybody’s stopping. This was for my feet, but he can have it.',
    take: 'Take the flask to the signal lever, before it cools',
    hot: 'Steam everywhere. Arthur pulls the lever, and over it goes, with a clonk. Up the line, somebody cheers.',
    cool: 'It’s only a warm flask now. You hug the lever with it. Arthur looks away, and then it goes over with a clonk.',
  },
  'warm-crane': {
    hint: 'The crane won’t start. Dov has a flask',
    did: 'thawed out the crane',
    gives: 'Crane’s frozen. Noor’s got a crate half way up, and it’s got the biscuits in. Take this. Run, if you do run.',
    take: 'Take the flask to the crane, before it cools',
    hot: 'You warm the switch with the first cup, and Noor with the second. Down come the biscuits, very slowly.',
    cool: 'It’s cold tea by now, near enough. It turns out the switch likes cold tea. Down come the biscuits.',
  },
  'warm-dome': {
    hint: 'The dome won’t turn. Mr Cole has a flask',
    did: 'thawed out the dome',
    gives: 'Dr Ida’s dome has frozen. She’s had the same bit of sky since Monday. Take her this, with my regards.',
    take: 'Take the flask to the dome, before it cools',
    hot: 'The ice slides off the wheel all in one go, and the dome comes round. There’s a whole new bit of sky in it.',
    cool: 'It takes all of it, and some rubbing. Then the dome groans, and comes round. Ida waves at a star she knows.',
  },
  'warm-bell': {
    hint: 'The fog bell’s frozen. Kit has a flask',
    did: 'thawed out the fog bell',
    gives: 'Fog bell’s frozen. It goes thud, and boats don’t know what thud means. That’s chip shop tea. It’ll shift it.',
    take: 'Take the flask to the fog bell, before it cools',
    hot: 'One cup on the bell, and it goes clang. The other cup you drink. You feel your eyebrows move.',
    cool: 'It’s gone cold, and it still takes the ice off. You don’t drink the rest. You do wonder about it, though.',
  },
  'warm-ducks': {
    hint: 'The ducks are frozen in. Len has a flask',
    did: 'thawed out the ducks',
    gives: 'Olwen’s duck pond’s frozen, with them all still in it, smiling. I’ve done you a flask.',
    take: 'Take the flask to the duck pond, before it cools',
    hot: 'You pour it round the edge. One duck comes loose, and then all of them, and off they go round the pond.',
    cool: 'It’s cooled, so it’s one duck at a time. Olwen says each one’s name as it goes. They’re all called Susan.',
  },
  'warm-vent': {
    hint: 'Pat’s greenhouse is stuck. Marta has a flask',
    did: 'thawed out the roof of Pat’s greenhouse',
    gives: 'The window in Pat’s greenhouse roof is frozen open, and there are lemons in there. Take this up. It’s hot.',
    take: 'Take the flask to Pat’s greenhouse',
    hot: 'You pour it along the edge, and your clips let the window down as gently as you like. The lemons steam up.',
    cool: 'It’s not hot any more, but it does it, one clip at a time. You stay until the glass has steamed up again.',
  },
}
