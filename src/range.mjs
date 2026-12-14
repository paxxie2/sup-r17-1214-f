import { closingBalance } from './math.mjs';

export function balanceRange(openingCents, events) {
  let minimum = openingCents;
  let maximum = openingCents;
  for (let i = 1; i <= events.length; i += 1) {
    const balance = closingBalance(openingCents, events.slice(0, i));
    if (balance < minimum) minimum = balance;
    if (balance > maximum) maximum = balance;
  }
  return { minimum, maximum };
}
