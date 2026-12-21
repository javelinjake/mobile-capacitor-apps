// The word filter for names other players see: crew names, mottos and club names. The server checks it; the app can
// too, for a quicker answer. It matches whole words (and their common endings), so real names like Scunthorpe, Arsenal
// or Penistone pass, and undoes the usual disguises: digits for letters, stretched letters and spaced-out letters. A
// few slurs with no innocent use are caught inside other words as well. What it misses, a report reaches.
//
// The lists are ROT13, so the source reads clean. Decode one with `rot13('...')` to review it.

const rot13 = (text: string) => text.replace(/[a-z]/g, letter => String.fromCharCode(((letter.charCodeAt(0) - 97 + 13) % 26) + 97))

const decode = (list: string) => list.split(' ').map(rot13)

/** Whole words, with their common endings (s, ed, er, ing and so on). */
const WORDS = decode('shpx fuvg phag jnax jnaxre gjng obyybpxf cevpx qvpx pbpx chffl ovgpu onfgneq nefr nefrubyr nffubyr nff fyhg juber gvgf xabo xabournq oryyraq cvff avttre avttn snttbg snt ergneq fcnfgvp fcnm cnxv puvax xvxr jbt pbba genaal qlxr tbbx enturnq jrgonpx cbea encr encvfg frk anmv uvgyre xxx wvmm qvyqb nany cravf intvan obbof abapr cnrqb crqb crqbcuvyr cnrqbcuvyr wvunq urvy fpebghz pyvg zbgureshpxre zvatr gbffre')
/** The start of a word: these do not begin an innocent one. */
const PREFIXES = decode('shpx fuvg phag jnax gjng avtt sntt zbgures onfgneq ovgpu juber fyhg ergneq cnrqb crqb')
/** Anywhere, even inside another word. */
const INSIDE = decode('avttre avttn snttbg cnrqb zbgureshpx')
const ENDINGS = ['', 's', 'es', 'ed', 'er', 'ers', 'ing', 'y', 'ie', 'ies']

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g' }

/** Lower case, accents off, digits back to letters, anything else a space: "Ph00CK" reads "phoock". */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[0-9!|@$+]/g, char => LEET[char] ?? char)
    .replace(/[^a-z]+/g, ' ')
    .trim()
}

/** The text as written, and with stretched letters (three or more) squeezed to one and to two: "fuuuck", "asss". */
const readings = (text: string) => [text, text.replace(/([a-z])\1{2,}/g, '$1'), text.replace(/([a-z])\1{2,}/g, '$1$1')]

const WORD_SET = new Set(WORDS.flatMap(word => ENDINGS.map(ending => word + ending)))

/**
 * Whether a name has a word not allowed in names others see. Letters spelt out one at a time ("f u c k") are read as
 * one word, so are runs of short pieces.
 */
export function hasBlockedWord(text: string): boolean {
  return readings(fold(text)).some(blocked)
}

function blocked(clean: string): boolean {
  if (!clean)
    return false
  const tokens = clean.split(' ')
  // Spaced-out letters: each run of single letters is also read as one word.
  const runs: string[] = []
  let run = ''
  for (const token of tokens) {
    if (token.length === 1) {
      run += token
    }
    else {
      if (run.length > 1)
        runs.push(run)
      run = ''
    }
  }
  if (run.length > 1)
    runs.push(run)
  const joined = clean.replace(/ /g, '')
  return [...tokens, ...runs].some(token => WORD_SET.has(token) || PREFIXES.some(prefix => token.startsWith(prefix)))
    || INSIDE.some(word => joined.includes(word))
}
