import type { RoomId } from '../places/types'
import type { FinishId, Save, Who } from '../rules/types'

/** Presents, in words: what everybody lets slip, what they say when you get it right, and what you see of it afterwards. */
export interface PresentWords {
  /** What they say when they have nothing else to say, and you have a drawing or two at home. It has to point at the one thing they would love, and at what it should be in if they mind. */
  hint: string
  /** The very thing. */
  love: string
  /** The first thing you hold out that is not. After that they are as kind as anybody. */
  notMine: string
  /** Where it stands for good: something you can look at in their place, and what there is to see. */
  stands: { room: RoomId, on: string, says: string }
}

export const presentWords: Partial<Record<Who, PresentWords>> = {
  'Arthur': {
    hint: 'I do like my toast standing up. Smartly, you know. In a row. In something wooden.',
    love: 'Well, I never. Every slice on its own platform. I shall announce breakfast.',
    notMine: 'Very smart. It isn’t on my timetable, though, and nor am I on its. You have it back.',
    stands: { room: 'station', on: 'ticket-office', says: 'There’s a wooden toast rack on the ticket shelf. The toast leaves in order.' },
  },
  'Dev': {
    hint: 'The big light wakes everybody up. What I want is a tiny lamp that’s only on when it’s dark.',
    love: 'It’s on. It’s on, and it’s not even plugged in. I can see my own biscuits.',
    notMine: 'Cheers. I’d only tread on it coming in, though. I come in at the wrong end of the day.',
    stands: { room: 'flats', on: 'clocks', says: 'The little lamp’s in with the alarm clocks. It’s the only one of them with any tact.' },
  },
  'Mrs Lall': {
    hint: 'My music box has nobody to dance to it. A bird, I always think. A shiny one.',
    love: 'Oh. She’s in time. Do you see? She is exactly in time. Thank you, dear.',
    notMine: 'How kind. I have nowhere it would feel at home, and one can tell. You keep it, dear.',
    stands: { room: 'flats', on: 'lalls-window', says: 'A silver bird, on the sill, dancing. The tune’s slow. She’s waiting for it.' },
  },
  'Wren': {
    hint: 'I had a mouse. It had proper legs. It walked off, and I was proud of it, but I miss it.',
    love: 'IT WALKS. Look. It’s walking. I’m not going to take it apart. I’m not. Not today.',
    notMine: 'I’d take it apart. I’m only telling you so you’re not sad after.',
    stands: { room: 'flats', on: 'drawers', says: 'A mouse, walking up and down the drawers. It has a sign: “Do not take apart. Wren.”' },
  },
  'Tomasz': {
    hint: 'I can mend an engine. I cannot boil an egg. Always too long. Nothing here goes ping.',
    love: 'Three minutes, and ping. This is engineering. Tomorrow, I have an egg like a normal person.',
    notMine: 'It’s well made. I look for the problem it solves. I think it’s somebody else’s problem.',
    stands: { room: 'station', on: 'urn', says: 'There’s an egg timer beside the urn. It’s gone ping thirteen times. No tea yet.' },
  },
  'Sunita': {
    hint: 'Forty cups, and nothing to stir with. They walk. I’d like one spoon too shiny to walk off with.',
    love: 'Look at it! That’s not for customers. That’s for me, and the good sugar.',
    notMine: 'Oh, lovely. It’d be full of sugar by dinner time, though. You find it a proper home.',
    stands: { room: 'cafe', on: 'tea-table', says: 'One very shiny spoon, in a jar of its own. A label says “Look, don’t stir”.' },
  },
  'Len': {
    hint: 'They made little ones, once. The number 12. Wood, they were. Mine went down a drain in 1961.',
    love: 'That’s her. That’s the 12. Go on. Leave me with it a minute.',
    notMine: 'That’s a nice bit of work. I wouldn’t know what to say to it. You hang on to it.',
    stands: { room: 'cottage', on: 'jigsaw', says: 'The number 12, in wood, parked by the jigsaw. It’s facing the harbour.' },
  },
  'Marta': {
    hint: 'Somebody eats the biscuits. I say no names. She is seven. I need a thing with a lock.',
    love: 'Ha! Three numbers. She will need until Thursday. Thank you.',
    notMine: 'Very good. But in my flat a thing has a job, or it goes in the cupboard. Not this one.',
    stands: { room: 'flats', on: 'suitcase', says: 'Marta’s biscuit tin, locked. There’s a note from Wren on it: “Is it 111?”' },
  },
  'Mags': {
    hint: 'I had a boat in the bath, as a girl. Sort of speckled, like the beach. Best one I ever had.',
    love: 'Would you look at that! She’s got a better line on her than mine. What’ll I call her?',
    notMine: 'Ha! That’d be over the side by Thursday. Everything is. You keep it dry.',
    stands: { room: 'harbour', on: 'pots', says: 'A little speckled boat, tied to a lobster pot. It’s called “Bath Night”.' },
  },
  'Pat': {
    hint: 'I’ve lost my glasses. They’re on my head, aren’t they? They want a place of their own. A shiny one.',
    love: 'Well, that’s got a better nose than I have. I’ll see it from right across the room.',
    notMine: 'That’s lovely, that is. I’d put it down and never see it again. Best you have it.',
    stands: { room: 'post-office', on: 'kettle', says: 'The glasses stand’s by the kettle, very shiny. The glasses are on Pat’s head.' },
  },
  'Mr Cole': {
    hint: 'I have tried to be frightening for thirty years. Do you know what makes people jump? Poultry.',
    love: 'I squeezed it. I screamed. It’s the finest thing I own. Do not tell the ghost.',
    notMine: 'It’s charming. That’s the trouble. I can’t have anything charming in here.',
    stands: { room: 'arcade', on: 'fortune', says: 'There’s a rubber chicken on the fortune teller. “You will be surprised,” it says.' },
  },
  'Joyce': {
    hint: 'They won’t keep still to be looked at, bees. I’d love one that did. All shiny, like they are in the sun.',
    love: 'Oh, isn’t she good? Look at her, not going anywhere. I’ll introduce her to the others.',
    notMine: 'Oh, that’s nice. The bees wouldn’t know what to make of it, though, and nor would I.',
    stands: { room: 'allotments', on: 'spare-hive', says: 'A shiny bee, sitting on the spare hive. She’s got the place to herself.' },
  },
  'Bex': {
    hint: 'I still look for it before I go to sleep, you know. The lighthouse. I’d have a small one, for the dark.',
    love: 'Oh. Oh, look at it going round. That’s it. That’s going where I can see it.',
    notMine: 'I love it. I love that you made it. It’s not me, though, is it? You keep it.',
    stands: { room: 'kitchen', on: 'table', says: 'The little lighthouse, in with the mugs. Bex takes it up to bed. She says she doesn’t.' },
  },
  'Ines': {
    hint: 'I’ve got a key now. To an actual front door. It’s on a bit of string. It deserves wood, at least.',
    love: 'It’s got a door on it. For my door. I’m going to go home just to use it.',
    notMine: 'It’s lovely. I’ve only the one suitcase, and it’s particular. It’s for somebody else, that.',
    stands: { room: 'cafe', on: 'window-seat', says: 'A key on the window seat, on a ring with a little wooden door. Somebody’s stopping.' },
  },
  'Ida': {
    hint: 'I write one every week. Postcards. All over the floor. They ought to stand up, in something wooden.',
    love: 'Room for twelve. I had better get on and post some, then. Hadn’t I?',
    notMine: 'That’s very well made. I would only measure it. It ought to go to somebody who won’t.',
    stands: { room: 'dome', on: 'postcards', says: 'The postcards are stood up in a wooden holder. There’s one gap. She’s posted it.' },
  },
  'Dov': {
    hint: 'Stocktaking. I get to forty boots, somebody says hello, and I start again. I could do with help counting.',
    love: 'It counts? And it’s a frog? I’ve been doing this on my fingers since 1998.',
    notMine: 'It’s good. I haven’t got a shelf for it, though, and I’ve got a shelf for everything.',
    stands: { room: 'chandlery', on: 'stuffed', says: 'A frog, next to the badger. It says 40. That’ll be the boots.' },
  },
  'Olwen': {
    hint: 'I began on the gallopers! Wooden horses, up and down! I’d give a lot to see one again.',
    love: 'Ladies and gentlemen! It ROCKS! No, I’m not crying. It’s the wind. It’s the wind!',
    notMine: 'Beautiful! Give it a round of applause! And then give it to somebody else! Thank you!',
    stands: { room: 'pier', on: 'stool', says: 'A little wooden horse, rocking by the ticket roll. It’s got a ticket of its own.' },
  },
  'Kit': {
    hint: 'I’m leaving. By sea, probably. I just need a boat that folds, for the bag. And looks like the beach.',
    love: 'It folds. I could go tomorrow. I won’t, tomorrow’s candyfloss. But I could.',
    notMine: 'Nice. It’s not going in the bag, though. I’m travelling light. When I go.',
    stands: { room: 'pier', on: 'the-end', says: 'A speckled boat, tied up at the very end. It’s been unfolded. It’s pointing at Denmark.' },
  },
  'Fitz': {
    hint: 'Never came second at anything. Third, mostly. There ought to be a cup for it. A shiny one.',
    love: 'Second! Look at that! It’s bigger than Pat’s! I’ll have to go and lose to somebody.',
    notMine: 'Very good. Would it win anything? No. I’d only get fond of it, and I’ve the marrows.',
    stands: { room: 'allotments', on: 'marrow-seat', says: 'A big shiny cup that says SECOND. It’s where the marrow can see it.' },
  },
  'Noor': {
    hint: 'The new form has eleven parts. No clip in this building will hold it. I’ve written to somebody.',
    love: 'It closes. On all eleven parts. I’ll need a moment. Kindly note the time.',
    notMine: 'There’s no form for being given this. I’ve looked. So I’ll have to give it back.',
    stands: { room: 'harbour', on: 'notice', says: 'An enormous paper clip. It’s holding up a notice about paper clips.' },
  },
}

/** Something they would never have thought of. It is yours again, and so is the compliment. */
export const NOT_THEIRS = [
  'Lovely. But I think it’s more your sort of thing.',
  'That’s kind. It wouldn’t be happy here, though. You hang on to it.',
  'You made that? It’s very good. Somebody’s going to love it. It isn’t me.',
  'Now, that’s nice. I know who I’d give it to. It’s not for me to say.',
  'Oh, bless you. I’d only put it in a drawer, and it deserves better.',
  'Is it for me? Are you sure? You don’t look sure. You have a think.',
  'I like it the way I like other people’s dogs. You take it home.',
  'Somebody’s going to be very pleased with that. I can feel that it isn’t me.',
  'If I had a mantelpiece, it’d go on it. I’d have to get a mantelpiece.',
  'I’d only give it to somebody for Christmas, and they’d give it back to me the year after.',
]
/** In their own words the first time. Then whichever comes next, so that going round everybody in one morning you never hear one twice running. */
export function notTheirs(who: Who, { tried }: Pick<Save['giving'], 'tried'>): string {
  const before = Object.values(tried).flat().length
  return tried[who] ? NOT_THEIRS[before % NOT_THEIRS.length]! : presentWords[who]?.notMine ?? NOT_THEIRS[0]!
}

/** The very thing, and it is only what it is made in that is wrong. */
export const WRONG_LOOK: Record<FinishId, string> = {
  silk: 'Oh, that’s the very thing! Only I’d always pictured it shiny. You keep that one.',
  wood: 'Oh, that’s the very thing! Only I’d always pictured it in wood. You keep that one.',
  glow: 'Oh, that’s the very thing! Only I’d hoped to see it in the dark. You keep that one.',
  beach: 'Oh, that’s the very thing! Only I’d pictured it speckled, like the beach. You keep that one.',
}

/** What so many presents have brought you, said as you give the last of them. */
export const presentsBring: Record<string, string> = {
  'every-finish': 'That’s five presents. Everybody’s clubbed together: a spool of every finish, for whatever’s next.',
  'bunting': 'That’s ten presents. Somebody’s made bunting for your stall. Everybody’s made it, by the look of the knots.',
  'thank-you-shelf': 'That’s fifteen presents. Pat’s cleared a shelf in the post office. It says “Thank you” along the edge.',
  'everybody': 'That’s all twenty. There’s an envelope under your door: a photograph, with everybody in it.',
}
