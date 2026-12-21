// Produce a single local file for a playtest. No app configuration, account or API is needed.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const folder = new URL('../../../../playtest/', import.meta.url)
const target = new URL('pixel-pitch-replays.html', folder)
const output = await build({
  root,
  configFile: false,
  publicDir: false,
  plugins: [react(), tailwindcss()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false,
    minify: 'esbuild',
    lib: { entry: 'src/replays.tsx', name: 'ReplayLab', formats: ['iife'] },
  },
})
const files = [output].flat().flatMap(result => result.output)
const js = files.filter(file => file.type === 'chunk')
const css = files.find(file => file.fileName.endsWith('.css'))
if (js.length !== 1 || !css)
  throw new Error('Expected the replay viewer to have one script and one stylesheet.')
const template = await readFile(new URL('../replays.html', import.meta.url), 'utf8')
const html = template
  .replace('</head>', () => `<style>${css.source}</style></head>`)
  .replace('<script type="module" src="/src/replays.tsx"></script>', () => `<script>${js[0].code.replaceAll('</script', '<\\/script')}</script>`)
await mkdir(folder, { recursive: true })
await writeFile(target, html)
console.log(`Replay viewer written to ${fileURLToPath(target)}`)
