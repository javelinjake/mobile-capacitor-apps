import type { DefinitionLookup } from './catalogue'
import type { CarDocument, PartInstance } from './types'
import { deriveConnections } from './lattice'

export interface Assembly {
  instanceIds: string[]
  mass: number
  wheelCount: number
}

/** The groups of parts that are joined together. Everything not in the main group is a loose piece. */
export function findAssemblies(instances: readonly PartInstance[], lookup: DefinitionLookup): Assembly[] {
  const parent = new Map<string, string>()
  const find = (id: string): string => {
    let root = id
    while (parent.get(root) !== root)
      root = parent.get(root)!
    parent.set(id, root)
    return root
  }
  for (const instance of instances)
    parent.set(instance.id, instance.id)
  for (const connection of deriveConnections(instances, lookup)) {
    const a = find(connection.a.instanceId)
    const b = find(connection.b.instanceId)
    if (a !== b)
      parent.set(a, b)
  }

  const groups = new Map<string, Assembly>()
  for (const instance of instances) {
    const root = find(instance.id)
    const group = groups.get(root) ?? { instanceIds: [], mass: 0, wheelCount: 0 }
    const definition = lookup(instance.defId, instance.defVersion)
    group.instanceIds.push(instance.id)
    group.mass += definition?.mass ?? 0
    if (definition?.wheel)
      group.wheelCount++
    groups.set(root, group)
  }
  return [...groups.values()].sort((a, b) => b.wheelCount - a.wheelCount || b.mass - a.mass || a.instanceIds[0]!.localeCompare(b.instanceIds[0]!))
}

/**
 * The assembly the car drives with: the one holding the root part if it has wheels, otherwise the one with the most
 * wheels (then the most mass). Null for an empty car.
 */
export function vehicleAssembly(car: Pick<CarDocument, 'instances' | 'rootInstanceId'>, lookup: DefinitionLookup): Assembly | null {
  const all = findAssemblies(car.instances, lookup)
  const withRoot = all.find(group => car.rootInstanceId && group.instanceIds.includes(car.rootInstanceId) && group.wheelCount > 0)
  return withRoot ?? all[0] ?? null
}

export function looseInstanceIds(car: Pick<CarDocument, 'instances' | 'rootInstanceId'>, lookup: DefinitionLookup): string[] {
  const main = vehicleAssembly(car, lookup)
  if (!main)
    return []
  const inMain = new Set(main.instanceIds)
  return car.instances.filter(instance => !inMain.has(instance.id)).map(instance => instance.id)
}

/** Parts that would come loose from the car if these were removed (not counting the removed parts themselves). */
export function detachedByRemoving(car: Pick<CarDocument, 'instances' | 'rootInstanceId'>, removeIds: readonly string[], lookup: DefinitionLookup): string[] {
  const gone = new Set(removeIds)
  const before = new Set(looseInstanceIds(car, lookup))
  const after = looseInstanceIds({ ...car, instances: car.instances.filter(instance => !gone.has(instance.id)) }, lookup)
  return after.filter(id => !before.has(id))
}
