import type RAPIERType from '@dimforge/rapier3d-compat'

export type Rapier = typeof RAPIERType

let loading: Promise<Rapier> | null = null

/** Loads the physics engine once. It is a large file, so nothing imports it until a screen needs to simulate. */
export function loadRapier(): Promise<Rapier> {
  loading ??= import('@dimforge/rapier3d-compat').then(async (module) => {
    const rapier = module.default
    await rapier.init()
    return rapier
  })
  return loading
}
