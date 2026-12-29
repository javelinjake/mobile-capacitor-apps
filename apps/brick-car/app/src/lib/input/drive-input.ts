import type { DriveCommand } from '@/lib/sim/vehicle-sim'

/** `slide` is Go and Brake together, under one thumb. */
export type DriveButton = 'left' | 'right' | 'throttle' | 'brake' | 'slide'

/**
 * What the player is holding right now, from any mix of touch buttons, keyboard and controller. Each source sets its
 * own buttons, so a thumb on the steering pad, a thumb on the pedals and a key can all be down at once. Everything is
 * released when focus is lost or the screen pauses. Input comes only from the player: nothing here drives the car.
 */
export class DriveInput {
  private readonly held = new Map<string, Set<DriveButton>>()
  /** Analogue values, for a controller stick or trigger, from -1 to 1 and 0 to 1. */
  private analogue = { steer: 0, throttle: 0, brake: 0 }
  private reverseKey = false

  /** `source` is any stable name: 'touch:left', 'key', 'pad'. */
  set(source: string, button: DriveButton, down: boolean) {
    const buttons = this.held.get(source) ?? new Set<DriveButton>()
    if (down)
      buttons.add(button)
    else
      buttons.delete(button)
    this.held.set(source, buttons)
  }

  setAnalogue(values: Partial<{ steer: number, throttle: number, brake: number }>) {
    this.analogue = { ...this.analogue, ...values }
  }

  private has(button: DriveButton) {
    for (const buttons of this.held.values()) {
      if (buttons.has(button))
        return true
    }
    return false
  }

  isHeld(button: DriveButton) {
    return this.has(button)
  }

  command(): DriveCommand {
    const steer = (this.has('left') ? 1 : 0) - (this.has('right') ? 1 : 0)
    return {
      steer: (steer !== 0 ? steer : -this.analogue.steer) + 0,
      throttle: this.has('throttle') || this.has('slide') ? 1 : this.analogue.throttle,
      brake: this.has('brake') || this.has('slide') ? 1 : this.analogue.brake,
    }
  }

  /** Release everything. Called on pause, blur, background and screen change. */
  clear() {
    this.held.clear()
    this.analogue = { steer: 0, throttle: 0, brake: 0 }
    this.reverseKey = false
  }

  get reverse() {
    return this.reverseKey
  }
}

const KEYS: Record<string, DriveButton> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'throttle',
  KeyW: 'throttle',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'slide',
}

/** Keyboard support for testing and accessibility. Returns a function that removes the listeners. */
export function bindKeyboard(input: DriveInput, onKey?: (code: string) => void) {
  const down = (event: KeyboardEvent) => {
    const button = KEYS[event.code]
    if (button) {
      event.preventDefault()
      input.set('key', button, true)
    }
    else if (!event.repeat) {
      onKey?.(event.code)
    }
  }
  const up = (event: KeyboardEvent) => {
    const button = KEYS[event.code]
    if (button)
      input.set('key', button, false)
  }
  const release = () => input.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', release)
  window.addEventListener('pagehide', release)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', release)
    document.removeEventListener('visibilitychange', release)
    window.removeEventListener('pagehide', release)
  }
}
