import { Person } from '@/components/Person'
import { lookOf } from '@/components/person-shapes'

const IN_THE_PHOTO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** A photo of the queue. */
export function Photo() {
  return (
    <svg viewBox="0 0 310 150" preserveAspectRatio="xMidYMax slice" className="block size-full" role="img" aria-label="A photo of the queue">
      <rect width="310" height="150" className="fill-newsprint" />
      {IN_THE_PHOTO.map(slot => <Person key={slot} look={lookOf(slot + 10)} x={24 + slot * 27} y={134} scale={1.1} />)}
      <path d="M0 136H310" className="stroke-ink" strokeWidth="4" />
    </svg>
  )
}
