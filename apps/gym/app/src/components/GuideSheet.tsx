import type { ExerciseRef } from '@/lib/workout/measures'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { DraftNote } from '@/components/DraftNote'
import { guideFor, guideReviewed } from '@/lib/workout/guide'
import { equipmentLabel } from '@/lib/workout/measures'

type GuideExercise = Pick<ExerciseRef, 'id' | 'name' | 'equipment'>

/** How to do one exercise. A sheet over the screen, so a half-typed set or a search is still there underneath. */
export function GuideSheet({ exercise, onClose }: { exercise: GuideExercise | null, onClose: () => void }) {
  const entry = exercise && guideFor(exercise.id)
  return (
    <BottomSheet open={Boolean(entry)} title={exercise?.name ?? ''} onClose={onClose}>
      {entry && exercise && (
        <div className="grid gap-4">
          <p className="measure">{equipmentLabel[exercise.equipment]}</p>
          <section>
            <h3 className="font-bold">Works mostly</h3>
            <p>{entry.muscles}</p>
          </section>
          <section>
            <h3 className="font-bold">Set up</h3>
            <p>{entry.setup}</p>
          </section>
          <section>
            <h3 className="font-bold">Think about</h3>
            <ul className="mt-1 grid gap-1">
              {entry.cues.map(cue => (
                <li key={cue} className="flex gap-2">
                  <span aria-hidden="true" className="text-primary">+</span>
                  {cue}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="font-bold">Watch out for</h3>
            <p>{entry.mistake}</p>
          </section>
          {!guideReviewed && <DraftNote what="guide" />}
        </div>
      )}
    </BottomSheet>
  )
}

/** The question mark that opens the guide. Nothing at all for a custom exercise, which has no entry. */
export function HowTo({ exercise }: { exercise: GuideExercise }) {
  const [open, setOpen] = useState(false)
  if (!guideFor(exercise.id))
    return null
  return (
    <>
      <button type="button" className="btn btn-outline btn-square shrink-0 bg-base-100 text-lg" aria-label={`How to do ${exercise.name}`} onClick={() => setOpen(true)}>?</button>
      <GuideSheet exercise={open ? exercise : null} onClose={() => setOpen(false)} />
    </>
  )
}
