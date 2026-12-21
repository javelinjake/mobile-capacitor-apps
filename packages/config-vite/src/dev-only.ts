import type { Plugin } from 'vite'

/** A piece of development or playtest code found in a release build: the file and the marker that gave it away. */
export interface DevOnlyLeak {
  file: string
  marker: string
}

/**
 * The markers of development and playtest code found in a build's files. A marker is a string that survives
 * minification and appears only in that code: a `window` hook's name (`__pixelPitchClock`), a playtest tool's label.
 */
export function findDevOnly(files: ReadonlyArray<{ file: string, code: string }>, markers: readonly string[]): DevOnlyLeak[] {
  return files.flatMap(({ file, code }) => markers.filter(marker => code.includes(marker)).map(marker => ({ file, marker })))
}

/**
 * Fails a live build (`VITE_DATA_MODE=live`) whose output still holds development or playtest code: a mock clock,
 * test rewards, fault injection, playtest tools. Such code is meant to be dropped at build time (a test on
 * `import.meta.env.VITE_DATA_MODE`), and a module-level side effect is enough to keep it, so the output is checked.
 * Mock builds (tests, Lighthouse, the playtest APK) are not checked: they are meant to have it.
 */
export function devOnlyGuard(markers: readonly string[]): Plugin {
  let live = false
  return {
    name: 'ld-dev-only-guard',
    apply: 'build',
    configResolved(config) {
      live = (config.env as Record<string, string | undefined>).VITE_DATA_MODE === 'live'
    },
    generateBundle(_options, bundle) {
      if (!live || markers.length === 0)
        return
      const files = Object.values(bundle).map(output => ({ file: output.fileName, code: output.type === 'chunk' ? output.code : typeof output.source === 'string' ? output.source : '' }))
      const leaks = findDevOnly(files, markers)
      if (leaks.length > 0)
        this.error(`A live build holds development or playtest code: ${leaks.map(leak => `"${leak.marker}" in ${leak.file}`).join(', ')}. Guard it with import.meta.env.VITE_DATA_MODE !== 'live' (docs/native-release.md, "Release builds hold no development code").`)
    },
  }
}
