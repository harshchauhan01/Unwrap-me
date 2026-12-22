// The words for the rating → gift → bouquet → note ending.
//
// The note in the bouquet comes from the server (/api/note): each person's own note, set in the admin
// panel, or the default note. The words below are the rest of the ending, and the note used if the server
// can't be reached.

export const GIFT_CONFIG = {
  // a rating above this (out of 5) gets the "merry christmas" gift; at or below gets the "it's fine" one
  threshold: 3,

  rating: {
    title: 'how was it?',
    sub: 'rate your unwrapping ♡',
    thanks: ['oh no…', 'hmm, okay', 'thank you ♡', 'yay! ♡', 'best present ever ♡'],
  },

  // rating above the threshold
  high: {
    title: 'merry christmas!',
    sub: 'you got a present ♡',
    hint: 'tap the present to open it',
  },

  // rating at or below the threshold
  low: {
    title: 'ohh, it\'s fine',
    sub: 'we have a gift for you anyway. you can open it if you want ♡',
    open: 'open it',
    skip: 'no thanks',
  },

  // "maybe later" on the rating (the buttons say the same as above)
  later: {
    title: 'no rush',
    sub: 'there is a gift for you. do you want to open it? ♡',
  },

  // the note tucked into the bouquet (the text keeps its line breaks)
  note: {
    to: 'you',
    text: 'merry christmas!\n\nthank you for being the best present this year.\nmay your days be full of warm lights, soft snow and people who make you smile.\n\nwith love ♡',
    from: 'the unwrap me elves',
  },
};

export async function loadGiftConfig() {
  try {
    const r = await fetch('/api/note', { credentials: 'same-origin' });
    if (r.ok) {
      const n = await r.json();
      if (n && n.text) return { ...GIFT_CONFIG, pages: n.pages || 0, note: { to: n.to || GIFT_CONFIG.note.to, text: n.text, from: n.from || GIFT_CONFIG.note.from } };
    }
  } catch {}
  return GIFT_CONFIG;
}
