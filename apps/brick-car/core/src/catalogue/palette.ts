export interface PaletteColour {
  id: string
  label: string
  hex: string
}

/** Twelve clear colours. Colour has no physical effect. */
export const PALETTE: readonly PaletteColour[] = [
  { id: 'white', label: 'White', hex: '#f4f4f0' },
  { id: 'black', label: 'Black', hex: '#1f2024' },
  { id: 'grey', label: 'Grey', hex: '#8e949b' },
  { id: 'red', label: 'Red', hex: '#e2362f' },
  { id: 'orange', label: 'Orange', hex: '#ff7a1a' },
  { id: 'yellow', label: 'Yellow', hex: '#ffd21f' },
  { id: 'green', label: 'Green', hex: '#3fb950' },
  { id: 'teal', label: 'Teal', hex: '#19b3a6' },
  { id: 'blue', label: 'Blue', hex: '#2f6fe4' },
  { id: 'purple', label: 'Purple', hex: '#8a4fd8' },
  { id: 'pink', label: 'Pink', hex: '#f06ab0' },
  { id: 'brown', label: 'Brown', hex: '#8b5a2b' },
]

export const DEFAULT_COLOUR = 'orange'

export function colourHex(id: string) {
  return PALETTE.find(colour => colour.id === id)?.hex ?? '#ff00ff'
}
