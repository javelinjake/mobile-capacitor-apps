import process from 'node:process'
import { PLANS } from '../src/beaches/plans'
import { tidyLayouts } from '../src/solve/tidy-layouts'
import { runTide } from '../src/tide/water'

/** What is left of the castle when somebody tries the obvious things, on every beach. The shape to want is in the spec, under “What a person might try”. */
const columns = Object.keys(tidyLayouts(PLANS[0]!))
process.stdout.write(`${'beach'.padEnd(24)}${columns.map(name => name.padStart(21)).join('')}\n`)
for (const plan of PLANS) {
  const left = Object.values(tidyLayouts(plan)).map(scoops => Math.round(runTide(plan, scoops).left))
  process.stdout.write(`${plan.id.padEnd(24)}${left.map(value => (value ? `${value}%` : 'gone').padStart(21)).join('')}\n`)
}
