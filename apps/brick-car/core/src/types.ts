import type { Dir2 } from './units'
import { z } from 'zod'

/** Lattice cell or position: [x studs, y plates, z studs]. */
export const CellSchema = z.tuple([z.number().int(), z.number().int(), z.number().int()])
export type Cell = z.infer<typeof CellSchema>

export const DirSchema = z.union([
  z.tuple([z.literal(1), z.literal(0)]),
  z.tuple([z.literal(-1), z.literal(0)]),
  z.tuple([z.literal(0), z.literal(1)]),
  z.tuple([z.literal(0), z.literal(-1)]),
])

export const YawSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)])
export type Yaw = z.infer<typeof YawSchema>

export const PartInstanceSchema = z.object({
  /** Stable for the life of the car. Never an array index. */
  id: z.string().min(1),
  defId: z.string().min(1),
  defVersion: z.number().int().min(1),
  /** Minimum corner of the part's footprint after rotation. */
  pos: CellSchema,
  yaw: YawSchema,
  /** A palette id. Colour has no physical effect. */
  colour: z.string(),
  config: z.record(z.string(), z.unknown()).default({}),
})
export type PartInstance = z.infer<typeof PartInstanceSchema>

const EndpointSchema = z.object({ instanceId: z.string(), connectorId: z.string() })
export const ConnectionSchema = z.object({
  a: EndpointSchema,
  b: EndpointSchema,
  type: z.enum(['stud', 'axle']),
})
export type Connection = z.infer<typeof ConnectionSchema>

export const WheelGroupSchema = z.object({
  id: z.string(),
  instanceIds: z.array(z.string()),
  drive: z.boolean(),
  steer: z.boolean(),
  brake: z.boolean(),
  /** 1 turns the way the player steers, -1 the opposite (rear steering). */
  steerDirection: z.union([z.literal(1), z.literal(-1)]).default(1),
  /** Groups that mirror each other (left and right of one axle), used for paired wheel changes. */
  symmetryWith: z.string().nullable().default(null),
})
export type WheelGroup = z.infer<typeof WheelGroupSchema>

export const CAR_SCHEMA_VERSION = 1

export const CarDocumentSchema = z.object({
  schemaVersion: z.literal(CAR_SCHEMA_VERSION),
  carId: z.string(),
  revisionId: z.string(),
  parentRevisionId: z.string().nullable(),
  name: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
  /** Stored, never inferred from the shape. */
  forward: DirSchema,
  /** The instance id the construction grew from, or null for an empty build. */
  rootInstanceId: z.string().nullable(),
  instances: z.array(PartInstanceSchema),
  connections: z.array(ConnectionSchema),
  wheelGroups: z.array(WheelGroupSchema),
  uiPreferences: z.object({ mode: z.enum(['easy', 'free']).optional(), category: z.string().optional() }).default({}),
  thumbnailId: z.string().nullable(),
  /** Which starter this began as, for the garage label. */
  starterId: z.string().nullable().default(null),
})
export type CarDocument = z.infer<typeof CarDocumentSchema>

export type PartCategory = 'brick' | 'plate' | 'tile' | 'beam' | 'shaped' | 'window' | 'fitting' | 'wheel' | 'power' | 'detail'

/** How a part is drawn. The rules only ever use `solids`: a shape changes the picture, never the physics. */
export type PartShape
  = | 'box' | 'tile' | 'grille' | 'cylinder' | 'cone' | 'dome' | 'arch' | 'mudguard'
    | 'slope' | 'slope_inverted' | 'ridge' | 'wedge_left' | 'wedge_right' | 'curve' | 'nose' | 'wing_left' | 'wing_right'
    | 'windscreen' | 'side_window' | 'canopy'
    | 'chassis' | 'mount' | 'axle_beam' | 'wheel'
    | 'engine' | 'exhaust' | 'jet' | 'scoop' | 'headlight' | 'tail_light' | 'light_bar'
    | 'spoiler' | 'bumper' | 'bull_bar' | 'cockpit' | 'ballast' | 'seat' | 'driver' | 'steering' | 'roll_cage' | 'fin' | 'aerial' | 'mirror'

/** A box of cells inside a part, in the part's own un-rotated frame. */
export interface SolidBox {
  min: Cell
  size: Cell
}

export type AxleDir = 'px' | 'nx' | 'pz' | 'nz'

export interface AxleSocket {
  /** The cell of the part the socket is on. */
  cell: Cell
  dir: AxleDir
}

export interface WheelSpec {
  radius: number
  width: number
  /** Which grip table the tyre uses. */
  tyre: 'small' | 'road' | 'wide' | 'offroad' | 'slick' | 'thin'
  /** How the rim is drawn. Looks only. */
  rim?: 'spokes' | 'disc' | 'dish' | 'wire'
}

export interface AeroSpec {
  /** Extra drag area, in square metres, added by a wing. */
  dragArea: number
  /** Downforce at the reference speed, per m/s squared. */
  downforce: number
}

export interface PartDefinition {
  id: string
  version: number
  category: PartCategory
  label: string
  shape: PartShape
  /** Footprint in studs (x, z) and height in plates (y). */
  size: Cell
  /** Solid cells for placement overlap, collision and airflow. Defaults to the whole size. */
  solids: SolidBox[]
  /** Kilograms. */
  mass: number
  /** Footprint cells that carry a stud on the top face. */
  studs: Array<[number, number]>
  /** Footprint cells that accept a stud on the bottom face. */
  sockets: Array<[number, number]>
  axleSockets: AxleSocket[]
  /** A wheel's peg: it sits on the inner face of the hub cell. */
  axlePeg?: AxleSocket
  wheel?: WheelSpec
  aero?: AeroSpec
  /** Colour slots. Wheels have a hub and a tyre. */
  materialSlots: string[]
  /** A solid that counts as structure when deciding if the car holds together. Wheels do not. */
  structural: boolean
}

export type ConnectorKind = 'stud' | 'socket' | 'axle_socket' | 'axle_peg'

export interface ConnectorDefinition {
  id: string
  kind: ConnectorKind
  cell: Cell
  dir?: AxleDir
}

export const AXLE_DIRS: Record<AxleDir, Dir2> = {
  px: [1, 0],
  nx: [-1, 0],
  pz: [0, 1],
  nz: [0, -1],
}
