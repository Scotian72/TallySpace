// Buyer, loading berth, input, lot size, finished product, competing contractor.
// These buyers have their own books, independent of scheduled carrier lanes.
// Some customers produce the same goods as the loading port. In those
// cases offer a different local export that the loading port actually needs.
const coProduct={'glasswake-survey':'medicine','vigil-foundry':'parts','reed-clinic':'food','basalt-lease':'parts'};
export const SUPPLY_LINES = [
  ['arclight-refit','hollow-drift','salvage',12,'parts','vesta-farm'],
  ['vesta-farm','hollow-drift','water',22,'food','arclight-refit'],
  ['penny-aid','little-haven','medicine',8,'food','charter-escorts'],
  ['ember-works','tern-kilns','parts',12,'ore','windlass'],
  ['glasswake-survey','signal-steps','water',18,'salvage','glasswake-instruments'],
  ['wet-dock-trades','anchor-commons','metals',16,'parts','scaffold-materials'],
  ['line-three-recovery','lantern-vault','parts',10,'salvage','gauge-observatory'],
  ['vigil-foundry','tally-of-stone','ore',24,'metals','furnace-feed'],
  ['reed-clinic','prism-wells','water',18,'medicine','blue-escrow-freight'],
  ['basalt-lease','basalt-reaches-spine','water',20,'metals','ash-vane-cartage']
].map(([id,from,good,qty,output,rival])=>({id,from,good,qty,output,rival,returnGood:coProduct[id]??output}));
export const ACCORDS = Object.fromEntries(SUPPLY_LINES.map(line=>[line.id,line]));
export const TERMS = {period:14, duration:84, window:7, hearings:3, reserve:5000, defence:84, call:28, aid:1500};

// Each revision replaces the previous schedule. Never compound a raise.
export const SCHEDULES=[];
for(const rate of [0,10,20])for(const fuel of [false,true])for(const flex of [false,true]){
  const key='r'+rate+(fuel?'f':'')+(flex?'w':'');
  SCHEDULES.push({key,rate,fuel,window:flex?11:TERMS.window});
}
export const schedule=d=>SCHEDULES.find(p=>p.key===d?.plan)??SCHEDULES[0];
export const pickupThrough=d=>Math.min(d.until,d.open+schedule(d).window)-1;
