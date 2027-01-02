import type { CrewId, GearId, KitId, PerkId } from '@ld/down-tools-core'

/** What he digs with, a new one every ten levels. Past the last it only gets better. */
export const TOOL_NAMES = ['Cocktail stick', 'Teaspoon', 'Dinner fork', 'Trowel', 'Garden fork', 'Spade', 'Pickaxe', 'Big shovel', 'Road drill', 'Space drill'] as const

export const GEAR_WORDS: Record<Exclude<GearId, 'tool'>, { name: string, line: string }> = {
  bucket: { name: 'Bigger bucket', line: 'Muck sells for more' },
  grease: { name: 'Elbow grease', line: 'Every tap brings in some of what the crew dig too' },
}

/** Everybody you can hire: what they say when they turn up. */
export const CREW_WORDS: Record<CrewId, { name: string, line: string, hello: string }> = {
  mole: { name: 'Mole', line: 'Came with the garden.', hello: 'I was here first.' },
  dogs: { name: 'Two sausage dogs', line: 'They think there is a bone. There may be a bone.', hello: 'Woof.' },
  nan: { name: 'Nan', line: 'Only popped round for a minute.', hello: 'Shift up, love.' },
  vac: { name: 'Robot vacuum', line: 'Thinks the whole garden is a mess.', hello: 'Cleaning.' },
  kev: { name: 'Kev', line: 'Has his own road drill. Nobody has asked.', hello: 'WHAT?' },
  digger: { name: 'Mini digger', line: 'Hired for the weekend. That was a while ago.', hello: 'Beep. Beep. Beep.' },
  pile: { name: 'Pile driver', line: 'Next door but one have been round about it.', hello: 'Mind your toes.' },
  auger: { name: 'Giant corkscrew', line: 'For a very big bottle.', hello: 'Round we go.' },
  laser: { name: 'Laser', line: 'Do not look at it.', hello: 'Don\'t look at me.' },
  maureen: { name: 'Maureen', line: 'Tunnel boring machine. Not boring at all.', hello: 'Right then, boys.' },
}

export const KIT_WORDS: Record<KitId, { name: string, line: string }> = {
  gloves: { name: 'Proper gloves', line: 'Blisters were slowing you down.' },
  worms: { name: 'Box of worms', line: 'For the mole. Not for sharing.' },
  flask: { name: 'Flask of tea', line: 'Everybody stays keen for longer.' },
  bone: { name: 'A very good bone', line: 'There is more where that came from, you tell them.' },
  barrow: { name: 'Wheelbarrow', line: 'Less goes back down the hole.' },
  kneepads: { name: 'Kneeling pads', line: 'Nan has been on a folded towel.' },
  radio: { name: 'Site radio', line: 'One station. It is a good one.' },
  sandwiches: { name: 'Sandwiches', line: 'Cheese and pickle. Nobody works on an empty stomach.' },
  bags: { name: 'Vacuum bags', line: 'It was getting wheezy.' },
  whistle: { name: 'Whistle', line: 'Do not blow it near Kev. He will not hear it.' },
  hivis: { name: 'Hi-vis for Kev', line: 'He looks the part now.' },
  lumps: { name: 'Gem sieve', line: 'There is good stuff in that muck.' },
  skip: { name: 'A skip', line: 'Somebody has already put a mattress in it.' },
  diesel: { name: 'Can of diesel', line: 'The digger has been running on goodwill.' },
  counterweight: { name: 'Another ton', line: 'It said 1T on the side. Now there are two.' },
  lorry: { name: 'Muck lorry', line: 'Parked across Dave\'s drive.' },
  gearbox: { name: 'New gearbox', line: 'It only had the one gear.' },
  biscuits: { name: 'Nice biscuits', line: 'Not the plain ones. The ones for visitors.' },
  goggles: { name: 'Pink goggles', line: 'Now somebody can aim it.' },
  railway: { name: 'Railway', line: 'It used to be the Circle line. They have others.' },
  name: { name: 'Name badge', line: 'It makes all the difference to Maureen.' },
  megaphone: { name: 'Megaphone', line: 'You could always just ask nicely.' },
  foreman: { name: 'Foreman\'s hat', line: 'Same hat. Everybody stands up straighter.' },
  overtime: { name: 'Overtime', line: 'Time and a half. And the rest.' },
}

/** Which picture stands for each: most are their own. */
export const KIT_PICTURES: Partial<Record<KitId, string>> = { bone: 'find_bone', radio: 'find_wireless', overtime: 'find_clock' }

export const PERK_WORDS: Record<PerkId, { name: string, line: string, picture: string }> = {
  arms: { name: 'Bigger arms', line: 'Everybody digs faster', picture: 'tool5' },
  prices: { name: 'Good with money', line: 'Everything sells for more', picture: 'coin' },
  mates: { name: 'Mates\' rates', line: 'The crew cost less', picture: 'kev' },
  eye: { name: 'Keen eye', line: 'Finds sell for more', picture: 'find_specs' },
  start: { name: 'Leave the ladder in', line: 'Start further down', picture: 'ladder' },
  nights: { name: 'Night shift', line: 'They work harder while you are away', picture: 'lantern' },
  hours: { name: 'Longer shifts', line: 'They keep going for longer while you are away', picture: 'find_clock' },
  rhythm: { name: 'Work song', line: 'Taps bring more of the crew with them', picture: 'find_wireless' },
}

/** The hurry bar's gears, slowest first. */
export const HURRY_NAMES = ['Steady', 'Getting on with it', 'Proper graft', 'Flat out'] as const
