/** The racing car is free. The other four come with the purchase, and stop exactly as fast. */
export const CARS = [
  { id: 'racer', name: 'Number 22', isBought: false },
  { id: 'van', name: 'A van', isBought: true },
  { id: 'tractor', name: 'A tractor', isBought: true },
  { id: 'tuk-tuk', name: 'A tuk-tuk', isBought: true },
  { id: 'hearse', name: 'A hearse', isBought: true },
] as const

export type CarId = typeof CARS[number]['id']
export const CAR_IDS = CARS.map(({ id }) => id)
