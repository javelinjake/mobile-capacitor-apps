import process from 'node:process'
import { renderedPage, wikimediaHttp } from '@ld/ingest/wikipedia'
import { cached, keep } from './cache'
import { allPages } from './pages'

// Fetches every page the content is built from into `generator/.data/pages`, as Wikipedia renders it, spaced out by the
// shared Wikimedia client (one every seven seconds; one a second with PIPELINE_CONTACT set). A page already fetched is
// skipped unless `--fresh`. The User-Agent names the tool and nothing about who runs it.
//
//   pnpm --filter @ld/undisclosed-fee-motorsport-content fetch:pages [--fresh]

const fresh = process.argv.includes('--fresh')
const http = wikimediaHttp(process.env, line => console.log(`  ${line}`), 'quiz-content-builder/0.1')

async function main() {
  let fetched = 0
  for (const title of allPages()) {
    if (!fresh && cached(title))
      continue
    const page = await renderedPage(http, title)
    keep({ asked: title, title: page.title, revid: page.revid, fetchedOn: new Date().toISOString().slice(0, 10), html: page.html })
    fetched++
    console.log(`fetched ${title}`)
  }
  console.log(`Fetched ${fetched} pages.`)
}

void main()
