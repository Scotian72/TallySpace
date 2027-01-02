// Lines are built in order. Each draws its own material stock and labour.
export const SLIPS = [
  { label:'Main slip' },
  { label:'Assembly annex', days:32, cash:96000, metals:16, parts:10, staff:42 },
  { label:'Colony works', days:40, cash:72000, metals:12, parts:9, staff:42, residents:36 }
];

export const SHIP_SALES = {
  reserve:16000, weeks:52, missed:6, maturity:104, minimum:0.12,
  ceilings:{ local:230000, regional:390000, interregional:680000 },
  discount:0.06, repeatDays:5*365
};
