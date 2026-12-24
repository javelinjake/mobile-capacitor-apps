/**
 * Every number that decides how the game feels. Change one line here and the grid, the simulator, the tests and the
 * screens all follow. Power is in gigawatts (GW), time is in seconds of play, and money is in thousands of pounds.
 *
 * Costs and carbon are game numbers, picked for balance. Never present them as real prices.
 */

/** The grid moves on ten times a second, however fast the screen draws. */
export const STEPS_A_SECOND = 10
export const STEP = 1 / STEPS_A_SECOND

// Frequency

/** What the grid is held at. Frequency is in hertz throughout. */
export const PERFECT = 50
/** Being 1 GW short settles this far below 50. Being 1 GW over settles this far above it. */
export const HERTZ_PER_GW = 0.7
/** How long the needle takes to catch up with the gap, which is why there is always a lag. */
export const CATCH_UP = 2.5
/** Within this of 50 is Steady, the green band. Only this time counts towards the second light. */
export const STEADY_WITHIN = 0.2
/** Within this of 50 is Drifting. Further out is Too low or Too high. */
export const DRIFTING_WITHIN = 0.5

// Blackouts

/** Below this, towns start going dark. It is the real British cut-off, last used in August 2019. */
export const BLACKOUT_BELOW = 48.8
/** While it stays below, another town goes dark this often. */
export const TOWN_EVERY = 1.5
/** What one town stops using when it goes dark. This is what closes the gap. */
export const TOWN_SIZE = 0.6
/** How long a dark town stays dark. */
export const TOWN_DARK_FOR = 15

// Too much power

/** Above this, a wind farm switches itself off. */
export const WIND_FARM_OFF_ABOVE = 50.5
export const WIND_FARM_SIZE = 1
export const WIND_FARM_OFF_FOR = 10

// Gas: slow, and cheap enough

export const GAS_LEAST = 1
export const GAS_MOST = 12
/** GW a second. This lag is the game. */
export const GAS_SPEED = 0.1

// Hydro: quick, and it runs out

export const HYDRO_MOST = 1.2
/** GW a second, so full flow is a second and a half away. */
export const HYDRO_SPEED = 0.8
/** How long a full reservoir lasts at full flow. */
export const RESERVOIR_SECONDS = 20
/** A full reservoir, in GW for a second. */
export const RESERVOIR_SIZE = HYDRO_MOST * RESERVOIR_SECONDS
/** A tenth of full flow comes back, only once the player has let go and the water has stopped. */
export const RESERVOIR_REFILL = HYDRO_MOST / 10

// Imports: late, and dear

export const IMPORTS_MOST = 3
export const IMPORTS_STEP = 0.5
/** Seconds between asking and the power starting to arrive. */
export const IMPORTS_DELAY = 6
/** GW a second, once it does. */
export const IMPORTS_SPEED = 1.5

// What it costs, for each GW for each second

export const GAS_COST = 1.1
export const IMPORTS_COST = 3.2
export const HYDRO_COST = 0.2
/** Tonnes. Everything else counts as none. */
export const GAS_CARBON = 6.5

// Wind

/** A gust is two slow waves added together. How long each takes, and how much of the gust it makes. */
export const SLOW_GUST = { pace: 7, share: 0.6 }
export const QUICK_GUST = { pace: 3.1, share: 0.4 }
