import type { Content, Ctx, GameMessage, Question, Room, RoomEvent } from '../src'
import { createRoom, DEFAULT_CONFIG, reduce } from '../src'

export const NAMES = ['Sam', 'Priya', 'Nan', 'Olu', 'Beth', 'Tomasz', 'Ivy', 'Raj', 'Kit', 'Mo', 'Zed', 'Lou']

function pack(id: string, count: number): Question[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${id}-${index}`,
    pack: id,
    text: `Question ${index} of ${id}?`,
    options: ['A', 'B', 'C', 'D'],
    category: index % 2 === 0 ? 'geography' : 'music',
    answer: index % 4,
  }))
}

const QUESTIONS: Record<string, Question[]> = { starter: pack('starter', 25), football: pack('football', 12) }

export const content: Content = {
  packs: [{ id: 'starter', title: 'Starter', free: true, categories: ['geography', 'music'] }, { id: 'football', title: 'Football', free: false, categories: ['geography', 'music'] }],
  questions: packId => QUESTIONS[packId] ?? [],
  prompts: ['A penguin on a skateboard', 'A snowman at the beach', 'A dog driving a bus', 'A robot making tea', 'A giraffe in a scarf', 'A fish on a bike', 'A cat on the moon', 'A horse in a lift'],
  award3: themeId => (themeId === 'christmas' ? 'Most Christmassy' : 'Most artistic'),
  games: {
    roastie: {
      menus: Array.from({ length: 8 }, (_, menu) => ({
        id: `menu-${menu}`,
        title: `Menu ${menu}`,
        dishes: [6, 5, 3, 2, 1].map((points, dish) => ({ id: `dish-${menu}-${dish}`, name: `Dish ${dish}`, points })),
      })),
    },
    wait: { distractions: Array.from({ length: 6 }, (_, index) => ({ id: `card-${index}`, text: `Distraction ${index}` })) },
    sounds: {
      families: Array.from({ length: 4 }, (_, family) => ({ id: `family-${family}`, title: `Family ${family}`, sounds: Array.from({ length: 6 }, (_, sound) => ({ id: `sound-${family}-${sound}`, name: `Sound ${sound}` })) })),
    },
    normal: {
      problems: Array.from({ length: 4 }, (_, index) => ({ id: `problem-${index}`, text: `Problem ${index}` })),
      missions: Array.from({ length: 16 }, (_, index) => ({ id: `mission-${index}`, text: `Mission ${index}` })),
    },
    boot: {
      items: [
        { id: 'tiny-a', name: 'Tiny A', cells: [[0, 0], [1, 0]] },
        { id: 'tiny-b', name: 'Tiny B', cells: [[0, 0], [0, 1]] },
        { id: 'tiny-c', name: 'Tiny C', cells: [[0, 0], [1, 0], [0, 1]] },
        { id: 'four-a', name: 'Four A', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
        { id: 'four-b', name: 'Four B', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
        { id: 'five-a', name: 'Five A', cells: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]] },
        { id: 'six-a', name: 'Six A', cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
      ],
    },
    lost: {
      families: Array.from({ length: 10 }, (_, family) => ({
        id: `family-${family}`,
        name: `Family ${family}`,
        items: Array.from({ length: 6 }, (_, item) => ({ id: `item-${family}-${item}`, name: `Item ${family}.${item}`, says: `The ${item} one from ${family}` })),
      })),
    },
    claim: { evidence: Array.from({ length: 4 }, (_, index) => ({ id: `evidence-${index}`, title: `Evidence ${index}` })) },
    picture: {
      scenes: Array.from({ length: 4 }, (_, index) => ({ id: `scene-${index}`, text: `Scene ${index}` })),
      briefs: Array.from({ length: 16 }, (_, index) => ({ id: `brief-${index}`, text: `Brief ${index}` })),
    },
    minute: {
      questions: Array.from({ length: 8 }, (_, index) => ({ id: `minute-${index}`, text: `How many ${index}?`, min: 0, max: 60, step: 1, suffix: 'min' })),
    },
  },
}

export const answerTo = (questionId: string) => Object.values(QUESTIONS).flat().find(question => question.id === questionId)!.answer

/** A room and a clock the test moves by hand. */
export class Table {
  room: Room
  now = 1_000_000
  config = DEFAULT_CONFIG

  constructor(players = 0, themeId = 'christmas') {
    this.room = createRoom({ code: 'BKTRM', joinToken: 'token', themeId, seed: 'seed', now: this.now })
    for (let index = 0; index < players; index++)
      this.join(index)
  }

  get ctx(): Ctx {
    return { now: this.now, config: this.config, content }
  }

  apply(event: RoomEvent) {
    const result = reduce(this.room, event, this.ctx)
    this.room = result.room
    return result.effects
  }

  join(index: number, change: Partial<Extract<RoomEvent, { t: 'join' }>> = {}) {
    return this.apply({ t: 'join', playerId: `p${index}`, name: NAMES[index], counter: index, color: index, agreed: true, deviceHash: `d${index}`, ...change })
  }

  send(player: number | string, message: GameMessage) {
    return this.apply({ t: 'message', playerId: typeof player === 'number' ? `p${player}` : player, message })
  }

  /** Moves the clock on and lets the room catch up. Everyone here keeps pinging. */
  wait(ms: number, pinging = true) {
    const end = this.now + ms
    while (this.now < end) {
      this.now = Math.min(end, this.now + 5_000)
      if (pinging) {
        for (const player of this.room.players) {
          if (player.status === 'active')
            this.apply({ t: 'seen', playerId: player.id })
        }
      }
      this.apply({ t: 'tick' })
    }
  }

  get quiz() {
    if (this.room.game?.kind !== 'quiz')
      throw new Error('No quiz is running.')
    return this.room.game
  }

  get doodle() {
    if (this.room.game?.kind !== 'doodle')
      throw new Error('No Doodle Relay is running.')
    return this.room.game
  }

  get roastie() {
    if (this.room.game?.kind !== 'roastie')
      throw new Error('No Last Roastie is running.')
    return this.room.game
  }

  get waiting() {
    if (this.room.game?.kind !== 'wait')
      throw new Error('No Wait for It is running.')
    return this.room.game
  }

  get minute() {
    if (this.room.game?.kind !== 'minute')
      throw new Error('No In a Minute is running.')
    return this.room.game
  }

  get sounds() {
    if (this.room.game?.kind !== 'sounds')
      throw new Error('No Sounds Like Trouble is running.')
    return this.room.game
  }

  get normal() {
    if (this.room.game?.kind !== 'normal')
      throw new Error('No Perfectly Normal Behaviour is running.')
    return this.room.game
  }

  get picture() {
    if (this.room.game?.kind !== 'picture')
      throw new Error('No Get in the Picture is running.')
    return this.room.game
  }

  get claim() {
    if (this.room.game?.kind !== 'claim')
      throw new Error('No Insurance Claim is running.')
    return this.room.game
  }

  get boot() {
    if (this.room.game?.kind !== 'boot')
      throw new Error('No It\'ll Fit in the Boot is running.')
    return this.room.game
  }

  get tea() {
    if (this.room.game?.kind !== 'tea')
      throw new Error('No Hold My Tea is running.')
    return this.room.game
  }

  get lost() {
    if (this.room.game?.kind !== 'lost')
      throw new Error('No Lost Property Office is running.')
    return this.room.game
  }

  get penalties() {
    if (this.room.game?.kind !== 'penalties')
      throw new Error('No Penalties is running.')
    return this.room.game
  }
}

export const line = (x = 10) => [{ color: 0, width: 0, points: [x, 10, 5, 5, 5, 5] }]
