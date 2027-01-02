// People in shared quarters. Pilots, specialists and officers retain named bunks.
export const COMPLEMENTS = {
  flight: { service: 42, deck: 10 },
  cruiser: { service: 64, deck: 12 },
  charter: { service: 104, deck: 8 },
  line: { service: 144, deck: 12 },
  carrier: { service: 216, deck: 24 }
};
export const WATCHES = {
  regular: { label: 'Regular watch', pay: 9, morale: 1 },
  relief: { label: 'Extra relief', pay: 12, morale: 4 },
  long: { label: 'Long rotations', pay: 7, morale: -3 }
};
export const MESS = { perLot: 36, days: 14, spares: 6, review: 21, autoLimit: 3000 };
