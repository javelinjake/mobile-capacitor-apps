import type { Who } from '../../rules/types'
import type { Looks, Says } from '../mistakes/types'
import type { Idle } from '../people'
import type { RewardWords } from '../rewards'
import type { Customer, Line, PartWords, Scene } from '../types'

/** One box of a village’s last scene, and the picture it is said over. The app draws a picture for every name used here. */
export interface FinaleLine extends Line {
  shot: string
}

/** Every word a village needs. A new one is not finished until all of these are here. */
export interface VillageStory {
  /** Two lines at most, for the railcar’s page and the map: before you have been, while there is work to do, and after. */
  known: { nobodyKnows: string, before: string, after: string }
  /** What it gives you, for its page: a hint while there is work to do, and then what it is. */
  gift: RewardWords
  /** The eleven jobs. */
  parts: Record<string, PartWords>
  /** What there is to see when one of them did not come out right, and what whoever asked says if it goes wrong as it goes in. */
  looks: Record<string, Looks>
  says: Record<string, Says>
  /** What each of them says when it could not have come out better. */
  neat: Partial<Record<Who, readonly string[]>>
  /** What the people who live there say when they need nothing. */
  people: Partial<Record<Who, Idle[]>>
  /** A line each from Bex, Arthur and Pat. */
  atHome: Partial<Record<Who, Idle[]>>
  /** The first is `arriving-<id>`, and one of them opens the finale. */
  scenes: Scene[]
  /** Everybody, when the eleventh is in. */
  finale: FinaleLine[]
  /** Who stops at your table there, if it gives you one. Visitors come as well, and nobody you know from home. */
  customers?: Customer[]
}
