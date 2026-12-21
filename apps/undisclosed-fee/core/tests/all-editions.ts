import type { Edition } from '../src/edition'
import { football } from '../src/editions/football'
import { motorsport } from '../src/editions/motorsport'
import { rugby } from '../src/editions/rugby'

/** Every edition there is. A rule checked for "every edition" runs over this list, so a new sport is covered by adding it here. */
export const EDITIONS: Edition[] = [football, rugby, motorsport]
