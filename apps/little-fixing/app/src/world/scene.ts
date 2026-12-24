import type { Direction, RoomId, Tile } from '@ld/little-fixing-core'
import type { PrinterLook } from './art/bits'
import type { Look, Person, Step } from './art/people'
import type { WorldOptions } from './world'
import type { Session } from '@/game/session'
import { facing, gateIsOpen, lightAt, TILE } from '@ld/little-fixing-core'
import * as Phaser from 'phaser'
import { paintBubble, paintCat, paintDust, paintHandle, paintPrinter, paintShadow, PRINT_STAGES } from './art/bits'
import { paintGateOpen, paintGateShut, paintSea, SEA } from './art/garden'
import { paintLight } from './art/light'
import { DARK, picture } from './art/paint'
import { paintBex, paintPlayer } from './art/people'
import { paintSunbeam } from './art/room'
import { cameraAt, slide } from './camera'
import { places } from './places'

type Image = Phaser.GameObjects.Image

/** Drawn over the village, in this order. Everything lower is drawn by where its feet are. */
const OVER = { light: 9000, lit: 9050, dust: 9100, bubble: 9200, fade: 9900 }
const DUST_PUFFS = 8
const DUST_SECONDS = 0.45

/**
 * Draws the village. It moves nothing by itself: every frame it lets the session run for as long as the last one took,
 * then puts each picture where the session says. So the rules and the walking can be tested without it.
 */
export class VillageScene extends Phaser.Scene {
  private shownRoom: RoomId | null = null
  private inRoom: Record<RoomId, Image[]> = { room: [], kitchen: [], garden: [] }
  private lightOver!: Record<RoomId, { image: Image, lit: Image, texture: Phaser.Textures.CanvasTexture, drawn: string }>
  private you!: { body: Image, shadow: Image }
  private bex!: { body: Image, shadow: Image }
  private carried!: Image
  private bubble!: Image
  private gate!: Image
  private printer!: Image
  private cat!: Image
  private sea!: Image
  private sunbeam!: Image
  private dust: Image[] = []
  private fade!: Phaser.GameObjects.Rectangle
  /** How far the picture has slid out from under a page, in art pixels. */
  private aside = 0

  constructor(private readonly session: Session, private readonly options: Pick<WorldOptions, 'isCalm' | 'bottomRoom' | 'aside'>) {
    super('village')
  }

  create() {
    for (const id of ['room', 'kitchen', 'garden'] as const)
      this.addPlace(id)
    this.lightOver = { room: this.addLight('room'), kitchen: this.addLight('kitchen'), garden: this.addLight('garden') }

    this.addPerson('you', paintPlayer())
    this.addPerson('bex', paintBex())
    this.paint('shadow', paintShadow())
    this.you = { body: this.put('you-down-stand'), shadow: this.put('shadow') }
    this.bex = { body: this.put('bex-down-stand'), shadow: this.put('shadow') }

    this.paint('handle', paintHandle())
    this.carried = this.put('handle')
    this.paint('bubble', paintBubble())
    this.bubble = this.put('bubble').setDepth(OVER.bubble)
    paintDust().forEach((puff, size) => this.paint(`dust-${size}`, puff))
    this.dust = Array.from({ length: DUST_PUFFS }, () => this.put('dust-0').setDepth(OVER.dust).setVisible(false))

    this.paint('gate-shut', paintGateShut(false))
    this.paint('gate-open', paintGateOpen())
    this.gate = this.put('gate-shut', 'garden').setDepth(191)
    paintCat().forEach((frame, index) => this.paint(`cat-${index}`, frame))
    this.cat = this.put('cat-0', 'garden').setOrigin(0, 1).setPosition(160, 255).setDepth(255)
    ;[0, 1].forEach(frame => this.paint(`sea-${frame}`, paintSea(frame)))
    this.sea = this.put('sea-0', 'garden').setOrigin(0, 0).setPosition(places.garden.picture.x, SEA.y).setDepth(0.5)

    this.printer = this.put(this.printerPicture('idle', 0, 0), 'room').setOrigin(0, 1).setPosition(116, -4).setDepth(1)
    this.paint('sunbeam', paintSunbeam())
    this.sunbeam = this.put('sunbeam', 'room').setOrigin(0, 0).setPosition(38, 6).setDepth(0.5)

    this.fade = this.add.rectangle(0, 0, 4000, 4000, Phaser.Display.Color.HexStringToColor(DARK).color).setOrigin(0, 0).setScrollFactor(0).setDepth(OVER.fade)
  }

  override update(time: number, delta: number) {
    this.session.tick(delta / 1000)
    this.aside = slide(this.aside, this.options.aside(), this.options.isCalm() ? Number.POSITIVE_INFINITY : delta / 1000)
    this.draw(time / 1000)
  }

  private draw(now: number) {
    const { session } = this
    if (session.room.id !== this.shownRoom)
      this.show(session.room.id)
    const light = lightAt(session.save.minute)
    const you = this.drawYou(now, light.shadows)
    this.drawBex(now, light.shadows)
    this.drawThings(now)
    this.drawFit()
    this.drawLight()
    this.sunbeam.setAlpha(1 - light.lamps)
    this.fade.setAlpha(session.dark)

    const { bounds, hasWayOutBelow } = places[session.room.id]
    const { width, height } = this.scale
    const look = cameraAt({ ...bounds, height: bounds.height + (hasWayOutBelow ? this.options.bottomRoom() : 0) }, { width, height }, { x: you.x, y: you.y - 12 })
    this.cameras.main.setScroll(look.x + Math.round(this.aside), look.y)
  }

  private drawYou(now: number, stretch: number) {
    const { walker, save, canPress } = this.session
    const feet = feetOn(walker.between)
    const isStepping = walker.isMoving && walker.along > 0.15 && walker.along < 0.85
    const step: Step = isStepping ? (walker.steps % 2 === 0 ? 'left' : 'right') : isBlinking(now, 0) ? 'blink' : 'stand'
    this.stand(this.you, 'you', walker.facing, step, feet, stretch)

    const lift = isStepping ? 1 : 0
    const isCarrying = save.carrying.length > 0
    this.carried.setVisible(isCarrying).setPosition(feet.x, feet.y - 32 - lift).setDepth(feet.y + 0.75)
    const bob = this.options.isCalm() ? 0 : Math.round(1.5 * Math.sin(now * 5))
    this.bubble.setVisible(canPress).setPosition(feet.x, feet.y - (isCarrying ? 45 : 34) + bob)
    return feet
  }

  private drawBex(now: number, stretch: number) {
    const { room, bexIsHere, walker } = this.session
    this.bex.body.setVisible(bexIsHere)
    this.bex.shadow.setVisible(bexIsHere)
    if (!bexIsHere)
      return
    const isNear = Math.abs(room.bex.x - walker.at.x) + Math.abs(room.bex.y - walker.at.y) <= 4
    const look: Direction = (isNear || this.session.isTalking) ? facing(room.bex, walker.at) ?? 'down' : 'down'
    this.stand(this.bex, 'bex', look, isBlinking(now, 1.7) ? 'blink' : 'stand', feetOn(room.bex), stretch)
  }

  private stand(person: { body: Image, shadow: Image }, name: string, look: Look, step: Step, feet: Tile, stretch: number) {
    person.body.setTexture(`${name}-${look}-${step}`).setPosition(feet.x, feet.y).setDepth(feet.y + 0.5)
    person.shadow.setPosition(feet.x, feet.y + 1 + Math.round(stretch - 1)).setScale(1, stretch).setDepth(feet.y + 0.25)
  }

  private drawThings(now: number) {
    const { save, room } = this.session
    if (room.id === 'room') {
      const job = save.printers[0]?.job
      const look = job ? 'printing' : save.shelf.length > 0 ? 'ready' : 'idle'
      const made = job ? Math.floor((1 - job.left / job.takes) * PRINT_STAGES) : look === 'ready' ? PRINT_STAGES : 0
      const head = look === 'printing' ? [0, 3, 6, 9, 6, 3][Math.floor(now * 6) % 6]! : 0
      this.printer.setTexture(this.printerPicture(look, made, head))
    }
    if (room.id !== 'garden')
      return
    this.gate.setTexture(gateIsOpen(save) ? 'gate-open' : 'gate-shut')
    this.cat.setTexture(`cat-${now % 5 < 0.18 ? 2 : Math.floor(now / 1.4) % 2}`)
    this.sea.setTexture(`sea-${this.options.isCalm() ? 0 : Math.floor(now / 0.9) % 2}`)
  }

  /** A two-frame squash and a puff of dust, just after a part goes in. */
  private drawFit() {
    const { sinceFit, save } = this.session
    const squash = this.options.isCalm() || sinceFit > 0.18 ? [1, 1] : sinceFit < 0.09 ? [1.3, 0.8] : [0.85, 1.1]
    // Shut it fills its tile. Open it is swung against the fence at the left.
    this.gate.setPosition(gateIsOpen(save) ? 209 : 216, 193).setScale(squash[0], squash[1])
    const share = sinceFit / DUST_SECONDS
    this.dust.forEach((puff, index) => {
      const angle = (index / DUST_PUFFS) * Math.PI * 2
      puff.setVisible(share < 1 && !this.options.isCalm())
        .setTexture(`dust-${Math.min(2, Math.floor(share * 3))}`)
        .setPosition(Math.round(216 + Math.cos(angle) * (6 + share * 12)), Math.round(184 + Math.sin(angle) * (4 + share * 8)))
    })
  }

  /** Painted again only when the light has changed: twice a second while one light turns into the next. */
  private drawLight() {
    const { room, save } = this.session
    const light = lightAt(save.minute)
    const { image, lit, texture, drawn } = this.lightOver[room.id]
    const wanted = `${light.colour.join()} ${light.lamps}`
    lit.setVisible(light.lamps > 0).setAlpha(light.lamps)
    image.setVisible(light.lamps > 0 || light.colour.some(part => part < 255))
    if (wanted === drawn)
      return
    paintLight(texture.canvas, light, places[room.id].glows)
    texture.refresh()
    this.lightOver[room.id].drawn = wanted
  }

  private show(room: RoomId) {
    this.shownRoom = room
    for (const [id, images] of Object.entries(this.inRoom)) {
      for (const image of images)
        image.setVisible(id === room)
    }
    for (const { image, lit } of Object.values(this.lightOver)) {
      image.setVisible(false)
      lit.setVisible(false)
    }
  }

  private addPlace(id: RoomId) {
    const place = places[id]
    this.paint(id, place.paint())
    this.put(id, id).setOrigin(0, 0).setPosition(place.picture.x, place.picture.y).setDepth(0)
    for (const thing of place.standing) {
      this.paint(thing.name, thing.paint())
      this.put(thing.name, id).setOrigin(0, 1).setPosition(thing.x, thing.feet).setDepth(thing.feet)
    }
  }

  private addLight(id: RoomId) {
    const { x, y, width, height } = places[id].picture
    const key = `light-${id}`
    this.paint(key, picture(width, height, () => {}))
    this.paint(`lit-${id}`, places[id].paintLit())
    return {
      lit: this.add.image(x, y, `lit-${id}`).setOrigin(0, 0).setDepth(OVER.lit).setVisible(false),
      image: this.add.image(x, y, key).setOrigin(0, 0).setDepth(OVER.light).setBlendMode(Phaser.BlendModes.MULTIPLY).setVisible(false),
      texture: this.textures.get(key) as Phaser.Textures.CanvasTexture,
      drawn: '',
    }
  }

  private addPerson(name: string, person: Person) {
    for (const [look, steps] of Object.entries(person)) {
      for (const [step, canvas] of Object.entries(steps))
        this.paint(`${name}-${look}-${step}`, canvas)
    }
  }

  private paint(key: string, canvas: HTMLCanvasElement) {
    this.textures.addCanvas(key, canvas)
  }

  /** An image standing on its feet, unless told otherwise. One that belongs to a room shows only there. */
  private put(key: string, room?: RoomId): Image {
    const image = this.add.image(0, 0, key).setOrigin(0.5, 1)
    if (room)
      this.inRoom[room].push(image)
    return image
  }

  private printerPicture(look: PrinterLook, made: number, head: number): string {
    const key = `printer-${look}-${made}-${head}`
    if (!this.textures.exists(key))
      this.paint(key, paintPrinter(look, made, head))
    return key
  }
}

/** The middle of the bottom of a tile, in whole art pixels. */
function feetOn(tile: Tile): Tile {
  return { x: Math.round(tile.x * TILE) + TILE / 2, y: Math.round(tile.y * TILE) + TILE }
}

/** Eyes shut for a moment, every four seconds or so. */
function isBlinking(now: number, offset: number): boolean {
  return (now + offset) % 4.1 < 0.14
}
