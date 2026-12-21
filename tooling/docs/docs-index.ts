import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { getRepoRoot } from '../lib/repo'
import { buildProducts } from './lib/product-docs'

/**
 * Rebuilds the index in each app's README under docs/products/ from the files in its folders.
 *
 *   pnpm docs:index           write the READMEs
 *   pnpm docs:index --check   change nothing; fail if a README is stale or a change file is malformed (part of `pnpm review`)
 */
const check = process.argv.includes('--check')
const productsDir = join(getRepoRoot(), 'docs/products')
const { problems, outputs } = buildProducts(productsDir)

const stale = outputs.filter(({ file, text }) => readFileSync(join(productsDir, file), 'utf8') !== text)
if (!check) {
  for (const { file, text } of stale)
    writeFileSync(join(productsDir, file), text)
  console.log(stale.length === 0 ? 'Product document indexes are up to date.' : `Updated ${stale.map(item => item.file).join(', ')}.`)
}

for (const problem of problems)
  console.error(`docs/products/${problem.file}: ${problem.message}`)
if (check && stale.length > 0) {
  console.error(`Stale index: ${stale.map(item => `docs/products/${item.file}`).join(', ')}. Run \`pnpm docs:index\`.`)
}
process.exit(problems.length > 0 || (check && stale.length > 0) ? 1 : 0)
