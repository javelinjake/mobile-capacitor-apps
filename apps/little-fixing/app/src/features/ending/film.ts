import type { Camera, Picture, Point } from './shots'
import { paintBeam, paintFarBoats, paintLampOn, paintRedBoat } from '@/world/art/scenes/ending/beam'
import { galleryFeet, galleryLamp, paintGallery, paintGallerySky, paintLensRoom } from '@/world/art/scenes/ending/lamp-room'
import { LAMP, SHORE } from '@/world/art/scenes/ending/places'
import { paintShore } from '@/world/art/scenes/ending/shore'
import { beamAt, boatAt, boatsAnswering, cameraAt, CLOSE, cornerOf, FADE_SECONDS, FAR_BOATS, glowAt, lampStep, pictureFor, roundAt, SHOT, wordsRoom } from './shots'

/** Somebody shuts their eyes every few seconds, each in turn. */
const BLINK = { every: 2.7, lasts: 0.16 }

export interface Film {
  /** Draws the next moment of a shot, `seconds` after the last. Says how much bigger than life to show it, and about where. */
  draw: (shot: number, seconds: number, isCalm: boolean) => { zoom: number, about: Point }
}

/** Paints a thing the first time it is wanted, and keeps it for as long as the film. */
function once<Thing>(paint: () => Thing): () => Thing {
  let kept: Thing | undefined
  return () => kept ??= paint()
}

/** The ending on one small canvas, sized in art pixels. Let go of it and everything it painted goes too. */
export function createFilm(canvas: HTMLCanvasElement): Film {
  const view = { width: canvas.width, height: canvas.height }
  const brush = canvas.getContext('2d')
  const night = once(() => paintShore(false))
  const lit = once(() => paintShore(true))

  // The lens hangs where the lamp will be when the camera pulls back from it.
  const tower = cornerOf(cameraAt(SHOT.lens, 0, { from: { x: 0, y: 0, zoom: 1 }, view, isCalm: true }), view)
  const lamp = { x: LAMP.x - tower.x, y: LAMP.y - tower.y }
  const lensRoom = [0, 1, 2, 3, 4].map(step => once(() => paintLensRoom(view.width, view.height, lamp, step)))

  const feet = galleryFeet(view, wordsRoom(view))
  const sky = once(() => paintGallerySky(view.width, view.height, feet))
  const four = [-1, 0, 1, 2, 3].map(who => once(() => paintGallery(view.width, view.height, feet, who)))

  let shot = -1
  let since = 0
  let round = 0
  let from: Camera = { x: LAMP.x, y: LAMP.y, zoom: CLOSE }
  let camera = from
  let before: HTMLCanvasElement | null = null

  function turnTo(next: number, isCalm: boolean) {
    const isCut = shot >= 0 && (isCalm || pictureFor(next) !== pictureFor(shot))
    before = isCut ? copyOf(canvas) : null
    from = camera
    round = roundAt(next, round)
    shot = next
    since = 0
  }

  function drawShore(isCalm: boolean) {
    if (!brush)
      return
    const corner = cornerOf(camera, view)
    const beam = isCalm ? null : beamAt(shot, round, since)
    brush.drawImage(night(), -corner.x, -corner.y)
    const glow = glowAt(shot, since, isCalm)
    if (glow > 0) {
      brush.globalAlpha = glow
      brush.drawImage(lit(), -corner.x, -corner.y)
      brush.globalAlpha = 1
    }
    paintFarBoats(brush, corner, FAR_BOATS.slice(0, boatsAnswering(shot, since, isCalm)))
    if (beam)
      paintBeam(brush, lit(), corner, beam, beam.strength)
    paintLampOn(brush, corner, beam)
    const boat = boatAt(shot, since, isCalm)
    if (boat)
      paintRedBoat(brush, { x: boat.x - corner.x, y: boat.y - corner.y })
  }

  function drawGallery(isCalm: boolean) {
    if (!brush)
      return
    brush.drawImage(sky(), 0, 0)
    const beam = isCalm ? null : beamAt(shot, round, since)
    if (beam) {
      // The same light, seen from beside it: the beam goes out over the sea on one side and then the other.
      const { x, y } = galleryLamp(view.width, feet)
      const shift = { x: LAMP.x - x, y: LAMP.y - y }
      paintBeam(brush, sky(), shift, { x: LAMP.x + (beam.x - LAMP.x) * 0.6, y: LAMP.y + (beam.y - 290) * 0.35 }, beam.strength * 0.9)
    }
    const beat = since % BLINK.every
    const who = !isCalm && beat < BLINK.lasts && since > 1 ? Math.floor(since / BLINK.every) % 4 : -1
    brush.drawImage(four[who + 1]!(), 0, 0)
  }

  const draws: Record<Picture, (isCalm: boolean) => void> = {
    lens: () => brush?.drawImage(lensRoom[lampStep(shot, since)]!(), 0, 0),
    shore: drawShore,
    gallery: drawGallery,
  }

  return {
    draw(next, seconds, isCalm) {
      if (next !== shot)
        turnTo(next, isCalm)
      else
        since += seconds
      round += seconds
      camera = cameraAt(shot, since, { from, view, isCalm })
      if (brush) {
        brush.clearRect(0, 0, view.width, view.height)
        draws[pictureFor(shot)](isCalm)
        const left = before ? 1 - since / FADE_SECONDS : 0
        if (before && left > 0) {
          brush.globalAlpha = left
          brush.drawImage(before, 0, 0)
          brush.globalAlpha = 1
        }
        else {
          before = null
        }
      }
      return { zoom: camera.zoom, about: { x: lamp.x, y: lamp.y } }
    },
  }
}

function copyOf(canvas: HTMLCanvasElement) {
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d')?.drawImage(canvas, 0, 0)
  return copy
}

/** The whole painting is this big. A view is never bigger than it. */
export const MOST = { width: SHORE.wide, height: SHORE.tall }
