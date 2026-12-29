export type PersonId = 'osei' | 'pat' | 'jas' | 'keith' | 'vera' | 'lol' | 'gus' | 'dee' | 'lund' | 'twins' | 'mo' | 'blythe'

/** Everything one of them says. `{offer}` is the price they have just come up to. */
export interface Lines {
  /** What they open with. The first is from the playable. */
  first: readonly string[]
  /** Your price was too much, and they have come up a bit. */
  more: readonly string[]
  /** Your price was silly. */
  cross: readonly string[]
  yes: readonly string[]
  /** They have had enough. */
  gone: string
}

export type Pronoun = 'he' | 'she' | 'they'

export interface Person {
  id: PersonId
  name: string
  pronoun: Pronoun
  /** The first day they might turn up. */
  fromDay: number
  /** They come with the free game. */
  isFree: boolean
  /** The most they will pay, against the usual price. */
  top: number
  /** Their first offer, against their top. */
  startsAt: number
  /** How many prices that are too much they will sit through. */
  patience: number
  /** One line in the notebook, once you have sold to them. Never a number. */
  learned: string
  /** What happened when they paid more than they ever had. */
  paidMost: string
}
