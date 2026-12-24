import type { CauseId } from './cause'

/**
 * The one sentence at the bottom of the report, grouped by what caused the worst moment. The words in brackets are
 * filled in: {moment} is the surge ("half-time"), {early} is how long before it the gas was started ("four seconds"),
 * {part} is the part of the day ("evening"), and {town} is the first town to go dark.
 *
 * Every sentence in a group has to be true whenever that group is picked. One that needs a surge or a dark town is
 * passed over when there was none, so each group needs a sentence or two that can always be said. A test checks.
 */
export const SENTENCES: Record<CauseId, readonly string[]> = {
  'gas-early': [
    'The gas you started {early} early saved the {part}.',
    'You had the gas going {early} before {moment}. That was the whole {part}, right there.',
    '{early} of warning, and you used every one of them.',
    'The gas was already climbing when {moment} came. Nobody will ever thank you.',
    'You started the gas {early} early. It looked like luck. It wasn’t.',
    'By the time {moment} arrived, the gas was on its way to meet it.',
  ],
  'gas-late': [
    'The gas arrived just as everyone sat back down.',
    'The gas and {moment} set off together. The gas needed a head start.',
    'You waited for {moment} to happen. {town} would’ve liked some notice.',
    'By the time the gas got there, {town} was looking for candles.',
    'Gas takes ten seconds to climb a gigawatt. {moment} was quicker than that.',
    'You saw {moment} coming. The gas needed to see it coming too.',
  ],
  'reservoir-empty': [
    'You ran the reservoir dry before {moment} was over.',
    'You ran the reservoir dry with the day still going.',
    'The reservoir ran out before the kettles did.',
    'Twenty seconds of water, and you needed twenty-one.',
    'There was nothing left behind the dam when {town} needed it.',
    'You used every drop behind the dam. It needed one more.',
  ],
  'too-much': [
    'You were so ready for {moment} that you broke a wind farm.',
    'So much power that a wind farm switched itself off in protest.',
    'You over-catered. A wind farm went home early.',
    'There was power for everybody, and then for everybody again.',
    'You kept pouring after everybody had had enough. A wind farm gave up first.',
    'Too keen by half. The wind farm couldn’t take it.',
  ],
  'a-bit-much': [
    'Your worst moment was having slightly too much. There are worse problems.',
    'You made a little more than anybody wanted. It’s a nice way to be wrong.',
    'A touch too much power, and nobody noticed but the needle.',
    'You were still pouring when everyone had put their cups down.',
  ],
  'not-enough': [
    'You were ready for {moment}. You just weren’t ready enough.',
    'The gas had a head start. {moment} caught it up.',
    'You started {early} early, and {town} still went dark. It needed more.',
    'Right idea, right time, not quite enough of it.',
  ],
  'close-call': [
    'You kept {moment} going with your fingertips. Start the gas sooner and breathe out.',
    'That was nerve, and a bit of luck.',
    'Everybody got their tea. They’ve no idea how close it was.',
    'The gas was late for {moment}, and you got away with it.',
  ],
  'station-tripped': [
    'A power station fell over, and it wasn’t your fault. What came next was.',
    'You lost a power station in half a second. The reservoir’s for exactly that.',
    'Nobody warned you about the power station. Nobody ever does.',
    'The station went without a word. It’s the water you kept back that counts.',
  ],
  'wind-dropped': [
    'The wind dropped, and the gas was in no hurry.',
    'You trusted the wind. The wind had other plans.',
    'The wind left early. The gas should’ve been on its way by then.',
    'It’s free, and it does as it likes. Today it liked to stop.',
  ],
  'crept-up': [
    'It crept up on you a tenth at a time. Keep the gas moving.',
    'Nothing went wrong in one go. It just slid.',
    'No surge, no drama, and the needle still wandered off.',
    'It went quiet, and quiet’s when it slips.',
  ],
  'hands-off': [
    'You watched it happen. So did everybody else, in the dark.',
    'You didn’t touch a thing. It showed.',
    'Turns out it doesn’t run itself.',
  ],
  'dead-calm': [
    'The needle never left the green. There’s nothing else to say.',
    'It never left the green, start to finish. Frame it.',
  ],
}

/** Sentences that only make sense at a football match, added to the ones above on Cup final. */
export const CUP_FINAL_SENTENCES: Partial<Record<CauseId, readonly string[]>> = {
  'gas-early': ['You started the gas {early} before the whistle. That’s what won it.'],
  'gas-late': ['You waited for the whistle. So did {town}.'],
  'reservoir-empty': ['You ran the reservoir dry on the first whistle.'],
}
