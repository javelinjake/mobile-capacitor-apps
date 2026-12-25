import { within } from '../kit/shapes'
import { picture } from '../paint'
import { paintPerson } from '../people'
import { paintTram, TRAM } from '../street/tram'

/** Inside the doorway at the driver's end. */
const DOORWAY = { x: 9, y: 22, width: 17, height: 32 }

/** The tram with Len in it, who would not let anybody else. The same size as it is in the street. */
export function paintDrivenTram(look: 'mended' | 'cracked' = 'mended') {
  return picture(TRAM.width, TRAM.height, (brush) => {
    brush.drawImage(paintTram(look), 0, 0)
    const { x, y, width, height } = DOORWAY
    within(brush, x, y, width, height, () => brush.drawImage(paintPerson('Len').left.stand, x + 3, y + 6))
  })
}
