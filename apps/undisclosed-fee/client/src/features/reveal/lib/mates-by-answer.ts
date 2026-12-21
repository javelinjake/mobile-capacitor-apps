import type { RevealResponse } from '@ld/undisclosed-fee-core'

/**
 * Who in the league signed each valid answer to a question, by person id: the grid shows short names ("Kane") and the
 * answer list full ones, so a name would never match.
 */
export function matesByAnswer(data: RevealResponse, index: number): Map<string, string[]> {
  const question = data.questions.find(q => q.index === index)
  const map = new Map<string, string[]>()
  for (const member of data.members) {
    const cell = question?.cells[member.userId]
    if (cell?.personId && !cell.panic)
      map.set(cell.personId, [...(map.get(cell.personId) ?? []), member.isMe ? 'You' : member.name])
  }
  return map
}
