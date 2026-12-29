/** How a colour takes the light. Looks only: weight and grip never change with colour. */
export type Finish = 'plastic' | 'metal' | 'glass' | 'glow'

export interface PaletteColour {
  id: string
  label: string
  hex: string
  finish?: Finish
}

export const PALETTE: readonly PaletteColour[] = [
  { id: 'white', label: 'White', hex: '#f4f4f0' },
  { id: 'black', label: 'Black', hex: '#1f2024' },
  { id: 'grey', label: 'Grey', hex: '#8e949b' },
  { id: 'dark_grey', label: 'Dark grey', hex: '#4b5158' },
  { id: 'red', label: 'Red', hex: '#e2362f' },
  { id: 'dark_red', label: 'Dark red', hex: '#8c1b1f' },
  { id: 'orange', label: 'Orange', hex: '#ff7a1a' },
  { id: 'yellow', label: 'Yellow', hex: '#ffd21f' },
  { id: 'sand', label: 'Sand', hex: '#d8c39a' },
  { id: 'lime', label: 'Lime', hex: '#a6d62c' },
  { id: 'green', label: 'Green', hex: '#3fb950' },
  { id: 'dark_green', label: 'Racing green', hex: '#1b5a3a' },
  { id: 'teal', label: 'Teal', hex: '#19b3a6' },
  { id: 'sky', label: 'Sky blue', hex: '#7cc4ee' },
  { id: 'blue', label: 'Blue', hex: '#2f6fe4' },
  { id: 'navy', label: 'Navy', hex: '#1c2f63' },
  { id: 'purple', label: 'Purple', hex: '#8a4fd8' },
  { id: 'pink', label: 'Pink', hex: '#f06ab0' },
  { id: 'brown', label: 'Brown', hex: '#8b5a2b' },
  { id: 'chrome', label: 'Chrome', hex: '#d9dee3', finish: 'metal' },
  { id: 'gold', label: 'Gold', hex: '#e8b84a', finish: 'metal' },
  { id: 'clear', label: 'Clear', hex: '#e6f2f7', finish: 'glass' },
  { id: 'clear_blue', label: 'Clear blue', hex: '#63b7ea', finish: 'glass' },
  { id: 'clear_red', label: 'Clear red', hex: '#ff4a3d', finish: 'glass' },
]

export const DEFAULT_COLOUR = 'orange'

const byId = new Map(PALETTE.map(colour => [colour.id, colour]))

export function colourHex(id: string) {
  return byId.get(id)?.hex ?? '#ff00ff'
}

export const colourFinish = (id: string): Finish => byId.get(id)?.finish ?? 'plastic'
