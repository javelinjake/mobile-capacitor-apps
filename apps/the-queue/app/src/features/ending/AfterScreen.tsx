import { useNavigate } from 'react-router'
import { FrontDoor } from '@/components/FrontDoor'
import { game } from '@/lib/game/game'
import { TICKET } from '@/lib/places'

/** After the ending. The app opens here from now on, until they start again. */
export function AfterScreen() {
  const navigate = useNavigate()
  return (
    <FrontDoor withYou label="A red door with four people waiting outside it. You are the last one." line="Four people are waiting outside a door." answer="You know what for.">
      <button type="button" className="btn btn-primary btn-main mt-8 w-full short:mt-5 font-extrabold" onClick={() => void navigate(TICKET)}>My ticket</button>
      <button type="button" className="btn btn-secondary mt-3 min-h-13 w-full text-xl font-extrabold" onClick={() => game.startAgain()}>Start again</button>
    </FrontDoor>
  )
}
