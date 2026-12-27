import type { AwayJob } from './types'

/** The first twelve things to come in an envelope, by part. */
export const firstTwelve: Record<string, AwayJob> = {
  'tap-handle': {
    thing: 'the end of the tap',
    carry: 'the tap handle',
    sent: 'The top end of a tap, wrapped in a napkin. The handle that goes on it isn’t there.',
    causes: [
      'The handle’s come away from our tap. We’ve been turning it with a spoon. It’s a good spoon, but it’s tired.',
      'Somebody borrowed our tap handle for a tap of their own. We’ve seen it. It looks very happy there.',
      'Our tap handle went down the plughole. We listened to it go. It took some time.',
    ],
    measured: 'That’s what it goes on. There’s tea on the napkin, so they got the tap open somehow.',
    works: [
      'The tap works! We’ve all had a go. The spoon’s been given its old job back, and a short speech.',
      'It’s on, and it holds. We’ve had eleven cups of tea, just to be sure of it.',
    ],
    wrong: 'The handle’s gone all limp. It hangs down over the sink like somebody looking for a ring.',
    mistakes: { 'too-loose': 'It works! It’s a bit loose, so the tap nods when you walk past. We’ve all started nodding back.' },
  },
  'cuckoo-gear': {
    thing: 'the cuckoo clock',
    carry: 'the clock gear',
    sent: 'The back of a cuckoo clock, and a very small gear with no teeth to speak of. The cuckoo’s asleep.',
    causes: [
      'Our cuckoo came out at noon and hasn’t gone back in. It just looks at us. We’ve started closing the door.',
      'Somebody overwound the cuckoo clock. It did all twelve in one second, and then there was a smell.',
      'Our cuckoo’s stuck behind its little door. We can hear it in there at noon, clearing its throat.',
    ],
    measured: 'The bore, and then right across the teeth, or where the teeth were. The cuckoo opened one eye.',
    works: [
      'Cuckoo! On the hour, every hour. We’d forgotten how much we didn’t miss it. We’re delighted.',
      'It came out at noon, right on time, and bowed. We hadn’t known that it could bow.',
    ],
    wrong: 'The teeth went at a quarter to six. The cuckoo got halfway through the first “cuck”.',
    mistakes: { backwards: 'It works! The cuckoo comes out tail first now. We all say good afternoon to its tail.' },
  },
  'piano-feet': {
    thing: 'the piano foot',
    carry: 'the piano feet',
    sent: 'One hard little cup, polished flat underneath. There’s a photograph of a piano, a bit blurred.',
    causes: [
      'Our piano’s feet have worn smooth. It plays a waltz in one corner, and takes the bow in another.',
      'Somebody waxed the floor under the piano. By the second verse it was in the kitchen.',
      'Our piano got away again on Sunday. We found it in the porch, looking out.',
    ],
    measured: 'As wide as that, and there are four. You can see from the marks that it’s been getting about.',
    works: [
      'The piano hasn’t moved in a week. Now it’s only the singing that wanders.',
      'It stayed put for the whole of a polka. Two of the dancers ended up in the porch instead.',
    ],
    wrong: 'The piano set off again in the slow part. We walked beside it until the end.',
    mistakes: {},
  },
  'weathercock-tail': {
    thing: 'the weathercock',
    carry: 'the weathercock’s tail',
    sent: 'A metal bird with no tail, in a lot of newspaper, and a photograph from when it had one.',
    causes: [
      'Our weathercock has lost its tail. Now it points at whoever’s talking, and it’s making us nervous.',
      'The weathercock’s tail blew off in the night. A gull’s been seen with it. The gull looks marvellous.',
      'Somebody took the tail for a fan, and somebody sat on the fan. The weathercock hasn’t faced us since.',
    ],
    measured: 'That’s the bar it sits on. For the rest, there’s only the photograph, and a brick in it.',
    works: [
      'It’s pointing at the weather again! There’s a lot of it. We hadn’t been told.',
      'The tail’s up. The bird looks two years younger, and it’s been showing off to the chimney.',
    ],
    wrong: 'The tail had folded up by teatime. The bird says that the wind’s coming from the pudding.',
    mistakes: { 'sticks-out': 'It works! There’s a bit sticking out of the tail, and a robin’s taken it as a kindness.' },
  },
  'puppet-hook': {
    thing: 'the puppet',
    carry: 'the puppet hook',
    sent: 'A puppet dragon in a sock. There’s a snapped hook on the top of its head, where the strings go.',
    causes: [
      'Our dragon’s hook has snapped, so he’s been lying down for the whole show. He’s had wonderful reviews.',
      'The hook went as the dragon was taking off. He’s been a carpet since then, but his heart’s not in it.',
      'Somebody hung a coat on the dragon’s hook. A wet one. He’s been very brave about it.',
    ],
    measured: 'That’s as wide as the hook has to be. The dragon watched all through. He’s got lovely eyes.',
    works: [
      'The dragon’s up! He flew twice round the lamp, and a man in the front row lost his hat.',
      'He’s back on his hook, and he’s learned to dance. It’s mostly the one leg, but we cried.',
    ],
    wrong: 'The hook had stretched like toffee by the second act. The dragon flew lower and lower, and then walked.',
    mistakes: { snapped: 'The hook snapped in the wedding scene, so we’ve tied him up with string. The bride says that it suits him.' },
  },
  'flask-cap': {
    thing: 'the tea flask',
    carry: 'the flask cap',
    sent: 'The neck of a very old tea flask, and half a cap. It still smells of a walk somebody went on.',
    causes: [
      'We dropped the cap of the big tea flask over the edge. It bounced for longer than you’d think.',
      'Somebody screwed down our flask cap as if they meant it. Now there are two halves of a cap, and cold tea.',
      'The dog ate our flask cap. The dog’s very well. The tea isn’t.',
    ],
    measured: 'Right across the rim. It’s been washed so often that the picture on the side is mostly a rumour.',
    works: [
      'Hot tea, at the top of the hill, at last. We drank it in silence. Then we all talked at once.',
      'The cap fits. We turned it upside down over somebody’s hat, to prove it. The hat’s dry.',
    ],
    wrong: 'The cap had gone soft by ten o’clock. It looked like a small tired beret, and the tea got out under it.',
    mistakes: {
      'too-tight': 'It works! It’s very tight, so whoever gets it open has the first cup. There’s a list, and some training.',
      'too-loose': 'It works! It’s a bit loose, so we carry the flask like a baby. It’s made us all much gentler.',
    },
  },
  'jar-opener': {
    thing: 'the jar opener',
    carry: 'the jar opener',
    sent: 'Half of a jar opener, gone hard with age, and a jar of pickled onions. The jar’s still shut.',
    causes: [
      'Our jar opener split down the middle, over the onions. The onions are winning.',
      'Somebody left the jar opener on the stove. It’s half its old self now, and it can’t open anything.',
      'We’ve eaten nothing but what’s in packets since the jar opener went. We can see the jam. It can see us.',
    ],
    measured: 'That’s right across the lid. The other half would be the same as this one, if there were one.',
    works: [
      'It opened the onions! It opened the jam! We got carried away. Everything’s open. Please come to supper.',
      'Pop! That was the beetroot. We’ve waited since the summer to hear that. The curtains will wash.',
    ],
    wrong: 'It went round and round on the lid, and never got hold. The onions have seen it all now.',
    mistakes: { 'sticks-out': 'It works! There’s a bit that sticks out, and it’s just right for the lid of the mustard. Did you know?' },
  },
  'sundial-hand': {
    thing: 'the sundial',
    carry: 'the sundial hand',
    sent: 'A rubbing of a sundial, in green crayon, and the stump of the hand that used to stand up on it.',
    causes: [
      'A goose sat on our sundial and bent the hand. It’s been half past goose here ever since.',
      'The hand’s snapped off our sundial. We’ve been taking turns to stand in the middle and point.',
      'Somebody hung a bicycle on the sundial. It’s been lunchtime for a month. We’ve got rather fat.',
    ],
    measured: 'That’s the slot that it stands in. According to the crayon, it’s ten past a worm.',
    works: [
      'It’s ten to four! We’ve all been out to look. By the time everybody had looked, it was four.',
      'The sundial’s right again. It turns out that we’ve been having breakfast in the afternoon.',
    ],
    wrong: 'The hand had flopped over by noon. It says that it’s always nearly bedtime, and some of us believed it.',
    mistakes: { snapped: 'The hand snapped when a pigeon landed on it. It’s bound up with string. We’re a minute slow, and don’t mind.' },
  },
  'toffee-gear': {
    thing: 'the toffee machine',
    carry: 'the toffee gear',
    sent: 'A gear in a paper bag. It’s lost all its teeth, and so has whoever last chewed the toffee on it.',
    causes: [
      'The toffee machine’s stopped in the middle of a batch. There’s one toffee. It’s the size of a bath.',
      'Somebody put nuts in the toffee machine without telling it. It got as far as the second nut.',
      'The gear’s gone in our toffee machine. We’ve been pulling it by hand, and now we’re all quite close.',
    ],
    measured: 'The bore, and the teeth it hasn’t got. It took a while. The callipers didn’t want to leave.',
    works: [
      'It’s turning! There’s toffee! Nobody can say anything else, or anything at all, until about Tuesday.',
      'Forty times a minute, just as it should. The dentist came to look, and shook our hands for a long time.',
    ],
    wrong: 'The gear went soft in the first batch. It’s in there somewhere. One of those toffees will be a surprise.',
    mistakes: {
      'too-tight': 'It works! It’s a bit tight, so it squeaks. Children can hear the toffee coming from three streets away.',
      'backwards': 'It works! It goes backwards, so the toffee comes out unwrapped, and gets on with itself. Nobody’s sorry.',
    },
  },
  'music-box-dancer': {
    thing: 'the music box',
    carry: 'the dancer',
    sent: 'A little pin on a spring, and half a dancer: one arm, one leg, and a very determined look.',
    causes: [
      'The dancer in our music box has split in half. The other half’s behind a wardrobe. We’ve heard humming.',
      'Somebody shut the lid of the music box in the middle of the tune. The dancer was still up.',
      'Our dancer kicked too high, after all these years, and lost a side. The tune plays to an empty floor.',
    ],
    measured: 'That’s the pin. The other half would have been the same as this one, only looking the other way.',
    works: [
      'The dancer went round and round, and three people had something in their eye. One was the plumber.',
      'They’re dancing! We’ve had the lid up all week. We’re all a bit sick of the tune, and very happy.',
    ],
    wrong: 'The dancer’s begun to lean. By the last verse they’re lying down. It’s very modern, and not what we had.',
    mistakes: { 'sticks-out': 'It works! There’s a bit sticking out, so it goes tick on every turn. The dancer’s learned the castanets.' },
  },
  'shower-hooks': {
    thing: 'the shower hook',
    carry: 'the shower hooks',
    sent: 'A bent bit of wire, and a sketch of a shower with somebody looking very surprised in it.',
    causes: [
      'The hooks on our shower curtain gave up, all at once, on a Saturday. We’d rather not say who was in it.',
      'We’ve been holding the shower curtain up with pegs. Then it’s the pegs that go, and somebody screams.',
      'Somebody thought that the shower curtain was a cape. It was a very good cape. It isn’t up any more.',
    ],
    measured: 'That’s the rail they hang from. There are five to a set, and the sketch has a sixth person in it now.',
    works: [
      'The curtain’s up, and it’s staying up. We’re all much cleaner, and a good deal more private.',
      'Five hooks, one curtain, no screams. We’ve started singing in there again. Sorry about that.',
    ],
    wrong: 'The hooks had stretched by the weekend. The curtain came down very slowly, like the end of a play.',
    mistakes: {},
  },
  'stilt-feet': {
    thing: 'the end of the stilt',
    carry: 'the stilt feet',
    sent: 'The bottom inch of a stilt, sawn off to show you. That one’s going to be shorter than the other.',
    causes: [
      'Our stilts have no feet left. We came down the hill on Friday a good deal faster than we went up it.',
      'We lost a stilt foot in a cattle grid. The rest of the parade went round us, very politely.',
      'Somebody’s been using the feet from our stilts as egg cups. We’ve got nice eggs, and bruises.',
    ],
    measured: 'That’s the pole. They did say that it was a long way down. They’ve underlined “long”.',
    works: [
      'Up, and along, and nobody fell in the pond! It was a first for the parade, and a bit of a shame for the pond.',
      'The feet hold. We walked right through town, looking in at upstairs windows. People are very tidy.',
    ],
    wrong: 'The feet had gone hard and shiny, or soft and flat. We can’t agree which, because we were all lying down.',
    mistakes: { 'too-loose': 'They work! They’re a bit loose, so we go “flap” at every step. Small children follow us. It’s lovely.' },
  },
}
