export const add = (a, b) => a + b;

export const centsLabel = (value) => {
  const cents = Math.trunc(Number(value));
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
};

export const sumLabel = (cents) =>
  centsLabel(cents.reduce((total, value) => total + Number(value), 0));
