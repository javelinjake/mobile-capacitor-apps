import { Buffer } from 'node:buffer'
import { writeFile } from 'node:fs/promises'
import { expect, test } from './helpers'

test('render shot and contact sheets for all authored replays @game', async ({ page }, info) => {
  await page.goto('/replays.html')
  await page.getByText('Authored sequences: 81').waitFor()
  const sheets = await page.evaluate(async () => {
    const base = '/src/features/game/replays/'
    const { drawReplay } = await import(`${base}broadcast.ts`)
    const { sequenceFor, SEQUENCE_FAMILIES } = await import(`${base}sequences.ts`)
    const { moves } = await import(`${base}moves.ts`)
    const frame = document.createElement('canvas')
    frame.width = 480
    frame.height = 270
    const sheet = document.createElement('canvas')
    sheet.width = 9 * 160
    sheet.height = 9 * 90
    const ctx = sheet.getContext('2d')!
    const shots = SEQUENCE_FAMILIES.flatMap((family: string) => ['A', 'B', 'C'].map(v => sequenceFor(family, v)))
    const results: string[] = []
    for (const phase of ['shoot', 'impact']) {
      for (const [index, move] of shots.entries()) {
        drawReplay(frame.getContext('2d'), move, move[phase])
        ctx.drawImage(frame, index % 9 * 160, Math.floor(index / 9) * 90, 160, 90)
      }
      results.push(sheet.toDataURL())
    }
    sheet.width = 960
    sheet.height = 540
    const save = moves.find((move: { id: string }) => move.id === 'save')
    for (const [index, t] of [2.28, 2.29, 2.30, 2.81, 2.87, 2.94, 3.28, 3.34, 3.40].entries()) {
      drawReplay(frame.getContext('2d'), save, t)
      ctx.drawImage(frame, index % 3 * 320, Math.floor(index / 3) * 180, 320, 180)
    }
    return [...results, sheet.toDataURL()]
  })
  for (const [index, name] of ['strike', 'impact', 'save'].entries()) {
    const body = Buffer.from(sheets[index]!.split(',')[1]!, 'base64')
    expect(body.length).toBeGreaterThan(10000)
    const path = info.outputPath(`${name}.png`)
    await writeFile(path, body)
    await info.attach(name!, { path, contentType: 'image/png' })
  }
})
