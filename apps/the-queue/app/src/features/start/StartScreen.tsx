import { FrontDoor } from '@/components/FrontDoor'
import { game } from '@/lib/game/game'

/** The joke, in one picture. Shown once: after that the app opens on the queue. */
export function StartScreen() {
  return (
    <FrontDoor label="A red door with three people waiting outside it" line="Three people are waiting outside a door." answer="Nobody’s asked what for." after="You join the back, and sell them tea.">
      <button type="button" className="btn btn-primary btn-main mt-10 min-h-17.5 w-full short:mt-6" onClick={() => game.join()}>Join the back</button>
      <p className="pt-5 text-center text-base font-semibold leading-[1.35]">About five hours, and it ends</p>
    </FrontDoor>
  )
}
