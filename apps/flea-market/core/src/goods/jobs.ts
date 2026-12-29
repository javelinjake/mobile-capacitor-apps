/** Twelve jobs on the hall, done in order. Each one changes the game a little, and the twelfth opens the doors. */

/** What the hall gives the stall. */
export interface Hall {
  spaces: number
  /** Customers in a day. */
  people: number
  /** How many of the six lines turn up. */
  lines: number
  /** How many things come out of the van before somebody leaves. */
  wait: number
  /** Extra prices everybody will sit through. */
  patience: number
  /** How often something in the van starts at least a step up. */
  better: number
  van: number
  /** People ask for better things. */
  isPosh: boolean
}

export type JobId = 'sweep' | 'awning' | 'sign' | 'lights' | 'tea-bar' | 'stalls' | 'floor' | 'gallery' | 'roof' | 'window' | 'clock' | 'doors'

export interface Job {
  id: JobId
  name: string
  cost: number
  /** What changes, for the player. */
  note: string
  gives: Partial<Hall>
}

/** As it is on day one. */
export const BARE_HALL: Hall = { spaces: 21, people: 8, lines: 4, wait: 12, patience: 0, better: 0.2, van: 38, isPosh: false }

export const JOBS: readonly Job[] = [
  { id: 'sweep', name: 'Sweep up', cost: 20, note: 'Four more spaces to put things', gives: { spaces: 25 } },
  { id: 'awning', name: 'Mend the awning', cost: 45, note: 'One more customer a day', gives: { people: 9 } },
  { id: 'sign', name: 'Paint the sign', cost: 90, note: 'Music starts turning up', gives: { lines: 5 } },
  { id: 'lights', name: 'Fix the lights', cost: 150, note: 'People wait for 16 things, not 12', gives: { wait: 16 } },
  { id: 'tea-bar', name: 'Open the tea bar', cost: 230, note: 'Everyone puts up with one more price', gives: { patience: 1 } },
  { id: 'stalls', name: 'New stalls', cost: 340, note: 'One in three things starts a step up', gives: { better: 0.32 } },
  { id: 'floor', name: 'Mend the floor', cost: 480, note: 'One more customer a day', gives: { people: 10 } },
  { id: 'gallery', name: 'Hang the gallery', cost: 650, note: 'Pictures start turning up', gives: { lines: 6 } },
  { id: 'roof', name: 'Patch the roof', cost: 750, note: 'A bigger van, 46 things', gives: { van: 46 } },
  { id: 'window', name: 'The coloured window', cost: 900, note: 'People ask for better things', gives: { isPosh: true } },
  { id: 'clock', name: 'Wind the big clock', cost: 1100, note: 'One more customer a day', gives: { people: 11 } },
  { id: 'doors', name: 'Open the doors', cost: 1500, note: 'All of them, for the first time in 30 years', gives: {} },
]

/** These come with the free game. The rest come with the one purchase. */
export const FREE_JOBS = 4

/** The hall with this many jobs done. */
export const hallAfter = (jobsDone: number): Hall => JOBS.slice(0, jobsDone).reduce((hall, job) => ({ ...hall, ...job.gives }), BARE_HALL)
