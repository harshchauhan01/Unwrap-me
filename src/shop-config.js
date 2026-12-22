// The words and the currency of the little shop ("want to explore more?"). The items themselves are added per
// person in the admin panel.
export const SHOP = {
  currency: 'INR', // e.g. 'USD', 'EUR'
  locale: 'en-IN',
  button: 'want to explore more? ♡',
  // asked one after the other, each with its own entrance (add or remove questions as you like)
  sure: [
    { title: 'are you sure?', sub: 'there’s a little more to see…', yes: 'yes ♡', no: 'not yet' },
    { title: 'really sure?', sub: 'there’s no un-seeing it…', yes: 'yes, really', no: 'hmm, no' },
    { title: 'super duper sure?', sub: 'last chance to turn back ♡', yes: 'yes, show me!', no: 'take me back' },
  ],
  // then the message (written per person in the admin panel; this one is used if it's empty)
  message: { text: 'okay, you asked for it!\n\neverything in here was picked with you in mind. take whatever makes you smile.', ask: 'do you want to proceed?', yes: 'proceed ♡', no: 'maybe later' },
  shop: { title: 'pick what you like', sub: 'all of this was chosen for you ♡' },
  cart: { title: 'your cart', empty: 'nothing in here yet' },
  suggest: { ask: 'want something else? suggest it ♡', hint: 'anything you’d love that isn’t here…', bill: 'and you wished for' },
  address: { title: 'where to?', sub: 'only whoever made you this will see your address' },
  bill: { title: 'your bill', /* "paid by" is set in the admin panel, Shop items */ done: 'done ♡' },
};

const fmt = new Intl.NumberFormat(SHOP.locale, { style: 'currency', currency: SHOP.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 });
const fmt2 = new Intl.NumberFormat(SHOP.locale, { style: 'currency', currency: SHOP.currency, minimumFractionDigits: 2 });
export const money = (n) => (Number.isInteger(Number(n)) ? fmt : fmt2).format(Number(n));
