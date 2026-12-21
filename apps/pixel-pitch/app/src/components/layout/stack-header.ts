import type { ReactNode } from 'react'
import { createContext } from 'react'

/**
 * What a feature puts at the right of a stack screen's header: the game's "i" for the screen's help. The layout does
 * not know the features, so they hand it in from the route around it.
 */
export const StackHeaderEnd = createContext<ReactNode>(null)
