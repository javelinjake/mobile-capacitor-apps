import { HOUSES } from '@ld/skirting-board-gp-core'

/** A house on tour in words: its name, who races there, and what there is to say about it. */
export interface HouseWords {
  name: string
  /** The car to beat in this house. Short: it stands beside a bar on the race screen. */
  driver: string
  line: string
}

/**
 * The thirty-six houses, in the order of core's `HOUSES`, which says what each one pays and what is on its floors. The
 * last is Dot's own: the driver who was the one to beat all season, and who has driven the van ever since.
 */
export const HOUSE_WORDS: readonly HouseWords[] = [
  { name: 'Number 12', driver: 'Nell', line: 'Next door. Nell heard you through the wall and has been practising.' },
  { name: 'Marigold Cottage', driver: 'Arthur', line: 'Arthur mends lawnmowers. There is a spare motor in every drawer.' },
  { name: 'The Old Post Office', driver: 'Bea', line: 'Bea believes in proper prizes, and has a till to pay them from.' },
  { name: 'Harbour View', driver: 'Finn', line: 'The roof leaks and the wiring hums. Turbos seem to like it.' },
  { name: 'Station House', driver: 'Priya', line: 'Priya has four hundred toy cars and is running out of shelves.' },
  { name: 'The Vicarage', driver: 'Reg', line: 'Everybody in the parish wants their name on a car.' },
  { name: 'Long Barn', driver: 'Mags', line: 'Nine children live here, and every one of them wants to tap.' },
  { name: 'Flat 3B', driver: 'Otis', line: 'Otis has a drawer of loose batteries. It has not shut since spring.' },
  { name: 'Seven Chimneys', driver: 'Wren', line: 'Horseshoes on the doors and clover on the lawn. Taps get lucky.' },
  { name: 'The Boathouse', driver: 'Tam', line: 'Quiet, damp and steady. Tam likes a car that just keeps going.' },
  { name: 'The Music Shop', driver: 'Cleo', line: 'Cleo drums on everything, and expects you to join in.' },
  { name: 'Winter Hall', driver: 'Hugo', line: 'The year ends in the big dining room. Hugo has polished the table.' },
  { name: 'Weaver\'s Yard', driver: 'Ines', line: 'Rugs in every room, and miles of slow, steady laps.' },
  { name: 'Sunny Bank', driver: 'Gus', line: 'Gus sells cars by the bucket. The motors are extra.' },
  { name: 'The Lighthouse', driver: 'Morag', line: 'A big crew, a wet floor and a light that comes round every nine seconds.' },
  { name: 'The Old Garage', driver: 'Vince', line: 'Every wall is an advert, and there is room for a few more.' },
  { name: 'Clock House', driver: 'Ada', line: 'Ada builds tiny motors, and has dust older than you are.' },
  { name: 'Quarry End', driver: 'Bert', line: 'Loud, stony and over in a flash. Bert runs everything on turbo.' },
  { name: 'Mill House', driver: 'Sol', line: 'The water wheel charges batteries faster than Sol can put them away.' },
  { name: 'The Dance Hall', driver: 'Rita', line: 'Feet, fingers, spoons: whatever you tap with, Rita pays for it.' },
  { name: 'Fairground Lodge', driver: 'Jem', line: 'Every race has a prize, and Jem has a whole wall of them.' },
  { name: 'Orchard House', driver: 'Pearl', line: 'Pearl swaps motors for help with the apples.' },
  { name: 'The Museum', driver: 'Edwin', line: 'Please do not touch anything, says Edwin. The prizes are real.' },
  { name: 'Castle Keep', driver: 'Olga', line: 'The second year ends at the long table. It takes a while to get round.' },
  { name: 'The Toy Factory', driver: 'Kit', line: 'Cars come down the chute all day, and Kit pays well for a fast one.' },
  { name: 'Rainbow\'s End', driver: 'Dara', line: 'There is no pot of gold. There are a lot of motors.' },
  { name: 'Lemon Villa', driver: 'Enzo', line: 'Hot tiles, long turbos and prizes nobody has explained.' },
  { name: 'Treetop House', driver: 'Fern', line: 'Up a ladder. Batteries roll off the shelves whenever it is windy.' },
  { name: 'The Amusements', driver: 'Stan', line: 'Stan has never seen anybody walk past a button without pressing it.' },
  { name: 'Pier Pavilion', driver: 'Gloria', line: 'Sponsors on the walls, sea on the floor and turbos all the way out.' },
  { name: 'The Observatory', driver: 'Idris', line: 'Idris counts laps the way others count stars.' },
  { name: 'Tin Cottage', driver: 'Moss', line: 'Half the cars here were bins. Some of the bins are still quick.' },
  { name: 'The Signal Box', driver: 'Percy', line: 'Everything leaves on time. Percy will not hold a race for anybody.' },
  { name: 'The Grand Hotel', driver: 'Odile', line: 'Forty staff, thick carpets, and a very good motor in the lift.' },
  { name: 'The Inventor\'s', driver: 'Tilda', line: 'Mind the wires. Tilda says most of them do nothing.' },
  { name: 'Dot\'s house', driver: 'Dot', line: 'The last house on the tour. The van stops, and Dot gets out with a car.' },
]

/** The words for a house on tour. After the last one the tour goes round again. */
export function houseWords(house: number): HouseWords {
  return HOUSE_WORDS[(house - 1) % HOUSE_WORDS.length]!
}

/** How many houses there are before the tour goes round again. */
export const HOUSE_COUNT = HOUSES.length
