/**
 * How to do an exercise, in our own plain words: what works hardest, how to set up, two or three things to think about
 * and one thing that commonly goes wrong. Technique only. Nothing here says what a lift is good or bad for.
 */
export interface GuideEntry {
  muscles: string
  setup: string
  cues: string[]
  mistake: string
}

export function g(muscles: string, setup: string, cues: string[], mistake: string): GuideEntry {
  return { muscles, setup, cues, mistake }
}
