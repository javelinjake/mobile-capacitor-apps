import type { LayoutId } from '../ids'
import type { RoadSurface, RuleId } from './config'

/**
 * The houses of the tour in the order they are met, twelve to a year. `rooms` are the six circuits in the order they
 * are built, `rules` is what is odd about how this house pays, and `road` is what is spilt on its floors. The names,
 * the colours and who lives there are in the app. New rooms turn up over the first two and a bit years, and each year
 * ends in the dining room.
 */
export interface HouseEntry {
  rooms: readonly LayoutId[]
  rules: readonly RuleId[]
  road: RoadSurface
}

export const HOUSES: readonly HouseEntry[] = [
  { rooms: ['bathroom', 'garage', 'club', 'landing', 'kitchen', 'loft'], rules: [], road: 'gravel' },
  { rooms: ['hallway', 'study', 'garden', 'hall', 'conservatory', 'lounge'], rules: ['motors'], road: 'sun' },
  { rooms: ['landing', 'loft', 'garage', 'kitchen', 'club', 'bathroom'], rules: ['prizes'], road: 'dust' },
  { rooms: ['hall', 'playroom', 'study', 'conservatory', 'hallway', 'garden'], rules: ['turbo'], road: 'wet' },
  { rooms: ['kitchen', 'bathroom', 'landing', 'lounge', 'garage', 'loft'], rules: ['cars'], road: 'oil' },
  { rooms: ['playroom', 'club', 'study', 'hall', 'hallway', 'conservatory'], rules: ['sponsors'], road: 'rug' },
  { rooms: ['landing', 'loft', 'garden', 'lounge', 'kitchen', 'bathroom'], rules: ['crew'], road: 'dust' },
  { rooms: ['playroom', 'utility', 'hallway', 'garage', 'conservatory', 'study'], rules: ['batteries'], road: 'oil' },
  { rooms: ['lounge', 'landing', 'bathroom', 'club', 'hall', 'garden'], rules: ['lucky'], road: 'sun' },
  { rooms: ['study', 'hallway', 'utility', 'loft', 'conservatory', 'playroom'], rules: ['laps'], road: 'wet' },
  { rooms: ['garage', 'club', 'kitchen', 'lounge', 'hall', 'garden'], rules: ['taps'], road: 'rug' },
  { rooms: ['utility', 'hallway', 'landing', 'bathroom', 'playroom', 'cup'], rules: ['lucky'], road: 'gravel' },
  { rooms: ['conservatory', 'loft', 'club', 'hall', 'garage', 'kitchen'], rules: ['laps'], road: 'rug' },
  { rooms: ['garden', 'cellar', 'study', 'utility', 'lounge', 'playroom'], rules: ['cars'], road: 'sun' },
  { rooms: ['bathroom', 'cellar', 'landing', 'hall', 'conservatory', 'club'], rules: ['crew'], road: 'wet' },
  { rooms: ['cellar', 'loft', 'garden', 'utility', 'kitchen', 'study'], rules: ['sponsors'], road: 'oil' },
  { rooms: ['hallway', 'bathroom', 'garage', 'cellar', 'lounge', 'playroom'], rules: ['motors'], road: 'dust' },
  { rooms: ['cellar', 'hall', 'utility', 'club', 'loft', 'study'], rules: ['turbo'], road: 'gravel' },
  { rooms: ['kitchen', 'shed', 'cellar', 'garage', 'landing', 'hallway'], rules: ['batteries'], road: 'wet' },
  { rooms: ['utility', 'conservatory', 'lounge', 'playroom', 'shed', 'bathroom'], rules: ['taps'], road: 'rug' },
  { rooms: ['garage', 'shed', 'club', 'hallway', 'garden', 'cellar'], rules: ['prizes'], road: 'oil' },
  { rooms: ['hall', 'shed', 'loft', 'conservatory', 'lounge', 'kitchen'], rules: ['motors'], road: 'sun' },
  { rooms: ['landing', 'study', 'playroom', 'shed', 'garden', 'cellar'], rules: ['prizes'], road: 'dust' },
  { rooms: ['club', 'hallway', 'utility', 'garage', 'shed', 'cup'], rules: ['laps'], road: 'gravel' },
  { rooms: ['loft', 'study', 'hall', 'shed', 'cellar', 'kitchen'], rules: ['prizes', 'cars'], road: 'dust' },
  { rooms: ['lounge', 'terrace', 'bathroom', 'playroom', 'shed', 'utility'], rules: ['lucky', 'motors'], road: 'gravel' },
  { rooms: ['garden', 'terrace', 'cellar', 'conservatory', 'landing', 'club'], rules: ['turbo', 'prizes'], road: 'sun' },
  { rooms: ['terrace', 'playroom', 'shed', 'garage', 'hall', 'bathroom'], rules: ['batteries', 'taps'], road: 'rug' },
  { rooms: ['cellar', 'landing', 'terrace', 'hallway', 'kitchen', 'garden'], rules: ['taps', 'lucky'], road: 'oil' },
  { rooms: ['conservatory', 'loft', 'study', 'lounge', 'shed', 'terrace'], rules: ['sponsors', 'turbo'], road: 'wet' },
  { rooms: ['landing', 'hallway', 'utility', 'cellar', 'terrace', 'playroom'], rules: ['laps', 'taps'], road: 'sun' },
  { rooms: ['shed', 'bathroom', 'terrace', 'garage', 'conservatory', 'garden'], rules: ['cars', 'batteries'], road: 'gravel' },
  { rooms: ['utility', 'study', 'club', 'hall', 'loft', 'terrace'], rules: ['motors', 'laps'], road: 'dust' },
  { rooms: ['lounge', 'terrace', 'conservatory', 'bathroom', 'shed', 'kitchen'], rules: ['crew', 'motors'], road: 'rug' },
  { rooms: ['playroom', 'club', 'garden', 'landing', 'garage', 'study'], rules: ['batteries', 'lucky'], road: 'oil' },
  { rooms: ['utility', 'terrace', 'shed', 'loft', 'lounge', 'cup'], rules: ['lucky', 'turbo'], road: 'wet' },
]
