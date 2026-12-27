import type { PlanId, PlanStage, PlinthId } from '../rules/plan-list'
import type { Who } from '../rules/types'

/** Everything said about the village plans. `rules/plans.json` has the numbers, and none of them is said in here. */

export interface PlanWords {
  /** On the board: “A bench that faces the sea”. */
  name: string
  /** In the middle of a sentence: “the bench”. */
  short: string
  /** Where to find it, once there is something to find. */
  where: string
  /** Pinned up beside the drawing. */
  about: string
  /** Why it wants that plastic and no other. */
  because: string
  looks: Record<PlanStage, string>
  /** The minute the last of it goes in. */
  built: string
  /** Whoever says something about it, once each. */
  thanks: Partial<Record<Who, string>>
}

export const planWords: Record<PlanId, PlanWords> = {
  'bench': {
    name: 'A bench that faces the sea',
    short: 'the bench',
    where: 'On the sea wall, at the harbour',
    about: 'The one we’ve got faces the lighthouse. This one would face everything else.',
    because: 'PETG, because it’ll be sat on, rained on and leant on, and it bends a bit before it breaks.',
    looks: {
      pegs: 'Four pegs and some string, on the sea wall. A gull’s sitting where the bench will be.',
      half: 'Half a bench. You could sit on it, if you were half as wide.',
      done: 'A bench that faces the sea. There isn’t a plate on it. It says “anybody”, in pencil, underneath.',
    },
    built: 'It’s a bench, and it faces the sea. You sit on it, to check. You check for quite a while.',
    thanks: {
      Mags: 'I can sit and look at the sea from OUT of the sea! Never thought of that! Different animal!',
      Ines: 'I sat on your bench until my tea went cold. I think that’s what it’s for.',
    },
  },
  'vane': {
    name: 'A weather vane',
    short: 'the weather vane',
    where: 'On the post office roof',
    about: 'So we can all see which way the wind is, and stop asking Mags’s knees.',
    because: 'ASA, because it’ll be up on a roof for good, and the sun doesn’t get into ASA.',
    looks: {
      pegs: 'A ladder, and a bit of string going up to the post office roof. You decide not to pull it.',
      half: 'There’s a pole on the roof, with an N on it. It’s a start. It’s the right start, if it’s that way.',
      done: 'It’s a gull with a letter in its beak. It turns to face the wind. The real gulls have been to see it.',
    },
    built: 'Up it goes. It swings round, thinks about it, and points at the weather.',
    thanks: {
      Pat: 'That vane’s got a letter in its beak. I couldn’t say who it’s for. I’ve been up and looked.',
      Len: 'Vane says it’s holding. So that’s two of us.',
    },
  },
  'lights': {
    name: 'Lights over the street',
    short: 'the lights',
    where: 'Along the high street, from lamp to lamp',
    about: 'Not for Christmas. For all of the time. Somebody’s underlined “all”.',
    because: 'PETG, because the light shines through it, and a warm bulb doesn’t trouble it.',
    looks: {
      pegs: 'String, from this lamp to that one. It’s only string. You can see what they mean, though.',
      half: 'Half the bulbs are up, and none of them is plugged in. It looks like washing.',
      done: 'Little lights, all the way along the street. They come on by themselves when it gets dark.',
    },
    built: 'That’s the last bulb. Everybody on the street has stopped to look up, and nobody’s said why.',
    thanks: {
      'Dev': 'I come home under those lights. It’s like the street’s waited up.',
      'Mrs Lall': 'One could read by them. One could also see who is out. I merely mention it.',
    },
  },
  'roof': {
    name: 'A roof for the last bus stop',
    short: 'the bus stop roof',
    where: 'At the bus stop, along the high street',
    about: 'There are two a day, and they come together. In between, there’s only weather.',
    because: 'ASA, because it’s for sun and rain, and it’ll have all there is of both.',
    looks: {
      pegs: 'Pegs and string, round the bus stop. Somebody’s waiting inside the string already.',
      half: 'Two posts and half a roof. It keeps the rain off your left side.',
      done: 'The bus stop has a roof on. Two people have let the bus go without them. They were comfy.',
    },
    built: 'The roof’s on. Somebody tips a watering can over it, to see. You’re dry. Everybody claps.',
    thanks: {
      Arthur: 'We’re sorry to announce that the bus is late. You may now hear this in comfort.',
      Tomasz: 'I waited for a bus in there for ten minutes. Lovely. I was only tying my shoe.',
    },
  },
  'beds': {
    name: 'Raised beds anybody can reach',
    short: 'the raised beds',
    where: 'On the grass, at the allotments',
    about: 'High enough that nobody has to kneel. Low enough for Wren, and for anybody sitting down.',
    because: 'PETG, because wet soil leans on it all year round, and PETG doesn’t mind the wet.',
    looks: {
      pegs: 'Pegs and string, in two squares. Fitz has been round them with a spirit level.',
      half: 'Two beds with no sides on one side. The soil’s in a heap, waiting to be asked.',
      done: 'Two beds, at sitting height. There’s always something in them, and a trowel on a string.',
    },
    built: 'The last side goes on, and the soil goes in. Three people are planting things before you’ve stood up.',
    thanks: {
      Joyce: 'I’ve not had to kneel once. The bees come up to it as well. It’s a very good height for a bee.',
      Fitz: 'I have a corner of the raised bed. I am told it is for everybody. It is a very fine corner.',
    },
  },
  'coat': {
    name: 'A new coat for the tram',
    short: 'the tram’s new coat',
    where: 'By the tram stop, on the high street',
    about: 'New panels, in the blue it had when it was new. Len has a photograph.',
    because: 'ASA, because the tram’s out in all weathers, and that blue ought to stay that blue.',
    looks: {
      pegs: 'Tins of blue, on a sheet, by the tram stop. One’s been opened, to see if it’s really blue.',
      half: 'The bottom half of the tram’s blue now. From the pavement it looks finished. Len’s taller than that.',
      done: 'The tins are empty, and the tram isn’t green any more. It’s the blue in the photograph.',
    },
    built: 'The last panel’s on. Len walks all the way round the tram, and then goes round again the other way.',
    thanks: {
      Len: 'Dad drove her in that blue. I’d forgotten it. No. I hadn’t.',
      Kit: 'I didn’t know which tram it was. There’s one tram. I still didn’t know.',
    },
  },
  'slide': {
    name: 'A slide by the flats',
    short: 'the slide',
    where: 'By the flats, on the high street',
    about: 'Asked for by W., and by eleven other people in the same handwriting.',
    because: 'TPU, because it’s soft to land on, and nobody ever bumped their knee on a cushion.',
    looks: {
      pegs: 'Pegs and string, by the flats. Wren’s been down it anyway. It’s flat. It took a while.',
      half: 'All the steps up, and nothing down the other side. There’s a chair in the way, and a sign: “NOT YET”.',
      done: 'A slide. The sign says it’s for anybody under ninety. Somebody’s crossed out “under”.',
    },
    built: 'That’s the slide. There’s a queue. You’re fourth in it.',
    thanks: {
      Wren: 'I’ve been down it a hundred and six times! It’s the same every time! It’s BRILLIANT every time!',
      Marta: 'I had four minutes, so I went down the slide. Then I had three, and I went again.',
    },
  },
  'stones': {
    name: 'Stepping stones to the sandbank',
    short: 'the stepping stones',
    where: 'At the far end of the sea wall, by the telescope',
    about: 'So you can walk out there and back, and Mags can finish her sandwich.',
    because: 'ASA, because the sun’s on them all day, and nothing’s going to give them any shade.',
    looks: {
      pegs: 'A string goes out over the water, with a peg on the end. It’s a long way for a peg.',
      half: 'Stones, going out as far as the middle. Then there’s only sea. Somebody’s left one shoe.',
      done: 'Stepping stones, from the end of the wall to the sandbank. They’re all one good step apart.',
    },
    built: 'That’s the last stone. You can walk to the sandbank now. The sea goes round, and doesn’t seem to mind.',
    thanks: {
      Mags: 'You WALKED out there! I watched you! Dry feet and everything! I had my whole sandwich!',
      Noor: 'I’ve put up a sign for the stones. It says “Please”. I couldn’t think what else it needed.',
    },
  },
  'bandstand': {
    name: 'A bandstand',
    short: 'the bandstand',
    where: 'At the end of the pier',
    about: 'There’s a band. There are four of them, they’re quite good, and they’ve only got a shed.',
    because: 'ASA, because there’s nothing out there to hide from the sun behind, except the bandstand.',
    looks: {
      pegs: 'Pegs, in a ring, at the end of the pier. The string hums a bit when it’s windy.',
      half: 'A round floor and some posts. Somebody’s stood in the middle and sung, to see. It’s got something.',
      done: 'The bandstand. There’s a tune on Wednesday and Sunday evenings, if it’s dry. Bring a coat.',
    },
    built: 'The roof’s on. Somebody plays one long note, very quietly, and the whole pier stops to hear it.',
    thanks: {
      'Olwen': 'A bandstand! On MY pier! I did a turn on it when nobody was looking! I took a bow!',
      'Mr Cole': 'They played something cheerful on the bandstand. I hated it. I’ve asked them to play it again.',
    },
  },
  'path': {
    name: 'A footpath over the hill',
    short: 'the footpath',
    where: 'On the hill, below the observatory',
    about: 'Straight over, from Ida’s side to the allotments. It’s how everybody went, before the hedge.',
    because: 'PETG, because the pegs and clips have to bend when they’re trodden on, and spring back.',
    looks: {
      pegs: 'Pegs and string, going off over the hill. Somebody’s tied a bit of wool on, so you can find it.',
      half: 'There’s a path as far as the brow. After that it’s an opinion.',
      done: 'The path goes over the hill, and comes out by the allotments. The post says “Fitz’s, 4 mins. Tea.”',
    },
    built: 'That’s the last peg. The path goes all the way over now, and there’s a stile at each end.',
    thanks: {
      Ida: 'I’m at the allotments in four minutes. It used to take me thirty years.',
      Fitz: 'Ida comes over the hill now, and looks at my marrows. She says nothing. It is very stirring.',
    },
  },
  'small-village': {
    name: 'The village, very small',
    short: 'the small village',
    where: 'By the railings, on the high street',
    about: 'All of it, up to your ankles. One for every place that’s been put right.',
    because: 'PLA, because it’s small and fiddly, and nothing else comes out as neat.',
    looks: {
      pegs: 'Pegs and string, by the railings. It’s a plan of the village, or somebody’s dropped some string.',
      half: 'A very small street, with no houses on it yet. An ant’s having a look round.',
      done: 'The village, up to your ankles. You look for your own house. You’re not in. You’re out here.',
    },
    built: 'That’s the village, very small. When you finish another place, there’ll be a small one of that too.',
    thanks: {
      Wren: 'There’s a tiny US in the tiny village! I looked in the window and I was OUT!',
      Bex: 'They’ve made our house. It’s this big. I’ve put a crumb out, in case anybody’s hungry.',
    },
  },
  'plinth': {
    name: 'Something for the empty plinth',
    short: 'the plinth',
    where: 'On the old quay, at the harbour',
    about: 'There’s been nothing on it for as long as anybody can remember. You’re to say what goes there.',
    because: 'Nylon, because it’s going to be there longer than any of us, and nylon doesn’t wear out.',
    looks: {
      pegs: 'Pegs and string, all round the plinth. Somebody’s been up on it, for size, and left a footprint.',
      half: 'There’s something on the plinth, under a sheet. You can see the feet, if it has feet.',
      done: 'Somebody’s polished it. It’s only been up a little while, and it’s got a shiny patch where people pat it.',
    },
    built: 'The sheet comes off. Nobody makes a speech. Then everybody does, a bit, all at once.',
    thanks: {
      Dov: 'I’d have given you forty pounds for that plinth, empty. I’d want paying to take it off you now.',
      Pat: 'I’ve put it on the postcards. I don’t read postcards, but I’ll look at the front of that one.',
    },
  },
}

/** What can go on the plinth, and what you see there once it is up. */
export const plinthWords: Record<PlinthId, { name: string, about: string, done: string }> = {
  'gate-handle': { name: 'A gate handle', about: 'Where it all started. It’d be six feet tall.', done: 'A gate handle, six feet tall. “IT WAS ONLY A SMALL JOB”, it says. People shake hands with it.' },
  'tram': { name: 'A tram', about: 'It’d be the only one in the village that’s ever still.', done: 'A tram, on a plinth. It’s the only one that’s never late. Len salutes it, when he thinks he’s alone.' },
  'cat': { name: 'A cat', about: 'Everybody thinks it’s theirs. It’d save arguing.', done: 'The cat, much bigger. “EVERYBODY’S”, it says. The real one sits beside it, for you to compare.' },
}

/** Beside the plinth, from the morning after the light and until there are any pegs. */
export const EMPTY_PLINTH = 'A plinth, with nothing on it. It was under the nets all this time. “IN MEMORY OF”, it says, and stops.'
/** The slide with somebody on it, and the bandstand with the band in. */
export const SLIDE_BUSY = 'There’s somebody on the slide. There’s somebody behind them, too, and somebody behind that.'
export const BENCH_TAKEN = 'Somebody’s on the bench, looking at the sea. They’ve moved up, in case.'
export const BAND_PLAYING = 'The band’s playing. It’s a slow one. Two people are dancing, and one of them’s holding the chips.'
/** The stepping stones and the way to somewhere Mags has not asked you to yet. */
export const NOT_ASKED_YET = 'The stepping stones go out to Mags’s sandbank. It’s polite to wait until you’re asked.'

export const SEE_THE_PLANS = 'Look at the village plans'
/** The first morning the board is up. */
export const boardIsUp = 'There’s a board up in the post office: “THINGS WE’D LIKE”. There are twelve, and no dates on any of them.'
/** For the line at the bottom. */
export const NEW_BOARD = 'There’s a board up in the post office'
export const takeThemTo = (short: string, prints: number): string => `Take ${prints === 1 ? 'a print' : `${prints} prints`} to ${short}`

/** What a press of A does at the place. */
export const planLabels = {
  building: (short: string) => `See to ${short}`,
  done: (short: string) => `Look at ${short}`,
}
