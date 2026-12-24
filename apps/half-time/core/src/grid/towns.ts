/** The six towns. All invented, all tea. A town is stored as its place in this list, so never reorder it. */
export const TOWNS = ['Brewham', 'Saucerton', 'Potterby', 'Milkwell', 'Urnley', 'Steeping'] as const
export type Town = typeof TOWNS[number]
