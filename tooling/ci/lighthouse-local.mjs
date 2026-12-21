// Mobile Lighthouse for one app, on this machine: a mock-data production build, served on :4300, then
// tooling/ci/lighthouse.mjs against it. Lighthouse runs locally only, never in CI (AGENTS.md); run it before a release.
// Usage: pnpm lighthouse <app>, for example `pnpm lighthouse undisclosed-fee` or `pnpm lighthouse @ld/app-template`.
import { spawn, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { argv, env, exit, kill } from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const port = 4300
const { apps } = JSON.parse(readFileSync(`${root}tooling/apps/apps.config.json`, 'utf8'))
const wanted = argv[2]
const entry = apps.find(app => app.packageName === wanted || app.slug === wanted)
if (!entry) {
  console.error(`Usage: pnpm lighthouse <app>, one of: ${apps.filter(app => app.lighthousePaths).map(app => app.slug).join(', ')}`)
  exit(1)
}

const build = spawnSync('pnpm', ['turbo', 'run', 'build', `--filter=${entry.packageName}`], {
  cwd: root,
  stdio: 'inherit',
  env: { ...env, VITE_DATA_MODE: 'mock', VITE_ALLOW_MOCK_BUILD: '1', VITE_FRONTEND_URL: `http://localhost:${port}` },
})
if (build.status !== 0)
  exit(build.status ?? 1)

// Its own process group, so stopping it also stops the vite process pnpm starts.
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--port', String(port), '--strictPort'], {
  cwd: `${root}${entry.path}`,
  stdio: 'ignore',
  detached: true,
})
const stop = () => {
  try {
    kill(-server.pid)
  }
  catch {}
}

let status = 1
try {
  let ready = false
  for (let attempt = 0; attempt < 60 && !ready; attempt++) {
    ready = await fetch(`http://localhost:${port}/`).then(response => response.ok, () => false)
    if (!ready)
      await new Promise(resolve => setTimeout(resolve, 500))
  }
  if (!ready)
    console.error(`The preview server did not start on :${port}. Is something else using the port?`)
  else
    status = spawnSync('node', ['tooling/ci/lighthouse.mjs', '--app', entry.packageName, '--base-url', `http://localhost:${port}`], { cwd: root, stdio: 'inherit' }).status ?? 1
}
finally {
  stop()
}
exit(status)
