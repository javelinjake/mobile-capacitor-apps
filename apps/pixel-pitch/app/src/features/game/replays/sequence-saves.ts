import type { SpecBook } from './sequence-spec'
import { k } from './sequence-spec'

// The saves: five families, three sequences each (master plan 4.2). A save pushes it away; a catch holds it.

export const SAVES: SpecBook = {
  dive: {
    A: { finish: 'save', label: 'Low across goal', passer: [k(0, 1.5, 12), k(1.3, 2.1, 10)], shooter: [k(0, 5.8, 11), k(1.4, 5.2, 8.6), k(2.15, 4.6, 7.4), k(3.1, 3.6, 6.4)], pass: 1.3, receive: 2.15, shoot: 3.1, flight: 0.56, target: [-2.35, 0.9, 0.35], bend: 0.2 },
    B: { finish: 'save', label: 'Mid-height full stretch', passer: [k(0, -5, 12.6), k(1.2, -4.4, 10.6)], shooter: [k(0, 0.6, 13), k(1.3, 0.2, 10.4), k(2.05, -0.2, 9.2), k(3.15, -0.6, 8)], pass: 1.2, receive: 2.05, shoot: 3.15, flight: 0.62, target: [2.55, 0.9, 1.25], bend: -0.25 },
    C: { finish: 'save', label: 'Powerful near-post drive', passer: [k(0, -1, 12.5), k(1.25, -1.6, 10.2)], shooter: [k(0, -6.6, 10.6), k(1.3, -6, 8.4), k(2.1, -5.2, 7.2), k(3, -4.2, 6)], pass: 1.25, receive: 2.1, shoot: 3, flight: 0.42, target: [-2.05, 0.9, 0.95], bend: 0 },
  },
  fingertip: {
    A: { finish: 'save', label: 'Over the bar', passer: [k(0, 4.6, 13), k(1.25, 3.8, 11.2)], shooter: [k(0, -0.8, 14), k(1.3, -0.4, 12.2), k(2.05, 0, 11.6), k(3.1, 0.3, 10.6)], pass: 1.25, receive: 2.05, shoot: 3.1, flight: 0.82, target: [0.7, 0.9, 2.3], bend: -0.2 },
    B: { finish: 'save', label: 'Around the far post', passer: [k(0, -2.4, 13.4), k(1.2, -2, 11.6)], shooter: [k(0, -6, 12), k(1.3, -5.4, 10.2), k(2, -4.8, 9.4), k(3.05, -3.4, 8.4)], pass: 1.2, receive: 2, shoot: 3.05, flight: 0.76, target: [2.95, 0.9, 1.7], bend: 0.75 },
    C: { finish: 'save', label: 'Tipped onto the upright', passer: [k(0, -4.4, 12.4), k(1.3, -3.6, 10.8)], shooter: [k(0, 1.6, 12.8), k(1.35, 1.4, 10.4), k(2.1, 1.2, 9.6), k(3.1, 1.6, 8.6)], pass: 1.3, receive: 2.1, shoot: 3.1, flight: 0.66, target: [3.02, 0.9, 1.35], bend: -0.35 },
  },
  double: {
    A: { finish: 'save', label: 'Parry and rebound', passer: [k(0, -0.4, 13.6), k(1.4, 0, 11)], shooter: [k(0, 3.4, 10), k(1.5, 2.6, 6.4), k(2.4, 1.8, 3.8)], pass: 1.4, receive: 2.4, shoot: 2.4, flight: 0.3, target: [-1.9, 0.9, 0.45], bend: 0, via: { at: 1.85, point: [0.4, 1, 0.7] } },
    B: { finish: 'catch', label: 'Legs followed by smother', passer: [k(0, 2.4, 9), k(1.3, 1.6, 5.4)], shooter: [k(0, -2.6, 8), k(1.5, -1.6, 4.4), k(2.35, -0.6, 2.8)], pass: 1.3, receive: 2.35, shoot: 2.35, flight: 0.24, target: [0.5, 0.9, 0.3], bend: 0, via: { at: 1.7, point: [-0.3, 1, 0.2] }, lift: 0 },
    C: { finish: 'save', label: 'Two different attackers', passer: [k(0, -3.6, 12), k(1.4, -3, 9.4)], shooter: [k(0, 4.4, 9), k(1.5, 3.4, 5.6), k(2.45, 2.6, 3.8)], pass: 1.4, receive: 2.45, shoot: 2.45, flight: 0.3, target: [2.2, 0.9, 0.9], bend: 0, via: { at: 1.9, point: [-0.8, 1, 1] } },
  },
  smother: {
    A: { finish: 'catch', label: 'One-on-one', passer: [k(0, -2.4, 16), k(1.2, -2, 14)], shooter: [k(0, 1.6, 15), k(1.4, 1, 11), k(2.3, 0.6, 7.6), k(3, 0.4, 5)], pass: 1.2, receive: 2.3, shoot: 3, flight: 0.36, target: [0.8, 0.9, 0.25], bend: 0, lift: 0 },
    B: { finish: 'catch', label: 'Through ball intercepted', passer: [k(0, -1, 15), k(1.4, -0.6, 12.6)], shooter: [k(0, 3, 11), k(1.6, 2, 6.6), k(2.5, 1.4, 4.4)], pass: 1.4, receive: 2.5, shoot: 2.5, flight: 0.32, target: [0.6, 0.9, 0.2], bend: 0, lift: 0, loft: 0.3 },
    C: { finish: 'catch', label: 'Heavy touch collected', passer: [k(0, 4, 14), k(1.3, 3.4, 11.6)], shooter: [k(0, -1.4, 13), k(1.5, -0.8, 9.4), k(2.3, -0.4, 7.4), k(2.6, -0.3, 6.8)], pass: 1.3, receive: 2.3, shoot: 2.6, flight: 0.9, target: [-0.3, 0.9, 0.2], bend: 0, lift: 0 },
  },
  claim: {
    A: { finish: 'catch', label: 'High cross', passer: [k(0, 6.6, 12), k(1.3, 7.4, 7.6), k(2.2, 7.2, 5)], shooter: [k(0, -0.6, 9), k(1.6, 0, 5.4), k(3, 0.4, 3.4)], pass: 2.2, receive: 3, shoot: 3, flight: 0.3, target: [0.3, 0.9, 2.05], bend: 0, loft: 2.2, meet: 2, lift: 0 },
    B: { finish: 'catch', label: 'Crowded corner', passer: [k(0, -8, 0.4), k(0.8, -7.9, 0.4)], shooter: [k(0, 1, 6), k(1.6, 0.2, 4), k(2.2, -0.2, 3.2)], pass: 0.8, receive: 2.2, shoot: 2.2, flight: 0.28, target: [-0.5, 0.9, 1.95], bend: 0, loft: 2.4, meet: 2, lift: 0, crowd: [[-1, 2], [1.2, 2.6], [0.2, 3.6], [-2, 4]] },
    C: { finish: 'catch', label: 'Lofted free kick', passer: [k(0, -4, 14.4), k(1.4, -3.9, 14.2)], shooter: [k(0, -8.4, 15), k(1, -7.4, 13.8), k(1.6, -6.6, 13.2)], pass: 1.55, receive: 1.6, shoot: 1.6, flight: 1.2, target: [0.2, 0.9, 2.1], bend: -0.4, still: [-6, 12.6], lift: 1.8, crowd: [[-1.2, 4], [0.6, 5], [1.8, 3.6], [-0.2, 6]] },
  },
}
