import type { SportPack, Studio } from '@ld/undisclosed-fee-pipeline'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Buffer } from 'node:buffer'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gameDay } from '@ld/undisclosed-fee-core'
import { createContext, Jobs, migrateAll, openDb, route, wikimediaHttp } from '@ld/undisclosed-fee-pipeline'
import { createServer as createVite } from 'vite'
import { refusal } from './guard'

// Studio: one process on this computer that holds one sport's pipeline database, answers `/api` from the pipeline's
// review functions, and serves the screens through Vite. A sport's content package starts it with its plug-in.

const PORT = Number(process.env.STUDIO_PORT ?? 5190)
const HOST = '127.0.0.1'
const MAX_BODY = 1_000_000

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += (chunk as Buffer).length
    if (size > MAX_BODY)
      throw new Error('That is too much to send at once.')
    chunks.push(chunk as Buffer)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  return raw === '' ? undefined : JSON.parse(raw)
}

function send(response: ServerResponse, status: number, body: unknown): void {
  const json = status === 204 ? '' : JSON.stringify(body)
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(json)
}

async function api(studio: Studio, request: IncomingMessage, response: ServerResponse): Promise<void> {
  const url = new URL(request.url ?? '/', `http://${HOST}:${PORT}`)
  let body: unknown
  try {
    body = await readJson(request)
  }
  catch (error) {
    send(response, 400, { error: error instanceof SyntaxError ? 'That was not JSON.' : (error as Error).message })
    return
  }
  const result = await route(studio, { method: request.method ?? 'GET', path: url.pathname.slice('/api'.length), query: url.searchParams, body })
  send(response, result.status, result.body)
}

export async function startStudio(pack: SportPack): Promise<void> {
  const opened = openDb(pack, process.env, 'Studio')
  console.log(`Studio (${pack.id}) is using ${opened.where}.`)
  await migrateAll(opened.db)
  const jobs = new Jobs()
  const ctx = await createContext({
    pack,
    db: opened.db,
    env: process.env,
    // The model stays off: nothing in Studio spends money.
    ai: false,
    log: (line) => {
      console.log(line)
      jobs.log(line)
    },
  })
  // PIPELINE_OUT_DIR sends an export somewhere other than the pipeline's out/ folder, such as when trying Studio on a copy.
  const exportDir = process.env.PIPELINE_OUT_DIR ? resolve(process.env.PIPELINE_OUT_DIR) : undefined
  const studio: Studio = { ctx, jobs, today: () => gameDay(Date.now()), wikimedia: wikimediaHttp(process.env, ctx.log), exportDir }

  const server = createServer()
  const vite = await createVite({
    configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
    appType: 'spa',
    server: { middlewareMode: true, hmr: { server } },
  })

  server.on('request', (request: IncomingMessage, response: ServerResponse) => {
    const refused = refusal({ method: request.method ?? 'GET', headers: request.headers }, PORT)
    if (refused) {
      send(response, 403, { error: refused })
      return
    }
    if (request.url === '/api' || request.url?.startsWith('/api/')) {
      void api(studio, request, response)
      return
    }
    vite.middlewares(request, response)
  })

  server.listen(PORT, HOST, () => console.log(`Studio is open at http://${HOST}:${PORT}/ (Ctrl+C to close it).`))

  let closing = false
  async function close(): Promise<void> {
    if (closing)
      return
    closing = true
    console.log('Closing Studio...')
    server.close()
    await vite.close()
    // Closing the database also frees it for pipeline commands.
    await opened.db.close()
    process.exit(0)
  }
  process.on('SIGINT', () => void close())
  process.on('SIGTERM', () => void close())
}

/** Starts Studio, or says why it cannot and stops. */
export function studioFor(pack: SportPack): void {
  void startStudio(pack).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
