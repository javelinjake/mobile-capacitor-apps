import type { MinuteQuestion } from '@ld/roomsnug-core'

/** A value as the question writes it: "£20", "45 min", "21°C", "25,000 steps". */
export function formatValue(question: MinuteQuestion, value: number): string {
  const number = value.toLocaleString('en-GB', { maximumFractionDigits: 1 })
  // Units are written plural in the content: one of them drops the s ("1 time", "1 day").
  const unit = question.suffix && value === 1 && /^[a-z]{3,}s$/.test(question.suffix) ? question.suffix.slice(0, -1) : question.suffix
  const suffix = unit ? (/^[°%]/.test(unit) ? unit : ` ${unit}`) : ''
  return `${question.prefix ?? ''}${number}${suffix}`
}

/** A value for the ends of a line, where there is no room for the unit: "£20", "45", "25k". */
export function shortValue(question: MinuteQuestion, value: number): string {
  const number = value >= 10_000 ? `${Math.round(value / 1000)}k` : value.toLocaleString('en-GB', { maximumFractionDigits: 1 })
  return `${question.prefix ?? ''}${number}${question.suffix && /^[°%]/.test(question.suffix) ? question.suffix : ''}`
}
