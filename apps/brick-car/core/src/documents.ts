import type { DefinitionLookup } from './catalogue'
import type { CarDocument, PartInstance, WheelGroup } from './types'
import type { Dir2 } from './units'
import { getDefinition } from './catalogue'
import { deriveConnections } from './lattice'
import { CAR_SCHEMA_VERSION } from './types'

/**
 * Short unique ids for new things. The random source always comes from the caller (the app passes the platform's
 * crypto, tests a seeded generator): the rules never pick one, so they stay deterministic.
 */
export function makeId(prefix: string, random: () => number) {
  return `${prefix}_${Math.floor(random() * 0xFFFFFFFF).toString(36).padStart(7, '0')}${Math.floor(random() * 0xFFFFFFFF).toString(36).padStart(7, '0')}`
}

export interface NewCarOptions {
  name: string
  forward?: Dir2
  now: number
  /** Where the new ids come from: see `makeId`. */
  random: () => number
  starterId?: string | null
}

export function createEmptyCar(options: NewCarOptions): CarDocument {
  const { random } = options
  return {
    schemaVersion: CAR_SCHEMA_VERSION,
    carId: makeId('car', random),
    revisionId: makeId('rev', random),
    parentRevisionId: null,
    name: options.name,
    createdAt: options.now,
    updatedAt: options.now,
    forward: (options.forward ?? [0, -1]) as CarDocument['forward'],
    rootInstanceId: null,
    instances: [],
    connections: [],
    wheelGroups: [],
    uiPreferences: {},
    thumbnailId: null,
    starterId: options.starterId ?? null,
  }
}

/** Returns a car with its connections re-derived from where the parts are. Stored connections are intent; geometry is truth. */
export function withDerivedConnections(car: CarDocument, lookup: DefinitionLookup = getDefinition): CarDocument {
  return { ...car, connections: deriveConnections(car.instances, lookup) }
}

export function instanceById(car: Pick<CarDocument, 'instances'>, id: string): PartInstance | undefined {
  return car.instances.find(instance => instance.id === id)
}

export function groupOf(car: Pick<CarDocument, 'wheelGroups'>, instanceId: string): WheelGroup | undefined {
  return car.wheelGroups.find(group => group.instanceIds.includes(instanceId))
}
