/**
 * The 3, 2, 1, Go before a run, counted in simulation ticks rather than with timers. While the stage is paused (the
 * pause menu, or the app in the background) there are no ticks, so the countdown cannot reach Go behind the menu.
 */
export class TickCountdown {
  private startTick: number | null = null
  private shown = 0
  private readonly ticksPerBeat: number

  constructor(tickHz: number, readonly from = 3, beatSeconds = 0.9) {
    this.ticksPerBeat = Math.max(1, Math.round(beatSeconds * tickHz))
  }

  /** True between `begin` and Go. */
  get active() {
    return this.startTick !== null
  }

  /** Count from the top, starting at this tick. Used at the start and again on resume. Returns the number to show. */
  begin(tick: number) {
    this.startTick = tick
    this.shown = this.from
    return this.from
  }

  /** Call every tick. Returns the new number when it changes (0 is Go, which ends the countdown), otherwise null. */
  step(tick: number): number | null {
    if (this.startTick === null)
      return null
    const value = Math.max(0, this.from - Math.floor((tick - this.startTick) / this.ticksPerBeat))
    if (value === this.shown)
      return null
    this.shown = value
    if (value === 0)
      this.startTick = null
    return value
  }
}
