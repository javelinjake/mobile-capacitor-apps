import type { Save } from '../types'

export function newSave(): Save {
  return {
    version: 1,
    bought: false,
    freeTermUsed: false,
    termsPlayed: 0,
    bestMonths: 0,
    endings: [],
    regularsMet: [],
    byLaws: [],
    lastSeen: {},
    settings: {
      buttonsOnly: false,
      largePrint: false,
      lessMovement: null,
      showChanges: false,
      sound: true,
      shareCounts: null,
    },
    launches: 0,
  }
}
