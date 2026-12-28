/**
 * Where a third printer goes, and any after that: a place that has two hands it on to somebody it knows. Each of these is
 * read after "We’ve got two, so", and any of them can come from anywhere.
 */
export interface HandedOn { to: string, made: string, says: string }

export const handedOn: readonly HandedOn[] = [
  { to: 'the swimming baths', made: 'a rack for the goggles', says: 'Nobody’s gone home in the wrong ones since.' },
  { to: 'the lifeboat station', made: 'a hook for every boot', says: 'They were all out of the door in two minutes, and it was only a practice.' },
  { to: 'the repair shop over the hill', made: 'a knob for a cooker', says: 'They charged a biscuit for it. There’s a queue now, and a lot of biscuits.' },
  { to: 'the hospital', made: 'a clip for a drip stand, and a dinosaur to go on the clip', says: 'Both of them are doing very well.' },
  { to: 'a farm with one hen', made: 'a very grand front door', says: 'The hen won’t use it. She goes round the back, like staff.' },
  { to: 'the fire station', made: 'a stand for the kettle', says: 'It’s the first thing they’ve ever wanted to keep hot.' },
  { to: 'the brass band', made: 'a mouthpiece', says: 'It only plays one note. It’s a good note, and they’ve written something round it.' },
  { to: 'the toy hospital', made: 'an arm for a bear', says: 'He waved it all afternoon. Somebody was helping him, but he meant it.' },
  { to: 'the bicycle kitchen', made: 'a bell', says: 'It’s for mending bicycles. People keep coming in for lunch, so next they’re printing a sign.' },
  { to: 'my sister', made: 'a thing to hold the thing that holds the door', says: 'She’s never been so happy. Nobody’s asked about the door.' },
  { to: 'the chess club', made: 'a new bishop', says: 'The old one had been a cork for eleven years, and it had won twice.' },
  { to: 'the museum', made: 'a tail for their dinosaur', says: 'It was three feet short, and nobody had liked to say.' },
]
