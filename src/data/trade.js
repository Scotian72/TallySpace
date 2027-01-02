// Trade goods (v3.4). Every station makes some things and needs others.
// Buy where a thing is made, sell where it's needed, and watch the prices:
// they drift, and they move when you buy or sell a lot at once.
import { FRONTIER_STATIONS } from './frontierChart.js';

export const GOODS = {
  food: { name: 'Grain and protein', short: 'Food', base: 40, blurb: 'Farm output: grain, algae protein, preserved stock.' },
  water: { name: 'Water ice', short: 'Water', base: 26, blurb: 'Cut from moons and belts. Heavy, cheap, and everyone needs it.' },
  ore: { name: 'Iron and nickel ore', short: 'Ore', base: 34, blurb: 'Raw rock from the belts, bound for a refinery.' },
  metals: { name: 'Refined metals', short: 'Metals', base: 92, blurb: 'Plate, bar and wire from the refineries.' },
  parts: { name: 'Machine parts', short: 'Parts', base: 140, blurb: 'Pumps, seals, boards and bearings. The frontier always needs more.' },
  medicine: { name: 'Medical supplies', short: 'Medicine', base: 210, blurb: 'Drugs, dressings and diagnostics. Light, valuable, and life or death out past the Patrol.' },
  luxuries: { name: 'Luxury goods', short: 'Luxuries', base: 290, blurb: 'Wine, cloth, music, real coffee. Sold where people have money.' },
  salvage: { name: 'Salvaged tech', short: 'Salvage', base: 120, blurb: 'Pulled out of wrecks: drives, processors, the odd mystery box.' },
  arms: { name: 'Unlicensed arms', short: 'Arms', base: 380, illegal: true, blurb: 'Guns without papers. Only traded where the Patrol is thin, and confiscated where it isn\'t.' }
};

export const GOOD_IDS = Object.keys(GOODS);

// What each station makes (cheap, plenty) and needs (dear, scarce).
export const STATION_TRADE = {
  'new-canaan': { makes: ['medicine', 'parts', 'luxuries'], needs: ['food', 'metals', 'water'] },
  'kejik-gate': { makes: ['luxuries'], needs: ['food', 'medicine', 'salvage'] },
  'arclight-yard': { makes: ['parts'], needs: ['metals', 'ore', 'salvage'] },
  'hollow-drift': { makes: ['water', 'ore', 'salvage'], needs: ['food', 'parts', 'medicine', 'arms'] },
  'vesta-ring': { makes: ['food'], needs: ['parts', 'water', 'medicine'] },
  'blackline-expanse': { makes: ['salvage', 'ore', 'arms'], needs: ['food', 'water', 'parts', 'medicine'] },
  'lantern-gate': { makes: ['luxuries'], needs: ['food', 'medicine'] },
  'halvorsen-deep': { makes: ['metals', 'parts'], needs: ['ore', 'food', 'luxuries'] },
  'saltmarsh': { makes: ['food', 'water'], needs: ['medicine', 'parts'] },
  'copperhead': { makes: ['metals'], needs: ['ore', 'food', 'parts'] },
  'pale-reef': { makes: ['salvage'], needs: ['food', 'water', 'medicine', 'arms'] },
  'wrens-edge': { makes: ['ore', 'arms'], needs: ['food', 'medicine', 'parts', 'water'] },
  ...Object.fromEntries(FRONTIER_STATIONS.map(({ id, market }) => [id, market]))
};

export const TRADE_RULES = {
  makesMult: 0.82,
  needsMult: 1.24,
  spread: 0.1,             // you sell for this much less than you'd buy for
  stockTarget: 200,        // units a market likes to hold
  stockMakes: 320,
  stockNeeds: 90,
  stockImpact: 0.3,        // a market at zero stock is this much dearer, at double stock this much cheaper
  restockRate: 0.06,       // stock moves this share toward normal each day
  driftStep: 0.025,
  driftMax: 0.22,
  driftRevert: 0.06,
  illegalMaxSecurity: 40,  // arms only change hands where security is this low or lower
  customsMinSecurity: 70,  // and get searched for where it's this high or higher
  customsChance: 0.3,
  customsFineShare: 0.5,
  customsHeat: 15,
  freightNeedsFree: 0.4,   // cargo jobs need this share of the hold empty
  boomMult: 1.2,
  oreStrikeMult: 0.6,
  intelDays: 60,
  convoyBuys: 0.95,        // a convoy pays this share of the base price for your cargo
  convoySells: 0.85,       // and sells its own at this share
  convoyLot: 40,
  raiderTake: 0.35         // share of the hold raiders take from a beaten ship
};
