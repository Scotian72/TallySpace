import RNG from './RNG.js';
import { POLICY } from '../data/powerIndustry.js';

// One credit squeeze per four-year block. The seed and calendar are
// sufficient to restore it. Loading a save never redraws a forecast.
export function businessCycle(s,day=s.day){
  const round=Math.floor((day-1)/POLICY.period);
  const block=Math.floor(round/52);
  const roll=new RNG((s.rng.seed^Math.imul(block+1,0x6f25c8bd))>>>0);
  const start=block*52+roll.int(26,41);
  const end=start+roll.int(5,9);
  const depth=roll.int(16,28);
  const phase=round<start-2 || round>=end+2?'normal':round<start?'warning':round<end?'downturn':'recovery';
  const cut=phase==='downturn'?depth:phase==='recovery'?Math.ceil(depth/2):0;
  return {phase,depth,cut,start:start*POLICY.period+1,recovery:end*POLICY.period+1,clear:(end+2)*POLICY.period+1};
}

export function contractCut(cycle,type){
  if(['Freight','Passenger'].includes(type))return Math.ceil(cycle.cut/2);
  if(['Courier','Survey','Prospecting'].includes(type))return Math.ceil(cycle.cut/4);
  return 0;
}
