import type { BandId, GameConfig, StoryLineId, StoryLines } from '../config'

// What every edition shares: the numbers. A sport brings only its words (band labels, story card lines, miss jokes),
// so a league in one sport is scored exactly as a league in another. A sport that really needs a different number
// can spread the result and change it.

export interface EditionWords {
  /** What each band is called, dearest first. */
  bands: Record<BandId, string>
  panicLabel: string
  storyLines: Record<StoryLineId, StoryLines>
  misses: GameConfig['misses']['copy']
}

const FEES: Array<{ id: BandId, minShare: number, fee: number }> = [
  { id: 'marquee', minShare: 0.25, fee: 40 },
  { id: 'big-money', minShare: 0.1, fee: 25 },
  { id: 'solid', minShare: 0.03, fee: 12 },
  { id: 'bargain', minShare: 0.01, fee: 4 },
  { id: 'steal', minShare: 0.002, fee: 1 },
  { id: 'free', minShare: 0, fee: 0 },
]

export function editionConfig(words: EditionWords): GameConfig {
  return {
    version: 1,
    questionsPerDay: 5,
    answerSeconds: 30,
    lateAllowanceMs: 3000,
    finishGraceMinutes: 15,
    minChars: 3,
    maxSuggestions: 4,
    bands: FEES.map(band => ({ id: band.id, label: words.bands[band.id], minShare: band.minShare, fee: band.fee })),
    panicFee: 50,
    panicLabel: words.panicLabel,
    missedDayFee: 250,
    pastDays: 7,
    league: { maxMembers: 20, nameMaxLength: 30, displayNameMaxLength: 16, changesPerHour: 12 },
    notifications: { maxPerDay: 3, eveningReminderHour: 19, defaultPlayHour: 8, nudgesPerMatePerDay: 1 },
    storyCards: {
      min: 3,
      max: 5,
      priority: {
        'table-move': 90,
        'free-transfer': 85,
        'same-shout': 80,
        'great-minds': 78,
        'bargain': 70,
        'panic-buy': 65,
        'splashed': 60,
        'lone-wolf': 55,
        'on-a-run': 50,
      },
      runLength: 3,
      copy: words.storyLines,
    },
    reactions: ['🔥', '😂', '🤯', '👏', '🤡'],
    misses: { bigNameFame: 90, copy: words.misses },
  }
}
