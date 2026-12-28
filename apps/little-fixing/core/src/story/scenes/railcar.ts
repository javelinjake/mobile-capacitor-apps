import type { Scene } from '../types'
import { railcarRuns } from '../../rules/villages'
import { voice } from '../say'

const arthur = voice('Arthur')

/** The sheet comes off, and Arthur has been waiting to say this since about 1989. */
export const railcar: Scene[] = [
  {
    id: 'railcar-out',
    with: 'Arthur',
    when: (_, save) => railcarRuns(save),
    says: [
      arthur('The next railcar is the first railcar. I took the sheet off. It started. It remembered me.'),
      arthur('It calls at Much Rattling. It takes an hour, and it’s mostly sheep.'),
      arthur('They’ve got things that want mending down there. I can hear them from here, on a still day.'),
      arthur('It’s in the yard. It goes from eight until six, and the last one home always waits.'),
    ],
  },
]
