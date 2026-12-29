/**
 * Takes the pictures on the Play screen: one of each challenge, from the game itself, so they always look like what the
 * player gets. Start the app first (`pnpm --filter @ld/app-brick-car dev`), then:
 *
 *   pnpm --filter @ld/app-brick-car art:cards                    every picture
 *   pnpm --filter @ld/app-brick-car art:cards -- street_ski ...  only these
 *
 * BASE_URL says where the app is, if not http://localhost:5173. CHROMIUM names a browser, if Playwright has none.
 */
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(join(here, '../../app/package.json'))('@playwright/test')
const sharp = createRequire(join(here, '../../../../tooling/brand/package.json'))('sharp')
const out = join(here, '../../app/src/assets/game/cards')
const base = process.env.BASE_URL ?? 'http://localhost:5173'

/** Full graphics, whatever this machine can manage: a computer with no graphics chip would get the simple ones. */
async function chooseFullGraphics(page) {
  await page.goto(`${base}/settings`)
  const simpler = page.getByRole('switch', { name: /Simpler graphics/ }).or(page.getByRole('checkbox', { name: /Simpler graphics/ })).first()
  await simpler.click()
  await simpler.click()
}

/**
 * car: which starter. hold: what is held down. until: when to stop, asked every 1/30 s (`t` is seconds since Go).
 * eye and look: where the camera is and what it faces, metres ahead of the car, to its left and up. No eye: the
 * game's own camera.
 */
const SHOTS = {
  lounge_race: { car: 'Racer', until: 't > 0.05', eye: [7.4, 2.1, 1.1], look: [2, 0.4, 0.2], fov: 42 },
  lounge_roll: { car: 'Soapbox', until: 't > 1.1', eye: [2.4, 1.7, 0.5], look: [0, 0, 0.1], fov: 42 },
  street_race: { car: 'Single seater', until: 't > 0.05', eye: [7.6, -1.6, 0.8], look: [2, 0, 0.2], fov: 42 },
  street_derby: { car: 'Soapbox', until: 't > 1', eye: [4.2, 1.4, 0.6], look: [0, -0.4, 0.2], fov: 48 },
  street_ski: { car: 'Racer', until: 'air > 0.2', eye: [1.6, 2.4, -0.5], look: [0, 0, 0], fov: 46 },
  street_leap: { car: 'Buggy', hold: ['throttle'], until: 'air > 0.22', eye: [0.7, 3, -0.2], look: [-0.2, 0, -0.35], fov: 52 },
  garage_crash: { car: 'Hot', until: 'kept < 0.75', wait: 0.12 },
  garage_drop: { car: 'Monster', until: 'y > 0.9 && air > 0.1' },
  garage_smash: { car: 'Monster', hold: ['throttle'], until: 'toppled > 3', wait: 0.1, eye: [-2.2, 1.2, 1], look: [1.2, 0, 0.3], fov: 50 },
  kitchen_sprint: { car: 'Racer', until: 't > 0.9', eye: [2.5, 1.6, 0.3], look: [0, 0, 0.1], fov: 46 },
  kitchen_acceleration: { car: 'Hot', hold: ['throttle'], until: 't > 0.6', eye: [2.3, 1.4, 0.2], look: [0, 0, 0.05], fov: 44 },
  kitchen_braking: { car: 'Single seater', hold: ['throttle'], until: 't > 1.5', eye: [2.2, -1.7, 0.7], look: [0.4, 0, 0], fov: 46 },
  kitchen_drift: { car: 'Hot', from: { ground: [-10, 0, 3], yaw: 0 }, hold: ['throttle'], then: { t: 0.9, hold: ['slide', 'left'] }, until: 't > 1.9', eye: [1.9, -1.9, 0.6], look: [0, 0, 0], fov: 46 },
  kitchen_coast: { car: 'Buggy', hold: ['throttle'], until: 't > 1.6', eye: [2, 2, 0.4], look: [0, 0, 0.1], fov: 46 },
  garden_mud: { car: 'Buggy', hold: ['throttle'], until: 't > 3.4', eye: [1.9, 1.5, 0.7], look: [0, 0, 0], fov: 50 },
  garden_climb: { car: 'Monster', hold: ['throttle'], until: 't > 2.6', eye: [-1.8, 1.5, 0.5], look: [0.8, 0, 0.3], fov: 50 },
  garden_jump: { car: 'Racer', hold: ['throttle'], until: 'air > 0.12 && t > 1.5', eye: [1.3, 2.1, -0.15], look: [0, 0, 0], fov: 48 },
  free_kitchen: { car: 'Buggy', hold: ['throttle'], until: 't > 1.2', eye: [-1.9, 1, 0.9], look: [2, 0, 0.3], fov: 62 },
  free_lounge: { car: 'Hot', hold: ['throttle'], until: 't > 1', eye: [-1.9, -1, 0.9], look: [2, 0, 0.4], fov: 62 },
  free_garage: { car: 'Monster', hold: ['throttle'], until: 't > 1', eye: [-2.2, 1.1, 1], look: [2, 0, 0.4], fov: 62 },
  free_garden: { car: 'Racer', hold: ['throttle'], until: 't > 1.2', eye: [-1.9, -1.1, 0.8], look: [2, 0, 0.5], fov: 62 },
  free_street: { car: 'Single seater', hold: ['throttle'], until: 't > 1', eye: [-1.9, 1.1, 0.8], look: [2, 0, 0.5], fov: 62 },
}

/** Runs in the page: drive until the moment, then put the camera where the shot wants it. */
function pose(shot) {
  const stage = window.__stage
  const { drive, view } = stage
  stage.stop()
  const press = (buttons, down) => buttons.forEach(button => stage.input.set('art', button, down))
  // Through the countdown, which holds the car still. `tick` moves everything on without drawing it.
  for (let i = 0; i < 400 && !stage.running; i++)
    stage.tick()
  if (shot.from)
    stage.resetOnGround(shot.from)
  press(shot.hold ?? [], true)
  const ready = new Function('t', 'air', 'y', 'kept', 'toppled', `return ${shot.until}`)
  let [air, after] = [0, -1]
  let changed = false
  for (let i = 0; i < 40 * 60; i++) {
    const { position, groundedWheels } = stage.snapshot
    air = groundedWheels === 0 ? air + 1 / 60 : 0
    if (after < 0 && ready(i / 60, air, position[1], stage.kept, drive.sim.toppled()))
      after = i
    if (after >= 0 && i >= after + (shot.wait ?? 0) * 60)
      break
    if (shot.then && !changed && i / 60 >= shot.then.t) {
      changed = true
      press(shot.hold ?? [], false)
      press(shot.then.hold, true)
    }
    stage.tick()
  }
  stage.film = null
  view.blend(1)
  view.pointTo(null, 0)
  for (let i = 0; i < 40; i++)
    stage.aimCamera(1 / 20)
  if (shot.eye) {
    const { root } = view.cars[0]
    const ahead = root.position.clone().set(0, 0, 1).applyQuaternion(root.quaternion).setY(0).normalize()
    const at = ([forward, left, up]) => [root.position.x + ahead.x * forward + ahead.z * left, root.position.y + up, root.position.z + ahead.z * forward - ahead.x * left]
    view.camera.fov = shot.fov
    view.camera.updateProjectionMatrix()
    view.camera.position.set(...at(shot.eye))
    view.camera.lookAt(...at(shot.look))
  }
  view.render()
}

/** One of each starter, saved in this browser's garage. Returns their ids by name. */
async function garage(context, names) {
  const page = await context.newPage()
  const cars = new Map()
  await chooseFullGraphics(page)
  for (const name of names) {
    await page.goto(`${base}/starter`)
    await page.getByRole('button', { name: new RegExp(name, 'i') }).first().click()
    await page.waitForURL(/build/)
    cars.set(name, new URL(page.url()).pathname.split('/').at(-1))
    // Leaving the page straight away could beat the car being saved.
    await page.waitForTimeout(800)
  }
  await page.close()
  return cars
}

async function take(context, cars, id, shot) {
  const page = await context.newPage()
  try {
    await page.goto(`${base}/run/${id}?car=${cars.get(shot.car)}`)
    await page.waitForFunction(() => window.__stage, undefined, { timeout: 30_000 })
    await page.addStyleTag({ content: 'main > :not(canvas) { display: none !important }' })
    await page.evaluate(pose, shot)
    const picture = await page.screenshot()
    await sharp(picture).resize(480, 270).webp({ quality: 74, effort: 6 }).toFile(join(out, `${id}.webp`))
  }
  finally {
    await page.close()
  }
}

const only = new Set(process.argv.slice(2).filter(name => name !== '--'))
const queue = Object.entries(SHOTS).filter(([id]) => only.size === 0 || only.has(id))
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 2 })
const cars = await garage(context, new Set(queue.map(([, shot]) => shot.car)))
let failed = 0
await Promise.all([0, 1].map(async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    try {
      await take(context, cars, ...next)
      console.log(next[0])
    }
    catch (error) {
      failed++
      console.error(next[0], String(error).slice(0, 300))
    }
  }
}))
await browser.close()
process.exitCode = failed > 0 ? 1 : 0
