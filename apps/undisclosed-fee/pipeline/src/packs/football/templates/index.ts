import type { Template } from '../../../templates/types'
import { leagueClubs, leagueGrounds, managedClub, managerClubs } from './clubs'
import { honourTemplates } from './honours'
import { cappedAndClub, nationalityAtClub, playedForBoth } from './players'
import { countryCaps, countryGoals, countryManagers, tournamentSquad } from './wikipedia'

/** The templates answered from facts. The list templates are in `lists.ts`: each list is one question. */
export const factTemplates: Template[] = [playedForBoth, nationalityAtClub, cappedAndClub, managedClub, managerClubs, leagueClubs, leagueGrounds, countryCaps, countryGoals, tournamentSquad, countryManagers, ...honourTemplates]
