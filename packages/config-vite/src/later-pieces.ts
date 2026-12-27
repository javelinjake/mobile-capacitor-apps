import type { Plugin, Rollup } from 'vite'
import { parse, resolve } from 'node:path'

/**
 * Has the pieces that come after a small first screen on their way as soon as that screen has its styles, instead of when
 * React has started and asked for them. They are asked for in turn, each once the one before is here, so a game engine
 * never holds up the page it is behind, and at a low priority, so neither holds up the first screen. They are only
 * fetched, not run: the app still imports them itself, and nothing changes if they do not come.
 *
 * They are not in the size `bundle-budget.mjs` counts, which is what the first screen waits for.
 */
export function laterPieces(root: string, entries: string[]): Plugin {
  return {
    name: 'ld-later-pieces',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html, { bundle }) => bundle && entries.length
        ? [{ tag: 'script', children: askInTurn(filesOf(bundle, entries.map(entry => resolve(root, entry)), html)), injectTo: 'body' }]
        : [],
    },
  }
}

/** The files each piece needs, leaving out what the page or an earlier piece already has. */
export function filesOf(bundle: Rollup.OutputBundle, entries: string[], html: string): string[][] {
  const chunks = Object.values(bundle).filter(one => one.type === 'chunk')
  const asked = new Set<string>()
  return entries.map((entry) => {
    // A file that only passes others on has no module of its own left in the build, only its name.
    const start = chunks.find(chunk => chunk.isDynamicEntry && (chunk.facadeModuleId ?? chunk.name) === (chunk.facadeModuleId ? entry : parse(entry).name))
    if (!start)
      throw new Error(`${entry} is not a piece of its own in this build. It has to be asked for with import('...'), and nothing in the first download may import it.`)
    const files: string[] = []
    const add = (file: string) => {
      if (asked.has(file) || html.includes(`"/${file}"`))
        return
      asked.add(file)
      files.push(`/${file}`)
      const chunk = bundle[file]
      if (chunk?.type !== 'chunk')
        return
      chunk.viteMetadata?.importedCss.forEach(add)
      chunk.imports.forEach(add)
    }
    add(start.fileName)
    return files
  })
}

/** A script in the page waits for the styles above it, so this runs as the first screen is about to be drawn. */
function askInTurn(pieces: string[][]): string {
  return `{
      const ask = files => Promise.all(files.map(file => new Promise((done) => {
        const link = document.createElement('link')
        const isStyle = file.endsWith('.css')
        link.rel = isStyle ? 'preload' : 'modulepreload'
        if (isStyle) link.as = 'style'
        link.crossOrigin = ''
        link.fetchPriority = 'low'
        link.onload = link.onerror = done
        link.href = file
        document.head.append(link)
      })));
      ${JSON.stringify(pieces)}.reduce((before, files) => before.then(() => ask(files)), Promise.resolve())
    }`
}
