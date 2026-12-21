export interface TeaTrayConfig {
  /** How hard leaning the wrong way (or not leaning) pushes the tea. */
  push: number
  /** How strongly the tea settles back to level. */
  spring: number
  damping: number
  /** The tea goes over the rim past this slosh. */
  rim: number
  /** Tea lost each second, for each unit past the rim. */
  spillRate: number
  /** The slosh can go no further than this. */
  maxSlosh: number
}

export interface TeaRouteConfig {
  /** Nothing happens for this long after the bus pulls away. */
  firstAtMs: number
  /** Time between one thing and the next. */
  gapMs: [number, number]
  bendMs: [number, number]
  /** A bend's push builds up and dies away over this long. */
  easeMs: number
  bendForce: [number, number]
  potholeKick: [number, number]
  brakeKick: [number, number]
  /** How often each kind comes up. */
  weights: { bend: number, pothole: number, brake: number }
}

export interface TeaConfig {
  minPlayers: number
  /** To pick tilt or thumbs and hold the tray. Everyone ready starts the bus sooner. */
  boardMs: number
  countdownMs: number
  rideMs: number
  /** A road sign shows this long before what it warns of. */
  signLeadMs: number
  /** Phones send their tea level this often. */
  reportMs: number
  /** The room sends everyone's levels out this often. */
  beatMs: number
  /** After the ride the room waits this long for the last levels. */
  finishGraceMs: number
  /**
   * A phone must report within this long of the end of the ride to finish it. One that went quiet sooner dropped out
   * (closed the app, lost signal): its tea counts as spilt, however full it last said it was.
   */
  finishWindowMs: number
  /** A Request Stop jolts the room this long after it is rung. */
  bellDelayMs: number
  bellKick: number
  /** No bell this close to the end. */
  bellCutoffMs: number
  fullCup: number
  /** The simulation step on the phone, so every phone runs the same physics. */
  stepMs: number
  tray: TeaTrayConfig
  route: TeaRouteConfig
}

export const TEA_CONFIG: TeaConfig = {
  minPlayers: 2,
  boardMs: 25_000,
  countdownMs: 3_000,
  rideMs: 40_000,
  signLeadMs: 1_000,
  reportMs: 2_000,
  beatMs: 1_000,
  finishGraceMs: 2_500,
  finishWindowMs: 5_000,
  bellDelayMs: 700,
  bellKick: 3.2,
  bellCutoffMs: 2_000,
  fullCup: 100,
  stepMs: 1000 / 60,
  tray: { push: 20, spring: 6, damping: 2.5, rim: 0.85, spillRate: 12, maxSlosh: 1.5 },
  route: {
    firstAtMs: 2_500,
    gapMs: [900, 2_000],
    bendMs: [1_800, 3_200],
    easeMs: 350,
    bendForce: [0.45, 0.85],
    potholeKick: [2.2, 3],
    brakeKick: [3, 3.8],
    weights: { bend: 5, pothole: 3, brake: 2 },
  },
}

export function teaConfigProblems(config: TeaConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 1)
    problems.push('tea.minPlayers must be at least 1')
  for (const [name, value] of [['rideMs', config.rideMs], ['reportMs', config.reportMs], ['beatMs', config.beatMs], ['stepMs', config.stepMs], ['fullCup', config.fullCup]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`tea.${name} must be a positive number`)
  }
  if (!(config.finishWindowMs >= config.reportMs))
    problems.push('tea.finishWindowMs must be at least tea.reportMs, or a phone still riding could miss it')
  if (config.tray.rim <= 0 || config.tray.maxSlosh <= config.tray.rim)
    problems.push('tea.tray.maxSlosh must be past the rim')
  if (config.route.gapMs[0] <= 0 || config.route.gapMs[1] < config.route.gapMs[0])
    problems.push('tea.route.gapMs must be a range of positive times')
  return problems
}
