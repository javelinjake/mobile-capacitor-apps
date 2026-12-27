import type { bonfireGame } from '@ld/little-fixing-core'

/**
 * The seven kinds of firework, by what each one does once it is up, so that no two are the same shape in the dark. How to
 * read the letters is in `ink.ts`.
 */
export const FIREWORK_ICONS: Record<`firework-${bonfireGame.Kind}`, readonly string[]> = {
  // Like a tap, only up.
  'firework-fountain': [
    '...A..A.....',
    '.A...H...A..',
    '...H.A.H....',
    'A..A.H.A..A.',
    '.H..HAH..H..',
    '...A.H.A....',
    '.....A......',
    '....HAH.....',
    '....RRr.....',
    '....RWr.....',
    '....RRr.....',
    '...ccccc....',
  ],
  // Round and round, and nailed to a post.
  'firework-wheel': [
    '..LLLL......',
    '.L....LL..L.',
    'L..MM...L.L.',
    'L.M..M..L.L.',
    'L.M.W.M.M.L.',
    'L..M..M.M.L.',
    '.L...MM..L..',
    '..LL....L...',
    '....LLLLi...',
    '.....Z......',
    '.....Z......',
    '.....Z......',
  ],
  // One star at a time, each a different colour.
  'firework-candle': [
    '......PP....',
    '......RR....',
    '............',
    '....LL......',
    '....GG......',
    '............',
    '.....QQ.....',
    '.....UU.....',
    '............',
    '....UUu.....',
    '....WWw.....',
    '....UUu.....',
  ],
  // Up, and then everywhere.
  'firework-rocket': [
    'P....R....P.',
    '.P...R...P..',
    '..R..P..R...',
    '...R.W.R....',
    '............',
    'RRP.WWW.PRR.',
    '............',
    '...R.W.R....',
    '..R..P..R...',
    '.P...R...P..',
    'P....R....P.',
    '............',
  ],
  // Comes down very slowly.
  'firework-willow': [
    '....AAAA....',
    '..AAH..HAA..',
    '.AH.H..H.HA.',
    '.H.H.HH.H.H.',
    'A..H.HH.H..A',
    'H.Y..HH..Y.H',
    'H.Y..YY..Y.H',
    'Y.Y..YY..Y.Y',
    'Y....YY....Y',
    'y.y......y.y',
    'y..........y',
    '............',
  ],
  // Sounds like popcorn.
  'firework-crackler': [
    '..W....W....',
    '.WWW..WWW...',
    '..W....W..C.',
    '....C....CCC',
    '.C.CCC....C.',
    'CCC.C..W....',
    '.C....WWW.W.',
    '...W...W....',
    '..WWW....C..',
    '...W..C.CCC.',
    '.....CCC.C..',
    '......C.....',
  ],
  // That’s everything it does.
  'firework-whistler': [
    '......VVVV..',
    '......VvvV..',
    '......V..V..',
    '......V..V..',
    '...VVVV..V..',
    '..VvvV.VVV..',
    '..VvvVVvvV..',
    '..VVV.VvvV..',
    '......VVV...',
    '.c..........',
    'c.c.c.......',
    '...c.c......',
  ],
}
