// Team bosses: no Wikipedia table lists them all, so this list is kept by hand from each team's and each person's
// article. A tenure is the seasons they ran the team (team principal, or the owner who ran it). Teams are named as the
// results name them. Everything here is on the handover's "check before launch" list.

export interface Boss {
  article: string
  name: string
  aliases?: string[]
  tenures: { team: string, from: number, to: number }[]
  /** The team they founded, if they did ("Lotus" for Colin Chapman). */
  founded?: string
}

const NOW = 2026

export const BOSSES: Boss[] = [
  { article: 'Enzo Ferrari', name: 'Enzo Ferrari', aliases: ['Enzo', 'Il Commendatore'], tenures: [{ team: 'Ferrari', from: 1950, to: 1988 }], founded: 'Ferrari' },
  { article: 'Colin Chapman', name: 'Colin Chapman', tenures: [{ team: 'Lotus', from: 1958, to: 1982 }], founded: 'Lotus' },
  { article: 'John Cooper (car maker)', name: 'John Cooper', tenures: [{ team: 'Cooper', from: 1950, to: 1968 }], founded: 'Cooper' },
  { article: 'Tony Vandervell', name: 'Tony Vandervell', tenures: [{ team: 'Vanwall', from: 1954, to: 1960 }], founded: 'Vanwall' },
  { article: 'Ken Tyrrell', name: 'Ken Tyrrell', tenures: [{ team: 'Matra', from: 1968, to: 1969 }, { team: 'Tyrrell', from: 1970, to: 1998 }], founded: 'Tyrrell' },
  { article: 'Teddy Mayer', name: 'Teddy Mayer', tenures: [{ team: 'McLaren', from: 1971, to: 1982 }] },
  { article: 'Bernie Ecclestone', name: 'Bernie Ecclestone', tenures: [{ team: 'Brabham', from: 1972, to: 1987 }] },
  { article: 'Luca Cordero di Montezemolo', name: 'Luca di Montezemolo', aliases: ['Montezemolo'], tenures: [{ team: 'Ferrari', from: 1974, to: 1975 }] },
  { article: 'Marco Piccinini', name: 'Marco Piccinini', tenures: [{ team: 'Ferrari', from: 1978, to: 1988 }] },
  { article: 'Frank Williams (Formula One)', name: 'Frank Williams', aliases: ['Sir Frank'], tenures: [{ team: 'Williams', from: 1977, to: 2012 }], founded: 'Williams' },
  { article: 'Ron Dennis', name: 'Ron Dennis', tenures: [{ team: 'McLaren', from: 1981, to: 2008 }] },
  { article: 'Peter Warr', name: 'Peter Warr', tenures: [{ team: 'Lotus', from: 1982, to: 1989 }] },
  { article: 'Gian Carlo Minardi', name: 'Gian Carlo Minardi', tenures: [{ team: 'Minardi', from: 1985, to: 2000 }], founded: 'Minardi' },
  { article: 'Cesare Fiorio', name: 'Cesare Fiorio', tenures: [{ team: 'Ferrari', from: 1989, to: 1991 }] },
  { article: 'Flavio Briatore', name: 'Flavio Briatore', aliases: ['Flav'], tenures: [{ team: 'Benetton', from: 1989, to: 1997 }, { team: 'Renault', from: 2002, to: 2009 }, { team: 'Alpine', from: 2025, to: NOW }] },
  { article: 'Eddie Jordan', name: 'Eddie Jordan', aliases: ['EJ'], tenures: [{ team: 'Jordan', from: 1991, to: 2004 }], founded: 'Jordan' },
  { article: 'Peter Sauber', name: 'Peter Sauber', tenures: [{ team: 'Sauber', from: 1993, to: 2005 }, { team: 'Sauber', from: 2010, to: 2012 }], founded: 'Sauber' },
  { article: 'Jean Todt', name: 'Jean Todt', tenures: [{ team: 'Ferrari', from: 1993, to: 2007 }] },
  { article: 'Tom Walkinshaw', name: 'Tom Walkinshaw', tenures: [{ team: 'Arrows', from: 1996, to: 2002 }] },
  { article: 'Paul Stoddart', name: 'Paul Stoddart', tenures: [{ team: 'Minardi', from: 2001, to: 2005 }] },
  { article: 'Christian Horner', name: 'Christian Horner', tenures: [{ team: 'Red Bull', from: 2005, to: 2025 }] },
  { article: 'Franz Tost', name: 'Franz Tost', tenures: [{ team: 'Toro Rosso', from: 2006, to: 2019 }, { team: 'AlphaTauri', from: 2020, to: 2023 }] },
  { article: 'Vijay Mallya', name: 'Vijay Mallya', tenures: [{ team: 'Force India', from: 2008, to: 2018 }] },
  { article: 'Stefano Domenicali', name: 'Stefano Domenicali', tenures: [{ team: 'Ferrari', from: 2008, to: 2014 }] },
  { article: 'Ross Brawn', name: 'Ross Brawn', tenures: [{ team: 'Brawn', from: 2009, to: 2009 }, { team: 'Mercedes', from: 2010, to: 2013 }], founded: 'Brawn' },
  { article: 'Martin Whitmarsh', name: 'Martin Whitmarsh', tenures: [{ team: 'McLaren', from: 2009, to: 2013 }] },
  { article: 'Eric Boullier', name: 'Eric Boullier', tenures: [{ team: 'Renault', from: 2010, to: 2011 }, { team: 'Lotus', from: 2012, to: 2013 }, { team: 'McLaren', from: 2014, to: 2018 }] },
  { article: 'Toto Wolff', name: 'Toto Wolff', tenures: [{ team: 'Mercedes', from: 2013, to: NOW }] },
  { article: 'Claire Williams', name: 'Claire Williams', tenures: [{ team: 'Williams', from: 2013, to: 2020 }] },
  { article: 'Maurizio Arrivabene', name: 'Maurizio Arrivabene', tenures: [{ team: 'Ferrari', from: 2015, to: 2018 }] },
  { article: 'Guenther Steiner', name: 'Guenther Steiner', aliases: ['Steiner'], tenures: [{ team: 'Haas', from: 2016, to: 2023 }] },
  { article: 'Cyril Abiteboul', name: 'Cyril Abiteboul', tenures: [{ team: 'Renault', from: 2016, to: 2020 }] },
  { article: 'Frédéric Vasseur', name: 'Fred Vasseur', aliases: ['Vasseur', 'Frédéric Vasseur'], tenures: [{ team: 'Sauber', from: 2017, to: 2018 }, { team: 'Alfa Romeo', from: 2019, to: 2022 }, { team: 'Ferrari', from: 2023, to: NOW }] },
  { article: 'Otmar Szafnauer', name: 'Otmar Szafnauer', tenures: [{ team: 'Force India', from: 2018, to: 2018 }, { team: 'Racing Point', from: 2019, to: 2020 }, { team: 'Aston Martin', from: 2021, to: 2021 }, { team: 'Alpine', from: 2022, to: 2023 }] },
  { article: 'Mattia Binotto', name: 'Mattia Binotto', tenures: [{ team: 'Ferrari', from: 2019, to: 2022 }] },
  { article: 'Andreas Seidl', name: 'Andreas Seidl', tenures: [{ team: 'McLaren', from: 2019, to: 2022 }] },
  { article: 'Jost Capito', name: 'Jost Capito', tenures: [{ team: 'Williams', from: 2021, to: 2022 }] },
  { article: 'Mike Krack', name: 'Mike Krack', tenures: [{ team: 'Aston Martin', from: 2022, to: 2024 }] },
  { article: 'Andrea Stella', name: 'Andrea Stella', tenures: [{ team: 'McLaren', from: 2023, to: NOW }] },
  { article: 'James Vowles', name: 'James Vowles', tenures: [{ team: 'Williams', from: 2023, to: NOW }] },
  { article: 'Ayao Komatsu', name: 'Ayao Komatsu', tenures: [{ team: 'Haas', from: 2024, to: NOW }] },
  { article: 'Laurent Mekies', name: 'Laurent Mekies', tenures: [{ team: 'RB', from: 2024, to: 2025 }, { team: 'Red Bull', from: 2025, to: NOW }] },
  { article: 'Oliver Oakes', name: 'Oliver Oakes', tenures: [{ team: 'Alpine', from: 2024, to: 2025 }] },
  { article: 'Jonathan Wheatley', name: 'Jonathan Wheatley', tenures: [{ team: 'Sauber', from: 2025, to: 2025 }, { team: 'Audi', from: 2026, to: NOW }] },
  { article: 'Graeme Lowdon', name: 'Graeme Lowdon', tenures: [{ team: 'Cadillac', from: 2026, to: NOW }] },
]

/** Bosses in charge of a team in a season. */
export function bossesOf(team: string, year: number): Boss[] {
  return BOSSES.filter(boss => boss.tenures.some(t => t.team === team && t.from <= year && year <= t.to))
}
