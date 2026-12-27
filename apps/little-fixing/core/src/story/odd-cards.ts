/** The odd one on the notice board. What it asks, and for each answer: the button, what they say there and then, and the bit of paper that goes up about it afterwards. */

export interface OddCardWords {
  title: string
  asks: string
  answers: Record<string, { name: string, says: string, later: string }>
}

export const oddCardWords: Record<string, OddCardWords> = {
  'stool-feet': {
    title: 'What do I ask for?',
    asks: 'The kitchen stool shrieks when it’s moved. It wants feet that give a bit. What do I say they’re to be made of?',
    answers: {
      PLA: { name: 'PLA', says: 'PLA. Lovely. I’ve written it on my hand.', later: 'Stool: it’s got new feet, and it still shrieks. It’s a bit higher up now. Marta.' },
      ASA: { name: 'ASA', says: 'ASA. Right. That’s the outdoor one, isn’t it? Well, there’s a window.', later: 'Stool: shrieks, but it’d be fine in the garden. So it’s in the garden. Marta.' },
      TPU: { name: 'TPU', says: 'The bendy one! Of course. It’s got to give, hasn’t it? Same as the rest of us.', later: 'Stool: silent. I’ve been crept up on twice. Thank you, I think. Marta.' },
    },
  },
  'open-book': {
    title: 'One’s hands are all flour',
    asks: 'My cookery book shuts itself at the important part. What have you that would keep it in its place?',
    answers: {
      'clips': { name: 'A cable clip', says: 'A clip. It holds beautifully. One does now have only the one recipe.', later: 'To whom it may concern: it is leek pie again. The clip will not come off. Mrs Lall.' },
      'stand': { name: 'A phone stand', says: 'It stands up! It looks one in the eye. I feel that I am being taught.', later: 'The book has stood up all week. There has been cake. Those who came know who they are. Mrs Lall.' },
      'egg-cup': { name: 'An egg cup', says: 'An egg cup. I see. On top? I will try it on top.', later: 'The egg cup is now in the book. It is at page forty. We are leaving it there. Mrs Lall.' },
    },
  },
  'by-six': {
    title: 'A sum',
    asks: 'I need three hooks by six tonight. One printer, one at a time, two hours each. When’s the latest I can start?',
    answers: {
      ten: { name: 'Ten o’clock', says: 'Ten! I’ll be done by four. What do I do with two hours? I’ve never had two hours.', later: 'Hooks done two hours early. I had a sit down. I didn’t like it. Pat.' },
      noon: { name: 'Noon', says: 'Noon. Two, four, six. You’d think I’d be good at that. I do stamps.', later: 'Third hook came off at six exactly. I clapped. There was a queue, and they clapped. Pat.' },
      two: { name: 'Two o’clock', says: 'Two. Right! No rush, then. I’ll have my dinner.', later: 'Two hooks by six, and one by eight. The third parcel’s been on my shoulder. No harm done. Pat.' },
    },
  },
  'snail-dinner': {
    title: 'IT’S A DINNER FOR SNAILS',
    asks: 'THERE’S SIX COMING. GERALD ISN’T EVEN A SNAIL. I’VE GOT LETTUCE. WHAT ELSE DOES A DINNER NEED?',
    answers: {
      hat: { name: 'An egg cup', says: 'It’s a HAT! No, it’s a BATH! No, HAT!', later: 'THE SNAIL IN THE HAT DID A SPEECH. IT WAS LONG. WREN.' },
      signs: { name: 'A plant label', says: 'So they know where to sit! They can’t read. But I can SHOW them.', later: 'THEY ATE THE LETTUCE AND THEN THEY WENT ON THE SIGN. SO IT WAS PUDDING. WREN.' },
      chair: { name: 'A phone stand', says: 'It’s a CHAIR! For the oldest one! It’s got a BACK!', later: 'THE OLDEST SNAIL STAYED IN THE CHAIR ALL NIGHT. BEST DINNER EVER. WREN.' },
    },
  },
  'breakfast': {
    title: 'Egg cups, and a sum',
    asks: 'There’s four of us at the depot, and a visitor. One of us won’t touch an egg. The visitor has two.',
    answers: {
      three: { name: 'Three egg cups', says: 'Three. That’s fine. That’s two of us being polite.', later: 'Breakfast went well. I had mine out of a sprocket. Len.' },
      four: { name: 'Four egg cups', says: 'Four. Close enough. Somebody can hold theirs.', later: 'Breakfast went well. The visitor held one egg the whole time, and never said. Len.' },
      five: { name: 'Five egg cups', says: 'Three of us, and two for the visitor. You’d be all right on the timetables.', later: 'Breakfast: five eggs, five cups, nobody stood up. I’ve put it in the log. Len.' },
    },
  },
  'snapped-hook': {
    title: 'I’ve snapped three hooks',
    asks: 'It’s for my coat. They go straight across, between two layers. How should the next one lie on the bed?',
    answers: {
      lying: { name: 'Lying on its side', says: 'So the layers go along it, not across! It’s like wood. I KNEW it was like something.', later: 'Hook number four: day six. I’ve added a second coat. It doesn’t care. Dev.' },
      standing: { name: 'Standing up', says: 'Standing up. Right. That’s how I did the other three, but I’ll do it with more hope.', later: 'Hook number four: same place, same noise. Lying down next time. My coat’s on the floor. Dev.' },
      slower: { name: 'The same, but slower', says: 'Slower. Give it time to think. OK.', later: 'Hook number four took all night, and snapped beautifully. It’s how it lies, isn’t it? Dev.' },
    },
  },
  'gull-name': {
    title: 'A name for the gull',
    asks: 'There’s one lives on my winch. If I’m to shout at it all day, it wants a name. Put it on a label for me.',
    answers: {
      keith: { name: 'Keith', says: 'Keith. I’ve known a Keith. That’s him exactly.', later: 'Keith has been told about the chips. Keith says that he wasn’t there. Mags.' },
      madam: { name: 'Her Ladyship', says: 'Ha! She’d like that. She’ll want a bigger winch.', later: 'Her Ladyship is not at home to visitors before ten. She’s got my sandwich. Mags.' },
    },
  },
  'second-prize': {
    title: 'Second prize',
    asks: 'First prize is a ham. Second’s got to be a thing that nobody needs, and everybody wants. Got one?',
    answers: {
      pots: { name: 'A plant pot', says: 'Aw, that’s useful! Too useful. I’ll put a bow on it.', later: 'Raffle: the plant pot was won by somebody with a lot of plant pots. They were lovely about it. Bex.' },
      labels: { name: 'A plant label', says: 'It’s small, isn’t it? I could say that it’s for the ham.', later: 'Raffle: second prize was a label. It’s in the ham. It says “ham”. Bex.' },
      eggs: { name: 'A dragon egg', says: 'Oh, look at it! What’s it FOR? Nothing! It’s perfect!', later: 'Raffle: the winner’s swapped the ham for the egg. Nobody’s sorry. Bex.' },
    },
  },
  'sunny-hook': {
    title: 'For the south side',
    asks: 'I’m putting a hook on the wheelhouse. It’ll have the sun on it all day, for years. What do I have it in?',
    answers: {
      ASA: { name: 'ASA', says: 'ASA. Good. I like a thing that can be left alone.', later: 'The hook’s been up all week, in full sun. It hasn’t noticed. Noor.' },
      PLA: { name: 'PLA', says: 'PLA. It comes in nice colours. All right.', later: 'By Thursday my hook was pointing down. My hat’s in the harbour. ASA next time. Noor.' },
      TPU: { name: 'TPU', says: 'The rubbery one? It’s your trade. All right.', later: 'It’s a very friendly hook. It lets go of everything. Noor.' },
    },
  },
  'eleven-trays': {
    title: 'Labels, and a sum',
    asks: 'Eleven trays of seedlings, dear. Three are cress, and I know cress. The cat’s sat in two. How many labels?',
    answers: {
      five: { name: 'Five plant labels', says: 'Five. Then one’s going to be a surprise. I like a surprise.', later: 'The tray with no label has come up. It’s got opinions. Come and look. Joyce.' },
      six: { name: 'Six plant labels', says: 'Six! One each, and not one over. You’ve had your breakfast.', later: 'All six have come up as what it says on them. That’s never happened before. Joyce.' },
      eight: { name: 'Eight plant labels', says: 'Eight. Two for the ones that he sat in, then. We’ll put “cat”.', later: 'Two of my trays say “cat”, and there’s a cat in each. I’ve only got one cat. Joyce.' },
    },
  },
  'knotted': {
    title: 'A knot',
    asks: 'My earphones tie themselves up. I put them in the drawer straight. I open it. Knot. Have you a thing?',
    answers: {
      'clips': { name: 'A cable clip', says: 'It holds the end! With no end, there can be no knot. I am so happy.', later: 'Eight days, no knot. I open the drawer only to look. Tomasz.' },
      'egg-cup': { name: 'An egg cup', says: 'Round and round, and in! They sit in it like an egg. It is not what it is for. It is better.', later: 'My earphones are in their egg cup. This morning I put salt on them. Only the once. Tomasz.' },
      'stand': { name: 'A phone stand', says: 'They can look at each other from here. Thank you. Perhaps it is what they need.', later: 'The knot is now round the stand as well. It is a better knot. I am nearly proud. Tomasz.' },
    },
  },
  'long-ladle': {
    title: 'A ladle for a giant',
    asks: 'It’s to be as long as my arm, and your printer’s about as long as my hand. How do you do a thing like that?',
    answers: {
      whole: { name: 'All in one, on its end', says: 'Straight up? Like a chimney? I’ll light a candle for it.', later: 'The ladle fell over at two in the morning. It’s a very good spoon. Sunita.' },
      bits: { name: 'In twenty little bits', says: 'Twenty! That’s a jigsaw, love. I’ll clear a table.', later: 'We’ve found nineteen of the bits of the ladle. Go carefully with the soup. Sunita.' },
      halves: { name: 'In a few bits that slot together', says: 'With a peg in the one, and a hole in the other! Like a fishing rod. Clever.', later: 'The ladle reaches the bottom of the pot. There was a potato down there from March. Sunita.' },
    },
  },
}

/** Under everything, once you have said: what they gave you for it. */
export const oddPaid = (who: string, money: string): string => `${who} leaves ${money} under the pin.`
