import type { EnvironmentDefinition } from '@ld/brick-car-core'
import { GARDEN, KITCHEN } from '@ld/brick-car-core'

export const ENVIRONMENTS: Record<string, EnvironmentDefinition> = {
  kitchen: KITCHEN,
  garden: GARDEN,
}
