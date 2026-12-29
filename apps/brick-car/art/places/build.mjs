/**
 * Fetches the places' photos, ground textures and models from Poly Haven (all CC0), shrinks them for a phone and
 * writes them to the app. `assets.json` says what is used; nothing here is made by hand.
 *
 *   pnpm --filter @ld/app-brick-car art:places            everything that is missing
 *   pnpm --filter @ld/app-brick-car art:places -- chair   only the named ones, made again
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '../../../..')
const sharp = createRequire(join(root, 'tooling/brand/package.json'))('sharp')
const out = join(here, '../../app/src/assets/game')
const cache = join(root, 'node_modules/.cache/brick-car-art')
const GLTF_TRANSFORM = '@gltf-transform/cli@4.4.1'

const assets = JSON.parse(await readFile(join(here, 'assets.json'), 'utf8'))
const only = new Set(process.argv.slice(2).filter(name => name !== '--'))
const wanted = (name, file) => (only.size > 0 ? only.has(name) : !existsSync(file))

async function download(url, file) {
  if (existsSync(file))
    return file
  await mkdir(dirname(file), { recursive: true })
  const response = await fetch(url)
  if (!response.ok)
    throw new Error(`${response.status} for ${url}`)
  await writeFile(file, Buffer.from(await response.arrayBuffer()))
  return file
}

const listing = async id => (await fetch(`https://api.polyhaven.com/files/${id}`)).json()
const size = async file => `${Math.round((await stat(file)).size / 1024)} KB`

/** A whole-room photo: 4096 wide is as much as a phone can hold, sharpened a little after shrinking. */
async function photo(name, id) {
  const file = join(out, 'places', `${name}.webp`)
  if (!wanted(name, file))
    return
  const source = await download(`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${id}.jpg`, join(cache, `${id}.jpg`))
  await sharp(source, { limitInputPixels: false }).resize(4096, 2048, { kernel: 'lanczos3' }).sharpen({ sigma: 0.7 }).webp({ quality: 74, effort: 6 }).toFile(file)
  console.log('photo  ', name, await size(file))
}

/** A repeating surface: its colour and its bumps. */
async function texture(name, { id, size: pixels }) {
  const files = { Diffuse: join(out, 'surfaces', `${name}.webp`), nor_gl: join(out, 'surfaces', `${name}_normal.webp`) }
  if (!wanted(name, files.Diffuse))
    return
  const list = await listing(id)
  for (const [map, file] of Object.entries(files)) {
    const source = await download(list[map]['1k'].jpg.url, join(cache, `${id}_${map}.jpg`))
    await sharp(source).resize(pixels, pixels).webp({ quality: map === 'Diffuse' ? 76 : 82, effort: 6 }).toFile(file)
  }
  console.log('surface', name, await size(files.Diffuse), await size(files.nor_gl))
}

/** A model: fewer triangles, small webp textures and packed geometry, in one file. */
async function model(name, { id, triangles, texture: pixels }) {
  const file = join(out, 'models', `${name}.glb`)
  if (!wanted(name, file))
    return
  const { gltf: { '1k': { gltf } } } = await listing(id)
  const folder = join(cache, id)
  const source = await download(gltf.url, join(folder, `${id}.gltf`))
  await Promise.all(Object.entries(gltf.include).map(([path, entry]) => download(entry.url, join(folder, path))))
  const document = JSON.parse(await readFile(source, 'utf8'))
  const count = document.meshes.flatMap(mesh => mesh.primitives).reduce((sum, part) => sum + document.accessors[part.indices ?? part.attributes.POSITION].count / 3, 0)
  const ratio = Math.min(1, triangles / count)
  await run('pnpm', ['dlx', GLTF_TRANSFORM, 'optimize', source, file, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', String(pixels), '--simplify', String(ratio < 1), '--simplify-ratio', String(ratio), '--simplify-error', '0.02', '--palette', 'false', '--instance', 'false'], { maxBuffer: 1 << 26 })
  console.log('model  ', name, `${Math.round(count)} -> ${Math.round(count * ratio)} triangles`, await size(file))
}

for (const folder of ['places', 'surfaces', 'models'])
  await mkdir(join(out, folder), { recursive: true })
if (only.has('clean'))
  await rm(cache, { recursive: true, force: true })

const failures = []
async function attempt(name, work) {
  try {
    await work
  }
  catch (error) {
    failures.push(name)
    console.error('FAILED ', name, error.stderr?.slice(-400) ?? error.message)
  }
}
await Promise.all(Object.entries(assets.textures).map(([name, spec]) => attempt(name, texture(name, spec))))
for (const [name, id] of Object.entries(assets.photos))
  await attempt(name, photo(name, id))
// Three at a time: each one starts its own process.
const queue = Object.entries(assets.models)
await Promise.all([1, 2, 3].map(async () => {
  for (let next = queue.shift(); next; next = queue.shift())
    await attempt(next[0], model(next[0], next[1]))
}))
process.exitCode = failures.length > 0 ? 1 : 0
