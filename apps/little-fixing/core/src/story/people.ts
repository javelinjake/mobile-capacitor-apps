import type { Month } from '../rules/calendar'
import type { Who } from '../rules/types'
import type { When } from './when'
import { hasBeenToTheBeach, isTideOut } from '../rules/beach'
import { onTheKerb } from '../rules/kerb'
import { isBankHoliday } from '../rules/weather'
import { aboutTheChapters, chapterPeople } from './chapters'
import { gameOffers, gameTalk } from './games'
import { aboutTheVillages, villagePeople } from './villages'
import { after, all, any, asked, beesAreIn, before, between, daysAfter, hasTicket, inMonths, isDay, lit, not, seen, weatherIs } from './when'

/** Something said when nobody needs you. */
export interface Idle {
  /** Nothing here means it is always true. */
  when?: When
  says: string
}

/** Each month has one, from whoever would say it. */
const about = (month: Month, says: string): Idle => ({ when: inMonths(month), says })

/** Wednesday, and it is still out there. And then it is not. */
const isSomethingOut: When = (_, save) => onTheKerb(save) !== null
const hasSomethingUnderArm: When = (_, save) => save.apart.underArm.length > 0

const COAT_WEATHER = inMonths('October', 'November', 'December', 'January', 'February', 'March', 'April')

/**
 * What everybody says when they do not need anything mended. The first three are fine from the first day, though one about
 * something broken stops once it is mended. The rest wait for the story, newest last, so that whoever you talk to most has
 * moved on by the end.
 *
 * You often talk to somebody in the very minute you mended their thing. So a line about what has happened since ("he
 * frightened a plumber this morning") waits until there has been time for it.
 */
export const idle: Record<Who, Idle[]> = {
  'Bex': [
    { says: 'Off you go. Tell me who’s out there. Tell me if they’ve eaten.' },
    { says: 'There are two of us, and I’ve put out five mugs. I like to be ready.' },
    { when: not(COAT_WEATHER), says: 'Take a coat. I know it’s warm. Take it for somebody else.' },
    { when: COAT_WEATHER, says: 'Take a coat. If you’re not cold, take it for somebody who is.' },
    about('March', 'I’ve opened every window in the house. March can come in, as long as it wipes its feet.'),
    // He sleeps once the machine stays put, so there is nothing to ask after that.
    { when: all(asked('washing-machine-foot'), before('washing-machine-foot')), says: 'I’m fine. Has Dev slept? Dev said good morning to a bollard.' },
    { when: after('pattern-drawer-pulls'), says: 'I found the drawing for our bath plug. There’s a note on it. “Good plug.”' },
    ...aboutTheVillages('Bex'),
    // By the time Ida asks for the wheel there have been a few evenings to read in.
    { when: after('dome-wheel'), says: 'I’ve read as far as 2009. She’d got into soup.' },
    { when: daysAfter('lens-gear', 1), says: 'I keep getting up to look out of the window. It keeps coming round.' },
    { when: isSomethingOut, says: 'It’s kerb day. People leave out what’s broken, with a note on. I’ve never once come home with nothing.' },
    { when: hasSomethingUnderArm, says: 'What’s that under your arm? No, don’t tell me. Take it to bits, and then tell me.' },
  ],
  'Len': [
    { when: weatherIs('dry'), says: 'Weather’s holding. It’s got no reason to. But it is.' },
    { when: not(weatherIs('dry')), says: 'Weather’s not holding. I said it wouldn’t. I say it every day, so I was due one.' },
    { says: 'Dad had one rule. Never trust a dry bench. He had others. That’s the one I use.' },
    { says: 'You’re doing all right. I’m not saying it twice.' },
    // Only at home, by the radio: he is out on the bench in between, and after the lever he is always at the tram.
    { when: all(after('radio-knob'), before('tram-lever'), not(between(10, 17))), says: 'Shh. Last over.' },
    { when: all(after('tram-lever'), not(hasTicket)), says: 'Still in my pocket, that ticket. No rush. Come and stand by the stop, and it’s yours.' },
    { when: all(after('tram-lever'), hasTicket), says: 'She pulls to the left past the post office. So do I, these days.' },
    { when: all(seen('last-tram'), daysAfter('lens-gear', 1)), says: 'That was my last run. So was yesterday’s. I’m having a few.' },
  ],
  'Pat': [
    { says: 'Post goes at five. Bring me something to post.' },
    { says: 'I don’t read the postcards. I turn them over to check for damage.' },
    { says: 'Somebody’s mum is having a lovely time in Tenerife. I couldn’t say whose. It’s Kit’s.' },
    about('September', 'It’s all parcels of socks in September. I couldn’t say who’s getting them. It’s everybody.'),
    { when: after('vent-clips'), says: 'Fitz has bought new string. I’m saying nothing. It’s very good string.' },
    ...aboutTheVillages('Pat'),
    { when: all(seen('pat-knew'), before('walking-stick-foot')), says: 'I’ve one going up the hill today. I’ve put a biscuit in it. It’s flat, so it’s a letter.' },
    { when: all(seen('coming-down'), daysAfter('walking-stick-foot', 1)), says: 'She’s had four cups, and she’s told me off about the teapot. Best week I’ve had.' },
    { when: lit, says: 'You could read a postcard by it now, at midnight. If you read postcards.' },
    { when: (_, { day }) => isBankHoliday(day), says: 'It’s the bank holiday, so it’s raining. They’ve had it booked since last August.' },
  ],
  'Wren': [
    { says: 'What’s inside a printer? I only want to look. I’ve got a screwdriver.' },
    { says: 'Do fish know about the tide, or do they think it’s the village that moves?' },
    about('October', 'If you jump in every pile of leaves, there’s always one more pile. I’ve been checking since they started.'),
    { when: before('star-map-pins'), says: 'I’ve got eleven broken things under my bed. I’m not ready to mend them yet.' },
    { when: daysAfter('missing-f', 1), says: 'I check the F every morning. It’s still there. I told it well done.' },
    { when: all(after('tram-lever'), not(lit)), says: 'Who turned the lighthouse off? When I ask, everybody has to go and do something.' },
    { when: seen('wren-joins'), says: 'I did a hook once, all on my own. It was a bit wrong, and then it wasn’t.' },
    { when: daysAfter('lens-gear', 1), says: 'I asked Ida how it works. She didn’t have to go and do something. She just told me.' },
    // Nobody asks you to go. It is only news, and it stops being news once you have been.
    { when: all(inMonths('May'), (_, save) => isTideOut(save) && !hasBeenToTheBeach(save)), says: 'The tide’s gone right out. It’s left things all along the beach, and it isn’t even coming back for them.' },
  ],
  'Marta': [
    { says: 'I came for a summer. Don’t ask me which one.' },
    { says: 'I’ve got four minutes to myself. That’s not a complaint. Four’s quite a lot.' },
    { when: before('belt-roller'), says: 'Wren took the doorbell apart. So if you knock, knock like you mean it.' },
    { when: seen('marta-joins'), says: 'That was your tape gun. It’s mine now. We’ve been through things together.' },
    { when: all(seen('marta-joins'), after('works-door-crank')), says: 'I’ve bought a winter coat. Here, in the village. So I think that’s that.' },
  ],
  'Dev': [
    { says: 'Is it morning? For you, I mean.' },
    { says: 'At four in the morning, everybody’s front door looks the same amount of shut.' },
    { says: 'I’ve had my tea. Or my breakfast. It was toast, so it could be either.' },
    about('June', 'It hardly gets dark at all in June. I’ve been saying good morning since about eleven at night.'),
    { when: seen('dev-joins'), says: 'All those printers, all night long. It’s like having friends who hum.' },
    { when: daysAfter('lens-gear', 1), says: 'It comes round all night, that light. I’ve started nodding back.' },
  ],
  'Mrs Lall': [
    { says: 'You have something on your sleeve. It is plastic. How modern.' },
    { says: 'I do not gossip. I merely sit by the window, with the window open.' },
    { says: 'People ask one how one is. I have begun telling them. They are very surprised.' },
    { when: all(after('music-box-key'), not(seen('lall-tuesday'))), says: 'I play it once a year. You are welcome to ask me why. Nobody does.' },
    { when: all(seen('lall-tuesday'), not(any(isDay('Tuesday'), isDay('Wednesday')))), says: 'I played it again on the Wednesday. I believe I am becoming reckless.' },
  ],
  'Sunita': [
    { says: 'You look like a cheese toastie, love. I’m never wrong. Sit down.' },
    { says: 'Everyone’s got a usual, love. Yours is standing there holding something.' },
    { says: 'I had a man in asking for decaf, love. He was all right. We had a chat.' },
    about('July', 'It’s too hot for soup, love. I’ve made it anyway. We’ll call it something French and have it cold.'),
    { when: after('steam-tap-knob'), says: 'Hear that hiss, love? That’s her saying good morning. She says it to everybody.' },
    { when: seen('sunita-canteen'), says: 'Two kettles now, love. Mum had the one, and ninety people. I don’t know how she stood up.' },
  ],
  'Noor': [
    { says: 'You may stand there. It isn’t a designated standing area, but I’ll allow it.' },
    { says: 'The gulls are required to be quiet after nine. They have been told.' },
    { says: 'A rule is only a way of being kind to somebody you haven’t met yet.' },
    about('August', 'There are four hundred people on that beach, and one sign. I’m considering a second sign.'),
    // There is always a Friday in a week.
    { when: all(daysAfter('lantern-clips', 7), not(isDay('Friday'))), says: 'Eleven people danced on the quay on Friday. I’ve measured it. There’s room for thirty.' },
    { when: seen('noor-unsigns'), says: 'The harbour is open at night. I say it out loud, on my own. It’s open at night.' },
  ],
  'Mags': [
    { when: weatherIs('dry', 'wind'), says: 'Rain by four! I can feel it in my knee! The other knee says sun! We’ll see who wins!' },
    { when: weatherIs('rain'), says: 'Rain! Told you! That’s the left knee! Never wrong! The right one’s not speaking to me!' },
    { when: weatherIs('fog', 'snow'), says: 'Can’t see the end of my own boat! Neither knee said a word about it! I’m having them looked at!' },
    { says: 'Saw a wave off Gannet Point once with a smaller wave on its back! Carrying it! Lovely!' },
    { says: 'I’m not shouting! This is my indoors voice! You should hear me out there!' },
    about('February', 'Sea’s at its coldest in February! I check it every year! With my foot! Coldest yet!'),
    { when: after('net-floats'), says: 'That crab’s moved three feet along the wall! I waved! He’s got nothing BUT hands!' },
    { when: daysAfter('lens-gear', 1), says: 'Went out in the pitch dark, came home by the light! Cried all over my sandwich!' },
  ],
  'Dov': [
    { says: 'Everything’s for sale. Not that. That’s my lunch. Go on, then. Two pounds.' },
    { says: 'Rope’s a pound a yard. Or it’s free, if you’ll listen to me talk about rope.' },
    { says: 'I bought forty left boots once. You wouldn’t believe how many people only need the one.' },
    { when: after('reel-handle'), says: 'I’ve put the nylon on the good shelf. The rope’s sulking.' },
    { when: all(after('works-door-crank'), not(seen('dov-gives-back'))), says: 'I know that place. I carried the machines out myself. I said I’d look after them.' },
    { when: seen('dov-gives-back'), says: 'I gave something away on purpose. I had to sit down. I’d do it again, for a price.' },
  ],
  'Kit': [
    { says: 'I’m only here till I leave. I’ve got a bag packed. It’s quite a small bag.' },
    { says: 'I’ve got a system. It’s getting it wrong really fast, and then doing it again.' },
    { says: 'I’ve never actually been on fire. People always ask.' },
    { when: daysAfter('big-wheel-gear', 1), says: 'I’ve got two jobs now. That’s basically a career. That’s basically two.' },
    { when: seen('kits-plan'), says: 'I’ve looked at the timetable again. I looked at the trains back, this time.' },
  ],
  'Fitz': [
    { says: 'Shh. She’s growing.' },
    { says: 'I talk to vegetables because they listen. You’re listening. Are you quite well?' },
    { says: 'Pat’s tomatoes are perfectly good tomatoes, for people who like that sort of thing.' },
    { when: daysAfter('water-butt-tap', 1), says: 'I slept for nine hours. I had forgotten that one simply lies there.' },
    { when: all(seen('fitz-cup'), daysAfter('marrow-cradle', 2)), says: 'Pat keeps string in the cup. String! In my cup! I go in every day to look at it.' },
  ],
  'Joyce': [
    { when: not(beesAreIn), says: 'Sit down a minute. The bees won’t start without us.' },
    { when: beesAreIn, says: 'Sit down a minute. The bees are all indoors, keeping each other warm. It’s a very good system.' },
    { says: 'There are forty thousand of them, and I know about six. It’s still nice to be recognised.' },
    { says: 'I did the tea at that station for eleven years. Four minutes in the pot. Not three.' },
    about('May', 'Everything comes out at once in May. I’ve told the bees to pace themselves.'),
    { when: all(daysAfter('station-clock-hand', 1), not(seen('joyce-stays'))), says: 'I walked up to the platform this morning. I only went to look at it.' },
    { when: all(seen('joyce-stays'), daysAfter('bench-end-caps', 1)), says: 'I do Tuesdays and Thursdays at the buffet now. And the other ones.' },
  ],
  'Arthur': [
    { says: 'Attention please. This is not an announcement. I’m only saying hello.' },
    { says: 'We apologise for the late running of the toast. This is due to the toaster.' },
    { says: 'Please keep your things with you. I looked after a hat for nine years. It never got over it.' },
    about('December', 'Christmas is running to time this year. Please stand back from the mince pies.'),
    { when: before('ticket-machine-gear'), says: 'No trains today. No trains yesterday. You can’t say we’re not reliable.' },
    { when: daysAfter('ticket-machine-gear', 1), says: 'One train a day. It’s always the same one. I still stand up for it.' },
    ...aboutTheVillages('Arthur'),
    { when: daysAfter('suitcase-wheel', 1), says: 'A passenger has asked to stay. I looked for the form. There’s no form. I said yes.' },
  ],
  'Tomasz': [
    { says: 'I’m not late. I’m early for the next thing.' },
    { says: 'Have you got the time? No, you keep it. I’d only lose it.' },
    { says: 'I ran for a train once and caught it. Wrong train. Lovely day, though.' },
    { when: after('guards-whistle'), says: 'You can do it quietly, you know. Peep. See? That one’s for libraries.' },
    { when: all(seen('tomasz-joins'), daysAfter('belt-roller', 1)), says: 'Pat says I delivered something before it was sent. I’m having that framed.' },
  ],
  'Ines': [
    { says: 'Everyone here steps over the same paving stone. Nobody could tell me why.' },
    { says: 'I asked the way, and got a story, two biscuits and somebody’s opinion of France.' },
    { says: 'There’s a cat everywhere I go. I think it’s one cat. I think it’s following you.' },
    { when: daysAfter('suitcase-wheel', 1), says: 'I’ve unpacked one drawer. One drawer isn’t staying. It’s only tidy.' },
    { when: seen('ines-writes'), says: 'A man asked me for directions, and I knew. I gave him two biscuits.' },
    { when: lit, says: 'I only asked what the lighthouse was. Look what you all did.' },
  ],
  'Olwen': [
    { says: 'Step right up! Mind the step! It’ll hold two hundred kilos, that step. I did the sums.' },
    { says: 'I used to have an act with a horse. The horse did the act. I held on and smiled.' },
    { says: 'Never trust a quiet bearing. Or a quiet child.' },
    ...gameOffers.Olwen,
    about('April', 'Sun, rain, sun, rain, and then a rainbow! That’s not weather, that’s an act! I’d book it!'),
    { when: daysAfter('big-wheel-gear', 1), says: 'Round she goes! I could stand here and watch it all day! I have!' },
    { when: after('fair-organ-keys'), says: 'Twenty years I’ve hummed that tune with a bit missing. I’d forgotten it had a middle.' },
    { when: lit, says: 'There’s a bigger light than mine on this coast again. Never been so pleased to come second.' },
    ...gameTalk.Olwen,
  ],
  'Mr Cole': [
    { says: 'Come in, if you must. It’s marvellous to see you. Don’t tell anyone.' },
    { says: 'The change machine gives you slightly less than you put in. At least it’s honest about it.' },
    { says: 'Somebody laughed in here on Thursday. I’ve written it down.' },
    ...gameOffers['Mr Cole'],
    about('November', 'It’s dark by teatime. Everybody else complains. I’ve never looked better.'),
    { when: daysAfter('ghost-train-jaw', 1), says: 'He frightened a plumber this morning. I have never been prouder of anyone.' },
    { when: seen('cole-unbearable'), says: 'I’ve been whistling. I can’t seem to stop. It’s ghastly. I’m having a lovely time.' },
    ...gameTalk['Mr Cole'],
  ],
  'Ida': [
    { says: 'Don’t fuss. Sit there. Not there.' },
    { says: 'You measure twice. Good. Most people measure once and apologise.' },
    { says: 'I don’t need anything. I need people to stop asking if I need anything. Have you eaten?' },
    about('January', 'Cold air’s the clearest there is. January’s the month for stars. Put a hat on.'),
    { when: all(after('dome-wheel'), before('walking-stick-foot')), says: 'I’ve been looking at the south. There’s a lot going on down there. Somebody might have said.' },
    { when: daysAfter('walking-stick-foot', 1), says: 'I walked past eleven things I made this morning. They’re all still up. I counted twice.' },
    { when: lit, says: 'A drop of oil on Thursdays. Otherwise, leave it be. It knows what it’s doing.' },
  ],
  ...villagePeople,
  ...chapterPeople,
}

/** What a chapter gives somebody to talk about is newer than anything of their own. */
for (const [who, lines] of Object.entries(idle) as [Who, Idle[]][])
  lines.push(...aboutTheChapters(who))
