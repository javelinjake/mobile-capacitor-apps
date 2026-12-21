import type { Capability, PipelineConfig, SourceAdapter } from './types'

export interface SourceState {
  id: string
  enabled: boolean
  configured: boolean
  provides: Capability[]
  trust: number
}

export interface Registry {
  /** Enabled and configured, in the config's order. */
  active: SourceAdapter[]
  states: SourceState[]
  notices: string[]
  trustOf: (id: string) => number
}

/** The adapters the config switches on and the environment can run. A source that cannot run is skipped, not fatal. */
export function buildRegistry(adapters: SourceAdapter[], config: PipelineConfig, env: Record<string, string | undefined>): Registry {
  const byId = new Map(adapters.map(adapter => [adapter.id, adapter]))
  const notices: string[] = []
  const active: SourceAdapter[] = []
  const states: SourceState[] = []
  for (const [id, settings] of Object.entries(config.sources)) {
    const adapter = byId.get(id)
    if (!adapter) {
      notices.push(`Source ${id} is in the config but has no adapter. Skipped.`)
      continue
    }
    const configured = adapter.isConfigured(env)
    states.push({ id, enabled: settings.enabled, configured, provides: adapter.provides, trust: settings.trust ?? 1 })
    if (!settings.enabled)
      notices.push(`Source ${id} is switched off. Skipped.`)
    else if (!configured)
      notices.push(`Source ${id} is not configured${settings.keyEnv ? ` (set ${settings.keyEnv})` : ''}. Skipped.`)
    else
      active.push(adapter)
  }
  return { active, states, notices, trustOf: id => config.sources[id]?.trust ?? 1 }
}
