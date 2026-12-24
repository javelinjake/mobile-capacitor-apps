import type { RegularId } from '@ld/any-other-business-core'
import type { ReactElement } from 'react'
import { Anand } from './Anand'
import { Brenda } from './Brenda'
import { Clive } from './Clive'
import { Dot } from './Dot'
import { Dove } from './Dove'
import { Featherstone } from './Featherstone'
import { Gerald } from './Gerald'
import { Kev } from './Kev'
import { Maureen } from './Maureen'
import { Nigel } from './Nigel'
import { Olive } from './Olive'
import { Pike } from './Pike'
import { Quentin } from './Quentin'
import { Rook } from './Rook'
import { Sandra } from './Sandra'

/** Everybody in Great Dabbling. Each is drawn about 260 high, facing left, standing on y = 262. */
export const BIRDS: Record<RegularId, () => ReactElement> = {
  gerald: Gerald,
  rook: Rook,
  brenda: Brenda,
  kev: Kev,
  sandra: Sandra,
  nigel: Nigel,
  anand: Anand,
  dot: Dot,
  pike: Pike,
  featherstone: Featherstone,
  maureen: Maureen,
  olive: Olive,
  dove: Dove,
  clive: Clive,
  quentin: Quentin,
}
