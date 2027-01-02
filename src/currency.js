export const CURRENCY_NAME = 'Galactic Tally';
export const CURRENCY_PLURAL = 'Galactic Tallies';
export const CURRENCY_CODE = 'GT';

const wholeNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

export function formatTallies(amount) {
  return `${wholeNumber.format(Math.round(amount) || 0)} ${CURRENCY_CODE}`;
}

export function formatSignedTallies(amount) {
  return `${amount >= 0 ? '+' : ''}${formatTallies(amount)}`;
}

// Old saves contain complete lines of dialogue and log entries.
export function updateSavedCurrency(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/\$(\d(?:[\d,.]*\d)?[kmb]?)/gi, `$1 ${CURRENCY_CODE}`)
    .replace(/\bevery credit\b/g, `every ${CURRENCY_NAME}`)
    .replace(/\benough credit for a week\b/g, `enough ${CURRENCY_PLURAL} for a week`);
}
