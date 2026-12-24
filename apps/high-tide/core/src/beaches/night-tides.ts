import type { BeachPlan } from '../tide/types'

/** Twenty more, for people who have paid: the waves come closer together, by moonlight. */
const plans: readonly BeachPlan[] = [
  { id: 'lights-out', name: 'Lights Out', tip: 'At night the waves come quicker. There’s less time to drain in between.', slope: 0.035, castle: { x: 195, y: 470, r: 44 }, waves: [1.85, 2.5, 3.1, 3.55] },
  { id: 'moonrise', name: 'Moonrise', tip: 'It never quite goes out before it’s back in.', slope: 0.035, castle: { x: 235, y: 475, r: 44 }, waves: [1.9, 2.4, 2.8, 3.25, 3.45] },
  { id: 'night-swim', name: 'Night Swim', tip: 'The castle’s low down and close in. Channels first.', slope: 0.034, castle: { x: 140, y: 440, r: 42 }, waves: [1.75, 2.3, 2.7, 3.1], lumps: [{ x: 280, y: 400, r: 130, h: -0.6 }] },
  { id: 'lighthouse', name: 'Lighthouse', tip: 'One big rock and a lot of sea.', slope: 0.035, castle: { x: 220, y: 485, r: 44 }, waves: [2.2, 2.75, 3.35, 3.65, 3.9], rocks: [{ x: 130, y: 350, r: 46 }] },
  { id: 'after-hours', name: 'After Hours', tip: 'Six scoops. The hire shop’s shut.', slope: 0.035, castle: { x: 175, y: 475, r: 44 }, waves: [2.15, 2.8, 3.4, 3.7], scoops: 6, lumps: [{ x: 80, y: 340, r: 110, h: 0.5 }] },
  { id: 'the-undertow', name: 'The Undertow', tip: 'It pulls to the right.', slope: 0.035, castle: { x: 165, y: 470, r: 44 }, waves: [1.9, 2.4, 2.95, 3.25, 3.45], lean: 0.45, lumps: [{ x: 345, y: 420, r: 110, h: -0.6 }] },
  { id: 'phosphorescence', name: 'Phosphorescence', tip: 'It glows where it’s moving. Pretty, but it’s still water.', slope: 0.034, castle: { x: 210, y: 465, r: 46 }, waves: [1.85, 2.35, 2.7, 3.1, 3.3], lumps: [{ x: 100, y: 300, r: 90, h: -0.5 }, { x: 300, y: 320, r: 90, h: 0.5 }] },
  { id: 'two-lanterns', name: 'Two Lanterns', tip: 'Two castles, and quick waves.', slope: 0.036, castle: { x: 110, y: 480, r: 36 }, otherCastle: { x: 285, y: 480, r: 36 }, waves: [1.8, 2.35, 2.75, 3.05, 3.35] },
  { id: 'the-fog', name: 'The Fog', tip: 'Three rocks somewhere in there.', slope: 0.035, castle: { x: 190, y: 480, r: 44 }, waves: [2.35, 2.9, 3.35, 3.8, 4.1], rocks: [{ x: 70, y: 360, r: 30 }, { x: 190, y: 340, r: 26 }, { x: 330, y: 370, r: 32 }] },
  { id: 'midnight', name: 'Midnight', tip: 'Seven waves, close together.', slope: 0.036, castle: { x: 195, y: 485, r: 44 }, waves: [1.6, 2, 2.4, 2.7, 2.95, 3.2, 3.5] },
  { id: 'moonlit-gully', name: 'Moonlit Gully', tip: 'You’ve seen this gully before. It’s faster in the dark.', slope: 0.035, castle: { x: 195, y: 475, r: 44 }, waves: [1.7, 2.15, 2.7, 2.9, 3.2], lumps: [{ x: 195, y: 300, r: 95, h: -0.7 }, { x: 50, y: 330, r: 120, h: 0.7 }, { x: 340, y: 330, r: 120, h: 0.7 }] },
  { id: 'barn-owl', name: 'Barn Owl', tip: 'The high side’s behind the castle, so nothing drains out of the back.', slope: 0.034, castle: { x: 200, y: 450, r: 44 }, waves: [1.6, 2.05, 2.55, 2.8, 3.05], lumps: [{ x: 200, y: 570, r: 140, h: 0.8 }] },
  { id: 'the-night-boat', name: 'The Night Boat', tip: 'Its wash comes in on the left.', slope: 0.035, castle: { x: 220, y: 475, r: 44 }, waves: [1.95, 2.55, 3.1, 3.55, 3.8], lean: -0.5, rocks: [{ x: 90, y: 340, r: 34 }] },
  { id: 'stargazing', name: 'Stargazing', tip: 'Six little rocks. Join them up any way you like.', slope: 0.035, castle: { x: 200, y: 485, r: 44 }, waves: [2.6, 3.25, 3.75, 4.2, 4.55], rocks: [{ x: 70, y: 330, r: 20 }, { x: 130, y: 290, r: 20 }, { x: 185, y: 330, r: 20 }, { x: 240, y: 365, r: 20 }, { x: 300, y: 350, r: 20 }, { x: 330, y: 290, r: 20 }] },
  { id: 'deep-end', name: 'Deep End', tip: 'There’s a hole on each side. Fill them, not the castle.', slope: 0.034, castle: { x: 195, y: 475, r: 44 }, waves: [2.2, 2.75, 3.1, 3.4, 3.65], lumps: [{ x: 60, y: 410, r: 95, h: -1.3 }, { x: 330, y: 410, r: 95, h: -1.3 }] },
  { id: 'double-moon', name: 'Double Moon', tip: 'Quick waves, two at a time.', slope: 0.036, castle: { x: 185, y: 490, r: 44 }, waves: [2.5, 3.25, 4, 4.5, 5], isDouble: true },
  { id: 'small-hours', name: 'Small Hours', tip: 'Five scoops, and you’re tired.', slope: 0.036, castle: { x: 240, y: 485, r: 44 }, waves: [2.8, 3.4, 4, 4.55], scoops: 5, rocks: [{ x: 170, y: 370, r: 30 }] },
  { id: 'the-causeway', name: 'The Causeway', tip: 'A ridge down the middle splits the water in two.', slope: 0.035, castle: { x: 195, y: 490, r: 44 }, waves: [2.3, 2.85, 3.45, 3.7, 4.05], lumps: [{ x: 195, y: 260, r: 80, h: 0.8 }, { x: 195, y: 350, r: 70, h: 0.6 }] },
  { id: 'night-shift', name: 'Night Shift', tip: 'Two castles, a rock each, and they’re not level.', slope: 0.036, castle: { x: 115, y: 445, r: 36 }, otherCastle: { x: 275, y: 505, r: 36 }, waves: [1.95, 2.55, 3, 3.25, 3.55], rocks: [{ x: 60, y: 350, r: 28 }, { x: 300, y: 390, r: 28 }] },
  { id: 'the-long-night', name: 'The Long Night', tip: 'Eight waves. See you in the morning.', slope: 0.036, castle: { x: 195, y: 490, r: 44 }, waves: [1.75, 2.15, 2.4, 2.7, 2.95, 3.25, 3.45, 3.75] },
]

export const NIGHT_TIDES: readonly BeachPlan[] = plans.map(plan => ({ ...plan, isNight: true, isQuick: true }))
