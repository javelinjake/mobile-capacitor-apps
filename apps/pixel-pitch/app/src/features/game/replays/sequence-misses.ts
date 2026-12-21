import type { SpecBook } from './sequence-spec'
import { BAR, POST } from './moves'
import { k } from './sequence-spec'

// The near misses: seven families, three sequences each (master plan 4.3). Over is wide above the bar.

export const MISSES: SpecBook = {
  post: {
    A: { finish: 'post', label: 'Outside of upright', passer: [k(0, 1.8, 12.4), k(1.2, 2.4, 10.6)], shooter: [k(0, 6.6, 10.4), k(1.3, 6, 8.2), k(2.05, 5.4, 7.2), k(3.05, 4.4, 6.2)], pass: 1.2, receive: 2.05, shoot: 3.05, flight: 0.6, target: [POST + 0.12, 0.1, 0.9], bend: -0.25 },
    B: { finish: 'post', label: 'Inside post and out', passer: [k(0, 3.1, 8.6), k(1.05, 2.15, 6.4)], shooter: [k(0, -7.5, 12.4), k(1.2, -6.5, 10.4), k(1.85, -5.7, 9.5), k(3.05, -2.8, 8.2)], pass: 1.05, receive: 1.85, shoot: 3.05, flight: 0.8, target: [POST - 0.01, 0.18, 1.04], bend: -0.88 },
    C: { finish: 'post', label: 'Rebound across the goalmouth', passer: [k(0, 5.2, 12), k(1.2, 4.6, 10.2)], shooter: [k(0, 0.2, 13), k(1.3, -0.4, 10.6), k(2.05, -0.8, 9.6), k(3, -1.4, 8.4)], pass: 1.2, receive: 2.05, shoot: 3, flight: 0.7, target: [-POST + 0.02, 0.15, 0.7], bend: 0.3 },
  },
  wide: {
    A: { finish: 'wide', label: 'Across goal', passer: [k(0, 0.8, 12.6), k(1.2, 1.4, 10.6)], shooter: [k(0, 6.2, 10.2), k(1.3, 5.6, 7.8), k(2.05, 5, 6.8), k(3, 4.2, 5.8)], pass: 1.2, receive: 2.05, shoot: 3, flight: 0.62, target: [-3.9, 0, 0.45], bend: 0.15 },
    B: { finish: 'wide', label: 'Dragged near post', passer: [k(0, -1.6, 12.4), k(1.25, -1, 10.4)], shooter: [k(0, 6.8, 9.6), k(1.3, 6.2, 7.4), k(2.1, 5.6, 6.4), k(3.05, 4.8, 5.2)], pass: 1.25, receive: 2.1, shoot: 3.05, flight: 0.46, target: [3.75, 0, 0.3], bend: 0 },
    C: { finish: 'wide', label: 'Curl just beyond the far post', passer: [k(0, 2.6, 13.2), k(1.2, 2, 11.4)], shooter: [k(0, -6.6, 11.6), k(1.3, -5.8, 10), k(2.05, -5.1, 9.2), k(3.05, -3.8, 8.4)], pass: 1.2, receive: 2.05, shoot: 3.05, flight: 0.82, target: [4.05, 0, 1.55], bend: -0.9 },
  },
  over: {
    A: { finish: 'wide', label: 'Rising long shot', passer: [k(0, -3, 17), k(1.2, -2.4, 15.8)], shooter: [k(0, 2.4, 18), k(1.3, 1.8, 16.6), k(2.05, 1.2, 16), k(2.8, 0.8, 15.4)], pass: 1.2, receive: 2.05, shoot: 2.8, flight: 0.95, target: [0.6, 0, BAR + 0.9], bend: -0.1, lift: 0.8 },
    B: { finish: 'wide', label: 'Volley over', passer: [k(0, -6.6, 12), k(1.2, -7.4, 8), k(2.1, -7.2, 5)], shooter: [k(0, 1.2, 12), k(1.5, 0.8, 8.6), k(2.95, 0.4, 7.2)], pass: 2.1, receive: 2.95, shoot: 2.95, flight: 0.55, target: [-1, 0, BAR + 1], bend: 0, loft: 1.4, meet: 0.8, lift: 0.4 },
    C: { finish: 'wide', label: 'Close-range lift', passer: [k(0, 6, 10), k(1.3, 6.6, 6), k(2.2, 6.2, 3.6)], shooter: [k(0, 0, 9), k(1.6, 0.4, 5.4), k(2.85, 0.6, 3.6)], pass: 2.2, receive: 2.85, shoot: 2.85, flight: 0.4, target: [0.4, 0, BAR + 0.55], bend: 0, lift: 0.5 },
  },
  bar: {
    A: { finish: 'bar', label: 'Straight down and out', passer: [k(0, 4, 15), k(1.2, 3.4, 13)], shooter: [k(0, -1.4, 16), k(1.3, -1, 14.2), k(2.05, -0.6, 13.4), k(2.9, -0.2, 12.4)], pass: 1.2, receive: 2.05, shoot: 2.9, flight: 0.8, target: [-0.6, 0, BAR], bend: 0.1, out: 3, up: -2.5, lift: 0.5 },
    B: { finish: 'bar', label: 'Up and over', passer: [k(0, -4.6, 15), k(1.25, -4, 13)], shooter: [k(0, 2.6, 16.6), k(1.3, 2, 14.8), k(2.1, 1.4, 14.2), k(2.95, 1, 13.4)], pass: 1.25, receive: 2.1, shoot: 2.95, flight: 0.85, target: [1.2, 0, BAR], bend: -0.1, out: -3, up: 2.6, lift: 0.7 },
    C: { finish: 'bar', label: 'Return into the area', passer: [k(0, 6, 12), k(1.3, 6.6, 8.6), k(2.1, 6.2, 6.6)], shooter: [k(0, -2, 12), k(1.5, -1.4, 9), k(2.9, -0.8, 7.4)], pass: 2.1, receive: 2.9, shoot: 2.9, flight: 0.5, target: [0.4, 0, BAR], bend: 0, out: 7, up: 1.2, loft: 1.1, meet: 0.6, lift: 0.4 },
  },
  blocked: {
    A: { finish: 'block', label: 'Sliding defender', passer: [k(0, -3, 14), k(1.2, -2.4, 12)], shooter: [k(0, 3, 13), k(1.3, 2.4, 11), k(2.05, 1.8, 10.2), k(2.9, 1.2, 9.2)], pass: 1.2, receive: 2.05, shoot: 2.9, flight: 0.16, target: [0, 0, 0], bend: 0, blocker: [k(0, 0.4, 7), k(2, 0.8, 7.6), k(2.9, 1, 8.2)], out: 3 },
    B: { finish: 'block', label: 'Standing block', passer: [k(0, 4.4, 14.4), k(1.25, 3.8, 12.4)], shooter: [k(0, -2.2, 14), k(1.3, -1.8, 12.2), k(2.1, -1.2, 11.4), k(2.95, -0.8, 10.4)], pass: 1.25, receive: 2.1, shoot: 2.95, flight: 0.22, target: [0, 0, 0], bend: 0, blocker: [k(0, -0.2, 6.6), k(2.1, -0.6, 8), k(2.95, -0.6, 8.6)], out: 4.5, up: 2 },
    C: { finish: 'block', label: 'Last-ditch goal-line clearance', passer: [k(0, 6, 10), k(1.3, 6.4, 6.4), k(2.2, 6, 4)], shooter: [k(0, -1.4, 8), k(1.6, -1, 4.6), k(2.85, -0.6, 3.4)], pass: 2.2, receive: 2.85, shoot: 2.85, flight: 0.34, target: [0, 0, 0], bend: 0, blocker: [k(0, 1.6, 2.4), k(2.4, 0.4, 0.8), k(3.2, -0.6, 0.4)], out: 6, up: 2.2 },
  },
  scuffed: {
    A: { finish: 'wide', label: 'Weak contact', passer: [k(0, -1, 13), k(1.3, -0.4, 10.6)], shooter: [k(0, 5.2, 11), k(1.4, 4.6, 8.4), k(2.2, 4, 7.4), k(3, 3.4, 6.4)], pass: 1.3, receive: 2.2, shoot: 3, flight: 1.4, target: [3.7, 0, 0.2], bend: 0, lift: 0 },
    B: { finish: 'wide', label: 'Mis-hit bouncing ball', passer: [k(0, 5, 12), k(1.3, 5.6, 9)], shooter: [k(0, -1.6, 13), k(1.5, -1, 10), k(2.45, -0.6, 8.4)], pass: 1.3, receive: 2.45, shoot: 2.45, flight: 0.9, target: [-4.2, 0, 0.7], bend: 0.4, loft: 0.9, meet: 0.5, lift: 0.3 },
    C: { finish: 'wide', label: 'Loss of balance when shooting', passer: [k(0, -4.4, 12), k(1.25, -3.8, 10)], shooter: [k(0, 2.4, 12), k(1.4, 1.8, 9.8), k(2.1, 1.2, 8.8), k(2.95, 0.4, 7.6)], pass: 1.25, receive: 2.1, shoot: 2.95, flight: 0.75, target: [-3.9, 0, 1.5], bend: -0.3, lift: 0.9 },
  },
  rounded: {
    A: { finish: 'wide', label: 'Angle becomes too tight', passer: [k(0, -2, 15), k(1.2, -1.4, 13)], shooter: [k(0, 1.6, 14), k(1.4, 1.2, 9.6), k(2.4, 1.8, 4.6), k(3.2, 3.4, 2.2), k(3.6, 4, 1.6)], pass: 1.2, receive: 1.4, shoot: 3.6, flight: 0.4, target: [POST + 0.5, 0, 0.4], bend: 0, lift: 0.1 },
    B: { finish: 'wide', label: 'Side netting', passer: [k(0, 3, 15), k(1.2, 2.6, 13)], shooter: [k(0, -1.6, 14), k(1.4, -1.2, 9.6), k(2.4, -1.6, 4.4), k(3.2, -3.2, 2.6), k(3.6, -3.8, 2)], pass: 1.2, receive: 1.4, shoot: 3.6, flight: 0.36, target: [-POST - 0.42, 0, 0.6], bend: 0, lift: 0.2 },
    C: { finish: 'wide', label: 'Open-goal miss', passer: [k(0, 0, 15), k(1.2, 0.4, 13)], shooter: [k(0, -3, 14), k(1.4, -2.4, 9.6), k(2.4, -1.4, 5), k(3.2, -2.4, 2.8), k(3.5, -2, 2.6)], pass: 1.2, receive: 1.4, shoot: 3.5, flight: 0.4, target: [-POST - 0.6, 0, 0.3], bend: 0, lift: 0.1 },
  },
}
