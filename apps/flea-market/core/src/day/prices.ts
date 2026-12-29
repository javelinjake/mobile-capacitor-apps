import { TIDY } from '../numbers'

/** The nearest price somebody would really say. */
export function tidy(price: number): number {
  const { pence, pounds, fivers } = TIDY
  const { step } = price < pence.under ? pence : price < pounds.under ? pounds : fivers
  return Math.round(price / step) * step
}

/** Added-up money, without the crumbs that floating point leaves behind. */
export const toPence = (pounds: number) => Math.round(pounds * 100) / 100
