import type { Room, RoomId } from './types'
import { allotments } from './allotments'
import { sandbank, tideline } from './beach'
import { withBigDays } from './big-days'
import { chandlery, harbour } from './harbour'
import { dome, observatory } from './hill'
import { bedroom, garden, kitchen } from './home'
import { bathroom, garage } from './home-more'
import { withHouse } from './house'
import { withKerb } from './kerb'
import { lensRoom, lighthouse } from './lighthouse'
import { withOtherLight } from './other-light'
import { arcade, pier } from './pier'
import { withPlans } from './plans'
import { withQuests } from './quests'
import { railcarInside } from './railcar'
import { withFarMap } from './sending'
import { withSmallThings } from './small-things'
import { station } from './station'
import { street } from './street'
import { cafe, cottage, flats, postOffice, shop } from './street-insides'
import { tramInside } from './tram'
import { villageRooms } from './villages'
import { works } from './works'

/** Everywhere there is. */
export const rooms: Record<RoomId, Room> = withBigDays(withSmallThings(withFarMap(withPlans(withOtherLight(withKerb(withHouse(withQuests({
  bedroom,
  bathroom,
  kitchen,
  garden,
  garage,
  street,
  'post-office': postOffice,
  cafe,
  cottage,
  flats,
  shop,
  harbour,
  chandlery,
  tideline,
  sandbank,
  allotments,
  station,
  'tram': tramInside,
  pier,
  arcade,
  works,
  observatory,
  dome,
  lighthouse,
  'lens-room': lensRoom,
  'railcar': railcarInside,
  ...villageRooms,
}))))))))
