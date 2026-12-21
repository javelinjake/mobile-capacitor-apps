import type { SpecBook } from './sequence-spec'
import { POST } from './moves'
import { k } from './sequence-spec'

// The goals: fifteen families, three sequences each (master plan 4.1).

export const GOALS: SpecBook = {
  tapIn: {
    A: { finish: 'goal', label: 'Byline cutback', passer: [k(0, 5.2, 10), k(1, 6.4, 6.5), k(2.1, 6.6, 1.6)], shooter: [k(0, 0.4, 11), k(1.5, 1, 7.4), k(2.75, 1.2, 4.3)], pass: 2.1, receive: 2.75, shoot: 2.75, flight: 0.42, target: [-1.4, 0, 0.35], bend: 0.1 },
    B: { finish: 'goal', label: 'Low cross across goal', passer: [k(0, 7.2, 12), k(1.2, 7.8, 7.8), k(2.2, 7.4, 5)], shooter: [k(0, -2.6, 11), k(1.6, -2.4, 6.4), k(3.05, -1.8, 2.1)], pass: 2.2, receive: 3.05, shoot: 3.05, flight: 0.3, target: [-0.9, 0, 0.3], bend: 0 },
    C: { finish: 'goal', label: 'Near-post run', passer: [k(0, 6, 11.5), k(1.3, 6.8, 7), k(2.25, 6.2, 4.6)], shooter: [k(0, 3.4, 10), k(1.4, 3.2, 6.2), k(2.85, 1.9, 2)], pass: 2.25, receive: 2.85, shoot: 2.85, flight: 0.28, target: [2.3, 0, 0.45], bend: 0 },
  },
  curler: {
    A: { finish: 'goal', label: 'Cut inside and bend far corner', passer: [k(0, -1.4, 14), k(1.2, -1, 12.4)], shooter: [k(0, 6.8, 12.6), k(1.2, 6.2, 10.8), k(2, 5.4, 10.2), k(3.1, 3.4, 9)], pass: 1.2, receive: 2, shoot: 3.1, flight: 0.78, target: [-2.75, 0, 1.75], bend: 0.9 },
    B: { finish: 'goal', label: 'Turn at edge of area', passer: [k(0, -4, 13.5), k(1.3, -3.4, 12)], shooter: [k(0, 0.4, 7.6), k(1.4, 0.6, 9.4), k(2.1, 0.7, 9.6), k(3.05, -0.3, 8.8)], pass: 1.3, receive: 2.1, shoot: 3.05, flight: 0.74, target: [2.6, 0, 1.95], bend: -0.75 },
    C: { finish: 'goal', label: 'Curl in off the upright', passer: [k(0, 1.4, 13.6), k(1.15, 0.8, 12)], shooter: [k(0, -6.4, 12), k(1.2, -5.6, 10.6), k(2, -4.9, 9.9), k(3, -3.6, 8.6)], pass: 1.15, receive: 2, shoot: 3, flight: 0.8, target: [POST - 0.12, 0, 1.6], bend: -0.85 },
  },
  toePoke: {
    A: { finish: 'goal', label: 'Tight angle at near post', passer: [k(0, -1, 12), k(1.2, -0.6, 9.5)], shooter: [k(0, 5.5, 8), k(1.3, 4.6, 4.4), k(2.05, 4, 3), k(2.5, 3.4, 2.2)], pass: 1.2, receive: 2.05, shoot: 2.5, flight: 0.3, target: [2.6, 0, 0.3], bend: 0 },
    B: { finish: 'goal', label: 'Loose ball in a crowd', passer: [k(0, -2, 13), k(1.4, -1.4, 10)], shooter: [k(0, 1.8, 9), k(1.3, 1.2, 6.4), k(2.2, 0.4, 4.8)], pass: 1.4, receive: 2.2, shoot: 2.4, flight: 0.32, target: [-1.5, 0, 0.25], bend: 0, via: { at: 1.75, point: [-0.6, 6.6, 0.35] } },
    C: { finish: 'goal', label: 'Between defender\'s legs', passer: [k(0, -5, 12), k(1.1, -4.4, 10)], shooter: [k(0, 2, 11), k(1.1, 1.4, 9.4), k(1.9, 0.8, 8.2), k(2.7, 0.4, 6.2)], pass: 1.1, receive: 1.9, shoot: 2.7, flight: 0.42, target: [-0.7, 0, 0.2], bend: 0, lift: 0 },
  },
  volley: {
    A: { finish: 'goal', label: 'First-time cross', passer: [k(0, 6.6, 12), k(1.2, 7.4, 8), k(2.1, 7.2, 5)], shooter: [k(0, -1.2, 12), k(1.5, -0.8, 8.6), k(2.95, -0.4, 6.6)], pass: 2.1, receive: 2.95, shoot: 2.95, flight: 0.42, target: [2.2, 0, 1.5], bend: -0.1, loft: 1.4, meet: 0.7 },
    B: { finish: 'goal', label: 'Dropping clearance', passer: [k(0, 5, 10), k(1.2, 6, 7), k(1.6, 6.2, 6)], shooter: [k(0, -3, 15), k(1.4, -2, 13), k(2.75, -1.2, 12)], pass: 1.6, receive: 2.75, shoot: 2.75, flight: 0.78, target: [-2.4, 0, 1.2], bend: 0.2, via: { at: 2, point: [0.5, 4.6, 2.3] }, meet: 0.6, lift: 0.4 },
    C: { finish: 'goal', label: 'Half-volley from a bounce', passer: [k(0, -6, 11), k(1.3, -6.6, 8.4)], shooter: [k(0, 1, 13), k(1.5, 0.6, 10.4), k(2.4, 0.2, 9.2), k(2.55, 0.1, 9)], pass: 1.3, receive: 2.4, shoot: 2.55, flight: 0.62, target: [2.5, 0, 0.7], bend: -0.2, loft: 0.9 },
  },
  solo: {
    A: { finish: 'goal', label: 'Beat an advancing defender', passer: [k(0, -2, 16), k(0.5, -1.8, 15.4)], shooter: [k(0, 1.5, 16), k(0.8, 1.2, 14.6), k(1.8, 2.2, 12), k(2.6, 0.8, 9.4), k(3.3, 0.4, 7.6)], pass: 0.5, receive: 0.8, shoot: 3.3, flight: 0.5, target: [-2.3, 0, 0.6], bend: 0.1, blocker: [k(0, 1, 9), k(1.8, 1.6, 11.6), k(2.6, 2, 11), k(3.3, 1.6, 9.8)] },
    B: { finish: 'goal', label: 'Slalom between two players', passer: [k(0, 6, 16), k(0.6, 5.6, 15)], shooter: [k(0, 4, 15), k(1.2, 2.6, 12.4), k(1.9, 3.6, 10.8), k(2.6, 1.8, 9.2), k(3.3, 2.4, 7.4)], pass: 0.6, receive: 1.2, shoot: 3.3, flight: 0.46, target: [-2.4, 0, 0.5], bend: 0.15 },
    C: { finish: 'goal', label: 'Round the keeper', passer: [k(0, -3, 15), k(1, -2.6, 13)], shooter: [k(0, 2, 14), k(1.5, 1.2, 9), k(2.5, 0.6, 4.6), k(3.2, 2, 2.6), k(3.6, 2.8, 2.2)], pass: 1, receive: 1.5, shoot: 3.6, flight: 0.55, target: [-0.6, 0, 0.2], bend: 0 },
  },
  rebound: {
    A: { finish: 'goal', label: 'Keeper parry', passer: [k(0, 0.4, 13.5), k(1.4, 0.2, 11)], shooter: [k(0, -3, 10), k(1.4, -2.4, 6.4), k(2.35, -1.4, 3.6)], pass: 1.4, receive: 2.35, shoot: 2.35, flight: 0.3, target: [1.6, 0, 0.4], bend: 0, via: { at: 1.85, point: [0.4, 1.1, 0.75] } },
    B: { finish: 'goal', label: 'Return off the post', passer: [k(0, -4, 12), k(1.3, -3.4, 9.8)], shooter: [k(0, 1.2, 11), k(1.5, 1.4, 6.4), k(2.5, 0.8, 3.2)], pass: 1.3, receive: 2.5, shoot: 2.5, flight: 0.28, target: [-1.2, 0, 0.35], bend: 0, via: { at: 1.9, point: [POST - 0.05, 0.1, 0.8] } },
    C: { finish: 'goal', label: 'Blocked shot recovered', passer: [k(0, 3.2, 13), k(1.3, 2.4, 10.6)], shooter: [k(0, -2, 12), k(1.4, -1.6, 9.6), k(2.3, -0.8, 7.6)], pass: 1.3, receive: 2.3, shoot: 2.6, flight: 0.5, target: [-2.2, 0, 0.5], bend: 0, via: { at: 1.65, point: [1.6, 7.8, 0.4] } },
  },
  deflection: {
    A: { finish: 'goal', label: 'Defender\'s boot', passer: [k(0, -4, 14), k(1.2, -3.2, 12)], shooter: [k(0, 2.4, 15), k(1.3, 1.8, 13.4), k(2.05, 1.2, 12.6), k(2.9, 0.6, 11.4)], pass: 1.2, receive: 2.05, shoot: 2.9, flight: 0.72, target: [2.4, 0, 0.6], bend: 1.3, lift: 0.3 },
    B: { finish: 'goal', label: 'Glancing shoulder', passer: [k(0, 5, 13), k(1.25, 4.2, 11)], shooter: [k(0, -1, 15), k(1.3, -0.6, 13), k(2.1, -0.2, 12.2), k(2.95, 0.2, 11)], pass: 1.25, receive: 2.1, shoot: 2.95, flight: 0.9, target: [-0.6, 0, 2.05], bend: 0.3, lift: 1.5 },
    C: { finish: 'goal', label: 'Wrong-footed keeper', passer: [k(0, 1, 14), k(1.2, 0.6, 12.2)], shooter: [k(0, -5, 13), k(1.3, -4.4, 11), k(2.05, -3.6, 10.2), k(2.9, -2.8, 9.2)], pass: 1.2, receive: 2.05, shoot: 2.9, flight: 0.62, target: [-1.4, 0, 0.5], bend: -0.9, wrongWay: true },
  },
  freeKick: {
    A: { finish: 'goal', label: 'Over the wall', passer: [k(0, -0.6, 13.8), k(1.4, -0.5, 13.6)], shooter: [k(0, 2.8, 16), k(1, 1.9, 14.6), k(1.6, 1.1, 13.4)], pass: 1.55, receive: 1.6, shoot: 1.6, flight: 1, target: [-2.5, 0, 2], bend: 0.5, still: [0.8, 13], wall: [0.4, 10.4], lift: 1.2 },
    B: { finish: 'goal', label: 'Around the wall', passer: [k(0, -4.6, 13.2), k(1.4, -4.5, 13)], shooter: [k(0, -1.8, 15.2), k(1, -2.8, 13.8), k(1.6, -3.4, 12.8)], pass: 1.55, receive: 1.6, shoot: 1.6, flight: 0.95, target: [2.6, 0, 1.3], bend: -1.1, still: [-3.6, 12.4], wall: [-2.2, 10], lift: 0.5 },
    C: { finish: 'goal', label: 'Low beneath the wall', passer: [k(0, 1.4, 14.4), k(1.4, 1.3, 14.2)], shooter: [k(0, -1.6, 16.4), k(1, -0.8, 15), k(1.6, -0.2, 13.8)], pass: 1.55, receive: 1.6, shoot: 1.6, flight: 0.7, target: [-1.8, 0, 0.25], bend: 0.1, still: [0.2, 13.4], wall: [0.1, 10.6], lift: 0 },
  },
  penalty: {
    A: { finish: 'goal', label: 'Keeper sent the wrong way', passer: [k(0, 3.5, 14.5), k(1.4, 3.4, 14.4)], shooter: [k(0, -1.6, 14.2), k(1, -0.8, 12.6), k(1.4, -0.3, 11.4)], pass: 1.35, receive: 1.4, shoot: 1.4, flight: 0.42, target: [1.8, 0, 0.4], bend: 0, still: [0, 11], crowd: [[-4, 14.6], [4.6, 15.2], [2, 15.6], [-2.4, 15.4]], wrongWay: true, lift: 0.1 },
    B: { finish: 'goal', label: 'High into the corner', passer: [k(0, -3.6, 14.8), k(1.4, -3.5, 14.6)], shooter: [k(0, 1.6, 14.4), k(1, 0.8, 12.6), k(1.4, 0.3, 11.4)], pass: 1.35, receive: 1.4, shoot: 1.4, flight: 0.46, target: [-2.6, 0, 2.1], bend: 0, still: [0, 11], crowd: [[4, 14.8], [-4.4, 15.2], [-2, 15.6], [2.4, 15.2]], lift: 0.2 },
    C: { finish: 'goal', label: 'Firm shot through the middle', passer: [k(0, 3.8, 15), k(1.4, 3.7, 14.9)], shooter: [k(0, -0.4, 15), k(1, -0.2, 12.8), k(1.4, 0, 11.4)], pass: 1.35, receive: 1.4, shoot: 1.4, flight: 0.38, target: [0.15, 0, 1.2], bend: 0, still: [0, 11], crowd: [[-3.8, 14.6], [4.4, 15.6], [1.8, 15.2], [-2, 15.8]], lift: 0.1 },
  },
  keeperError: {
    A: { finish: 'goal', label: 'Spilled catch', passer: [k(0, -1.4, 14), k(1.3, -1, 11.6)], shooter: [k(0, 3, 9), k(1.5, 2.2, 5.4), k(2.4, 1.2, 2.6)], pass: 1.3, receive: 2.4, shoot: 2.4, flight: 0.25, target: [-0.8, 0, 0.3], bend: 0, via: { at: 1.9, point: [0.3, 0.95, 1.05] } },
    B: { finish: 'goal', label: 'Fumbled ground shot', passer: [k(0, 2.6, 13), k(1.3, 2, 10.6)], shooter: [k(0, -3.2, 10), k(1.5, -2.4, 5.6), k(2.45, -1, 2.4)], pass: 1.3, receive: 2.45, shoot: 2.45, flight: 0.25, target: [1.1, 0, 0.25], bend: 0, via: { at: 1.85, point: [-0.4, 0.95, 0.2] }, lift: 0 },
    C: { finish: 'goal', label: 'Miscontrolled back-pass', passer: [k(0, -4, 15), k(1.2, -3.6, 13)], shooter: [k(0, 3.6, 8), k(1.6, 2.8, 4.6), k(2.6, 1.8, 3)], pass: 1.2, receive: 2.6, shoot: 2.75, flight: 0.3, target: [-1.2, 0, 0.3], bend: 0, via: { at: 2.2, point: [0.6, 2.2, 0.15] }, lift: 0.1 },
  },
  longShot: {
    A: { finish: 'goal', label: 'Rising drive', passer: [k(0, 3, 17), k(1.2, 2.6, 16)], shooter: [k(0, -2, 18), k(1.3, -1.4, 16.6), k(2.05, -0.8, 16), k(2.8, -0.4, 15.4)], pass: 1.2, receive: 2.05, shoot: 2.8, flight: 0.9, target: [1.9, 0, 2.2], bend: -0.1, lift: 0.9 },
    B: { finish: 'goal', label: 'Skidding low shot', passer: [k(0, -4, 17.4), k(1.2, -3.4, 16.2)], shooter: [k(0, 3.6, 17), k(1.3, 3, 15.8), k(2.1, 2.4, 15.2), k(2.85, 1.8, 14.6)], pass: 1.2, receive: 2.1, shoot: 2.85, flight: 0.85, target: [-2.4, 0, 0.2], bend: 0.2, lift: 0 },
    C: { finish: 'goal', label: 'Dipping strike from distance', passer: [k(0, 0.4, 18.6), k(1.2, 0.8, 17)], shooter: [k(0, -5, 17), k(1.3, -4.2, 16), k(2.05, -3.4, 15.4), k(2.9, -2.6, 14.8)], pass: 1.2, receive: 2.05, shoot: 2.9, flight: 1.05, target: [-0.9, 0, 2.05], bend: 0.3, lift: 1.9 },
  },
  chip: {
    A: { finish: 'goal', label: 'Onrushing keeper', passer: [k(0, -2, 16), k(1.2, -1.6, 14)], shooter: [k(0, 2.6, 14), k(1.4, 1.8, 10.6), k(2.3, 1, 7.6), k(2.8, 0.7, 6.4)], pass: 1.2, receive: 2.3, shoot: 2.8, flight: 0.9, target: [0.4, 0, 1.5], bend: 0, lift: 2.3 },
    B: { finish: 'goal', label: 'Tight-angle lob', passer: [k(0, 0, 13), k(1.2, 0.6, 10.6)], shooter: [k(0, 6, 10), k(1.4, 5, 6.6), k(2.2, 4.2, 4.8), k(2.75, 3.6, 4)], pass: 1.2, receive: 2.2, shoot: 2.75, flight: 0.85, target: [-1.6, 0, 1.8], bend: 0.2, lift: 1.9 },
    C: { finish: 'goal', label: 'Lifted over a diving keeper', passer: [k(0, 4.4, 15), k(1.25, 3.8, 13)], shooter: [k(0, -1.6, 14.6), k(1.4, -1, 10.8), k(2.3, -0.6, 8), k(2.75, -0.4, 6.8)], pass: 1.25, receive: 2.3, shoot: 2.75, flight: 0.8, target: [-0.8, 0, 1.3], bend: 0, lift: 2 },
  },
  backHeel: {
    A: { finish: 'goal', label: 'Near-post flick', passer: [k(0, 6.4, 11), k(1.3, 7, 7), k(2.2, 6.6, 4.4)], shooter: [k(0, 1.4, 9), k(1.5, 2.2, 5), k(2.85, 2.6, 2.2)], pass: 2.2, receive: 2.85, shoot: 2.85, flight: 0.36, target: [0.8, 0, 0.3], bend: 0.3, lift: 0.1 },
    B: { finish: 'goal', label: 'Short corner routine', passer: [k(0, 8, 0.6), k(0.7, 7.9, 0.6)], shooter: [k(0, 5.6, 5), k(0.8, 6, 3.6), k(1.4, 5.4, 3), k(2.6, 3.2, 2)], pass: 0.7, receive: 1.4, shoot: 2.6, flight: 0.36, target: [1.4, 0, 0.35], bend: 0.2, crowd: [[1.6, 2.8], [0.2, 4.2], [-1.4, 5], [-0.8, 3.4]] },
    C: { finish: 'goal', label: 'Improvised finish in a scramble', passer: [k(0, -3, 9), k(1.2, -2.4, 6)], shooter: [k(0, 1.4, 6), k(1.5, 0.4, 3.6), k(2.3, -0.6, 2.2)], pass: 1.2, receive: 2.3, shoot: 2.3, flight: 0.3, target: [0.7, 0, 0.3], bend: 0.2, via: { at: 1.7, point: [0.4, 3.4, 0.35] } },
  },
  corner: {
    A: { finish: 'goal', label: 'Near-post finish', passer: [k(0, 8, 0.4), k(0.8, 7.9, 0.4)], shooter: [k(0, 0.6, 6), k(1.2, 1.8, 4), k(2.05, 2.3, 2.6)], pass: 0.8, receive: 2.05, shoot: 2.05, flight: 0.34, target: [-1.8, 0, 1.3], bend: 0, loft: 2.3, meet: 1.85, lift: 0, crowd: [[1.6, 2.2], [-0.6, 4], [-2.2, 5.6], [0.4, 3.2]] },
    B: { finish: 'goal', label: 'Short corner and strike', passer: [k(0, 8, 0.6), k(0.9, 7.9, 0.6)], shooter: [k(0, 4.6, 11), k(1.2, 4, 9.4), k(2, 3.4, 8.8), k(2.35, 3.2, 8.6)], pass: 0.9, receive: 2, shoot: 2.35, flight: 0.66, target: [-2.2, 0, 1], bend: 0.3, crowd: [[1.4, 3], [-0.6, 4.4], [2.4, 6.4], [-2.4, 4.8]] },
    C: { finish: 'goal', label: 'Crowded goalmouth scramble', passer: [k(0, -8, 0.4), k(0.8, -7.9, 0.4)], shooter: [k(0, 1.6, 6), k(1.6, 0.6, 4.4), k(2.6, -0.4, 3.4)], pass: 0.8, receive: 2.6, shoot: 2.6, flight: 0.3, target: [1, 0, 0.4], bend: 0, loft: 2.2, via: { at: 2, point: [0.6, 2.6, 1.9] }, crowd: [[-1, 2.4], [1.4, 2.8], [0.2, 3.8], [-2, 4.2]] },
  },
  ownGoal: {
    A: { finish: 'goal', label: 'Failed clearance', passer: [k(0, 6, 11), k(1.3, 6.8, 7), k(2.2, 6.4, 4.6)], shooter: [k(0, 0.4, 6), k(1.6, 1, 3.6), k(2.8, 1.2, 2.8)], pass: 2.2, receive: 2.8, shoot: 2.8, flight: 0.3, target: [-1.6, 0, 0.6], bend: 0.3, own: true, lift: 0.3 },
    B: { finish: 'goal', label: 'Sliding interception', passer: [k(0, -6, 11), k(1.3, -6.6, 7.4), k(2.2, -6.2, 4.4)], shooter: [k(0, -1.6, 5), k(1.6, -0.8, 2.8), k(2.75, -0.2, 1.8)], pass: 2.2, receive: 2.75, shoot: 2.75, flight: 0.22, target: [0.8, 0, 0.2], bend: 0, own: true, lift: 0 },
    C: { finish: 'goal', label: 'Deflected cross', passer: [k(0, 6.6, 12), k(1.3, 7.2, 8), k(2.2, 7, 5.6)], shooter: [k(0, -0.6, 7), k(1.6, -1.2, 3.8), k(3, -1.4, 2.6)], pass: 2.2, receive: 3, shoot: 3, flight: 0.3, target: [0.6, 0, 1.4], bend: 0, own: true, loft: 1.5, meet: 1.5, lift: 0 },
  },
}
