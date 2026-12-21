import type { TableResponse } from '@ld/undisclosed-fee-core'
import { joinNames } from '@ld/undisclosed-fee-core'
import { appMeta, sportTheme } from '../../config/client'

// The share card for the group chat: who in a league has played today and who is yet to, and how long is left. No
// spends and no answers, so it can go out before anyone has played and spoils nothing. Drawn on a canvas in the
// app's colours, read from the theme so it matches the screen.

export interface WhoPlayedCard {
  leagueName: string
  /** "Rich leads", with no spend, once someone has played. */
  leader?: string
  played: string[]
  waiting: string[]
  /** "Window shuts in 6h 12m". */
  closesIn?: string
  /** The invite link, printed small at the bottom. */
  link?: string
}

/** How long is left, on the server's clock: "Window shuts in 6h 12m". Nothing once it has shut. */
export function closesIn(closesAt: number, now: number): string | undefined {
  if (closesAt <= now)
    return undefined
  const minutes = Math.ceil((closesAt - now) / 60_000)
  const hours = Math.floor(minutes / 60)
  return `Window shuts in ${hours ? `${hours}h ` : ''}${minutes % 60}m`
}

/**
 * The card for a league's table today. `now` and `closesAt` both come from the table, so a phone with the wrong time
 * (or a playtest clock that has been moved) cannot throw the countdown out.
 */
export function whoPlayedCard(table: Pick<TableResponse, 'now' | 'closesAt' | 'league' | 'rows'>, link?: string): WhoPlayedCard {
  const leaders = table.rows.filter(row => row.played && row.rank === 1).map(row => row.name)
  return {
    leagueName: table.league.name,
    leader: leaders.length ? `${joinNames(leaders)} ${leaders.length === 1 ? 'leads' : 'lead'}` : undefined,
    played: table.rows.filter(row => row.played).map(row => row.name),
    waiting: table.rows.filter(row => !row.played).map(row => row.name),
    closesIn: closesIn(table.closesAt, table.now),
    link,
  }
}

const W = 1080
const H = 1350
const PAD = 60

function themeColour(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function slantBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, slant = 36) {
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w - slant, y + h)
  ctx.lineTo(x, y + h)
  ctx.closePath()
  ctx.fill()
}

/** Shortens text with an ellipsis until it fits `max` pixels in the current font. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max)
    return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max)
    cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

/**
 * Lays names out in one column, or two once there are more than fit, and shrinks the type for a full league of
 * twenty, so a list never runs into the next one. Returns the y after the last row.
 */
function names(ctx: CanvasRenderingContext2D, list: string[], top: number, room: number, ink: string, font: string, tick: string): number {
  if (list.length === 0)
    return top
  const columns = list.length > 6 ? 2 : 1
  const rows = Math.ceil(list.length / columns)
  const rowHeight = Math.max(44, Math.min(78, Math.floor(room / rows)))
  const size = Math.round(rowHeight * 0.68)
  const columnWidth = (W - PAD * 2) / columns
  ctx.font = `italic 800 ${size}px ${font}`
  list.forEach((name, index) => {
    const column = Math.floor(index / rows)
    const row = index % rows
    const x = PAD + column * columnWidth
    const y = top + row * rowHeight + size
    ctx.fillStyle = ink
    ctx.fillText(fit(ctx, `${tick} ${name.toUpperCase()}`, columnWidth - 24), x, y)
  })
  return top + rows * rowHeight
}

export async function drawWhoPlayedCard(card: WhoPlayedCard): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const page = themeColour('--color-base-100', '#0E0E0E')
  const ink = themeColour('--color-base-content', '#FFFFFF')
  const accent = themeColour('--color-primary', sportTheme().accent)
  const brand = appMeta().name.toUpperCase()
  const accentInk = themeColour('--color-primary-content', '#0E0E0E')
  const red = themeColour('--color-error', '#D4111E')
  const redInk = themeColour('--color-error-content', '#FFFFFF')
  const display = '"Barlow Condensed", "Arial Narrow", sans-serif'
  await document.fonts?.load(`italic 800 80px ${display}`).catch(() => undefined)

  ctx.fillStyle = page
  ctx.fillRect(0, 0, W, H)

  // Header: today's five, then the league.
  slantBar(ctx, 0, 80, 620, 70, red, 24)
  ctx.fillStyle = redInk
  ctx.font = `italic 800 48px ${display}`
  ctx.fillText('TODAY\'S FIVE', PAD, 133)
  slantBar(ctx, 0, 160, 1000, 124, accent, 48)
  ctx.fillStyle = accentInk
  ctx.font = `italic 800 92px ${display}`
  ctx.fillText(fit(ctx, card.leagueName.toUpperCase(), 860), PAD, 254)

  // Who is in front, with no number: it spoils nothing.
  if (card.leader) {
    ctx.fillStyle = ink
    ctx.font = `italic 800 56px ${display}`
    ctx.fillText(fit(ctx, card.leader.toUpperCase(), W - PAD * 2), PAD, 356)
  }

  // Two lists share the space between the header and the footer, in proportion to their length.
  const top = card.leader ? 400 : 330
  const bottom = H - 210
  const headings = (card.played.length ? 1 : 0) + (card.waiting.length ? 1 : 0)
  const room = bottom - top - headings * 90
  const rowsOf = (n: number) => Math.ceil(n / (n > 6 ? 2 : 1))
  const rowShare = rowsOf(card.played.length) + rowsOf(card.waiting.length) || 1
  let y = top

  const section = (title: string, list: string[], colour: string, tick: string) => {
    if (list.length === 0)
      return
    ctx.fillStyle = colour
    ctx.font = `600 44px ${display}`
    ctx.fillText(`${title} · ${list.length}`, PAD, y + 50)
    y += 80
    const share = Math.floor(room * rowsOf(list.length) / rowShare)
    y = names(ctx, list, y, share, ink, display, tick) + 10
  }
  section('PLAYED', card.played, accent, '✓')
  ctx.globalAlpha = 0.8
  section('YET TO PLAY', card.waiting, ink, '·')
  ctx.globalAlpha = 1

  // Footer: the clock, the link and the game.
  if (card.closesIn) {
    slantBar(ctx, 0, H - 190, 760, 80, ink, 28)
    ctx.fillStyle = page
    ctx.font = `italic 800 52px ${display}`
    ctx.fillText(fit(ctx, card.closesIn.toUpperCase(), 660), PAD, H - 133)
  }
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.7
  ctx.font = `600 34px ${display}`
  ctx.fillText(fit(ctx, card.link ? `${brand} · ${card.link.replace(/^https?:\/\//, '')}` : `${brand} · LOWEST SPEND WINS`, W - PAD * 2), PAD, H - 56)
  ctx.globalAlpha = 1

  return new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not draw the card'))), 'image/png'))
}

/** The words that go with the card, for apps that share text only. */
export function whoPlayedText(card: WhoPlayedCard): string {
  const parts = [`${card.played.length} of ${card.played.length + card.waiting.length} have played today in ${card.leagueName}.`]
  if (card.leader)
    parts.push(`${card.leader}.`)
  if (card.waiting.length)
    parts.push(`Still to play: ${card.waiting.join(', ')}.`)
  if (card.closesIn)
    parts.push(`${card.closesIn}.`)
  // Last, and said to be the way in: the message goes to a group chat, where not everyone is in the league yet.
  if (card.link)
    parts.push(`Not in yet? Join here: ${card.link}`)
  return parts.join(' ')
}
