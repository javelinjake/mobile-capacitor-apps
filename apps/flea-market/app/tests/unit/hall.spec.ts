import { JOBS, PEOPLE } from '@ld/flea-market-core'
import { describe, expect, it } from 'vitest'
import { crowdFor } from '@/components/hall/crowd'
import { hallFile } from '@/components/hall/hall-file'
import { PEOPLE as CROWD, layersFor } from '@/components/hall/layers'

describe('the hall', () => {
  it('has a picture for every piece of it, at every stage', () => {
    for (let jobsDone = 0; jobsDone <= JOBS.length; jobsDone++) {
      for (const { file } of layersFor(jobsDone).filter(layer => layer.file !== CROWD))
        expect(hallFile(file), `${file}, with ${jobsDone} done`).toBeTruthy()
    }
  })

  it('looks different after every job, and shows that job both ways while it’s done', () => {
    JOBS.forEach(({ id }, at) => {
      const files = layersFor(at + 1).map(({ file }) => file)
      expect(files).not.toEqual(layersFor(at).map(({ file }) => file))
      expect(files).toContain(`${id}-after`)
      expect(layersFor(at + 1, id).filter(({ file }) => file.startsWith(`${id}-`)).map(({ isNew }) => isNew)).toEqual(expect.arrayContaining([false, true]))
    })
  })

  it('starts empty, fills up with people you’ve sold to, and has everybody at the end', () => {
    expect(crowdFor({ day: 1, jobsDone: 0, soldTo: { pat: 1 } })).toEqual([])
    const some = crowdFor({ day: 9, jobsDone: 6, soldTo: { pat: 1, jas: 2 } })
    expect(some.map(({ who }) => who).sort()).toEqual(['jas', 'pat'])
    expect(crowdFor({ day: 34, jobsDone: JOBS.length, soldTo: {} })).toHaveLength(PEOPLE.length)
  })
})
