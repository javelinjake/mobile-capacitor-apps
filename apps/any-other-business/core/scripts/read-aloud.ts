import process from 'node:process'
import { MOTIONS } from '../src/content/motions'
import { regular } from '../src/content/regulars'

// Prints motions as cards, for step one of the build order: read them to five people and count the laughs.
// `pnpm --filter @ld/any-other-business-core read-aloud [regular]`

const only = process.argv[2]

for (const motion of MOTIONS.filter(({ regular: who }) => !only || who === only)) {
  const { name, role } = regular(motion.regular)
  console.log(`${name}, ${role}\n  ${motion.text}\n  Reject: ${motion.no.label}\n  Approve: ${motion.yes.label}\n`)
}
