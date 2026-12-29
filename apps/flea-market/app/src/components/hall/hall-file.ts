const FILES = import.meta.glob<string>('../../assets/hall/*.svg', { eager: true, query: '?url&no-inline', import: 'default' })

/** Where one piece of the hall’s picture is. */
export const hallFile = (name: string) => FILES[`../../assets/hall/${name}.svg`]!
