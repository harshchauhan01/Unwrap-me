// The words and the currency of the little shop ("want to explore more?"). The items themselves are added per
// person in the admin panel.
export const SHOP = {
  currency: 'INR', // e.g. 'USD', 'EUR'
  locale: 'en-IN',
  button: 'want to explore more?',
  // asked one after the other, each with its own entrance (add or remove questions as you like)
  sure: [
    { title: 'are you sure?', sub: 'there’s a little more to see…', yes: 'yes', no: 'not yet' },
    { title: 'really sure?', sub: 'there’s no un-seeing it…', yes: 'yes, really', no: 'hmm, no' },
    { title: 'super duper sure?', sub: 'last chance to turn back', yes: 'yes, show me!', no: 'take me back' },
  ],
  // then the message (written per person in the admin panel; this one is used if it's empty)
  message: { text: 'okay, you asked for it!\n\neverything in here was picked with you in mind. take whatever makes you smile.', ask: 'do you want to proceed?', yes: 'proceed', no: 'maybe later' },
  // from here on it's christmas: the items, the cart, the address and the bill (see "christmas" in shop.css)
  shop: { title: 'pick your christmas present', sub: 'from your secret santa 🎅' },
  cart: { title: 'your christmas cart', sub: 'presents from your secret santa 🎅', empty: 'nothing in santa’s sack yet' },
  suggest: { ask: 'not in santa’s sack? write it here', hint: 'dear santa, i’d love…', bill: 'and you asked santa for' },
  address: { title: 'where should santa bring it?', sub: 'only whoever made you this will see your address' },
  // before the bill: santa has fallen asleep over it, and has to be woken (src/santa.js). A new line in `say` starts a new line.
  nap: {
    title: 'santa is asleep', say: 'ohh… looks like\nyour secret santa\nis a bit lazy', skip: 'skip', knock: 'knock',
    hints: ['psst… knock on the door', 'he’s still asleep. knock again!', 'almost! once more, louder'],
    knocks: ['knock', 'knock knock', 'knock!!!'],
    stirs: ['hmm… zzz', 'five more minutes…'], awake: 'oh! your bill!', gives: 'here you go!',
  },
  bill: { title: 'your christmas bill', from: 'from: your secret santa 🎅', /* "paid by" is set in the admin panel, Shop items */ done: 'merry christmas' },
};

const fmt = new Intl.NumberFormat(SHOP.locale, { style: 'currency', currency: SHOP.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 });
const fmt2 = new Intl.NumberFormat(SHOP.locale, { style: 'currency', currency: SHOP.currency, minimumFractionDigits: 2 });
export const money = (n) => (Number.isInteger(Number(n)) ? fmt : fmt2).format(Number(n));
