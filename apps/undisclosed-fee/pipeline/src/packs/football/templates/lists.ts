import type { ListTemplate } from '../../../templates/types'

export const LIST_TEMPLATES: Record<string, ListTemplate> = {
  'competition-winners': { answerKind: 'club', prompt: s => `Name a club that has won the ${s}` },
  'tournament-countries': { answerKind: 'country', prompt: s => `Name a country that played at the ${s}` },
  'finalist-countries': { answerKind: 'country', prompt: s => `Name a country that has played in a ${s} final` },
  'final-venues': { answerKind: 'stadium', prompt: s => `Name a stadium that has hosted a ${s} final` },
  'award-winners': { answerKind: 'player', prompt: s => `Name a player who has won the ${s}` },
  'famous-squad': { answerKind: 'player', prompt: s => `Name a player in ${s}` },
  'famous-lineup': { answerKind: 'player', prompt: s => `Name a player who played in ${s}` },
  'manager-winners': { answerKind: 'manager', prompt: s => `Name a manager who has won the ${s}` },
}
