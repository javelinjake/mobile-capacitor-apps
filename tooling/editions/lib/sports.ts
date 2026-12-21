import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// Undisclosed Fee's sports and where each one's pipeline and Studio scripts live. Football's are in the pipeline and
// Studio packages themselves (its content package is what they read). Every other sport's are in its content package:
// apps/undisclosed-fee-<sport>/content.

export const FOOTBALL = 'football'

/** Every sport with an edition folder, football first. */
export function sports(root: string): string[] {
  const others = readdirSync(join(root, 'apps'))
    .filter(name => name.startsWith('undisclosed-fee-') && existsSync(join(root, 'apps', name, 'content', 'package.json')))
    .map(name => name.slice('undisclosed-fee-'.length))
    .sort()
  return [FOOTBALL, ...others]
}

/** The package whose `pipeline` or `studio` script runs this sport. */
export function packageFor(sport: string, tool: 'pipeline' | 'studio'): string {
  if (sport === FOOTBALL)
    return tool === 'pipeline' ? '@ld/undisclosed-fee-pipeline' : '@ld/undisclosed-fee-studio'
  return `@ld/undisclosed-fee-${sport}-content`
}

/** The pnpm arguments for `pnpm <tool> <sport> ...rest`, or a message saying what is wrong. */
export function command(root: string, tool: 'pipeline' | 'studio', args: string[]): { args: string[] } | { error: string } {
  const [sport, ...rest] = args
  const known = sports(root)
  if (!sport || !known.includes(sport))
    return { error: `Say which sport: pnpm ${tool} <${known.join('|')}>${tool === 'pipeline' ? ' <command>' : ''}` }
  return { args: ['--filter', packageFor(sport, tool), tool, ...rest] }
}
