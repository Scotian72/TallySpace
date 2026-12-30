import { SCREEN } from '../data/fieldOps.js';
import { BREAKUP_HULL } from './BattleLoss.js';

export function escortState(raw={}){
  const stat=(key,limit)=>Number.isInteger(raw[key])&&raw[key]>=0&&raw[key]<=limit?raw[key]:limit;
  return {enemyHull:stat('enemyHull',SCREEN.hull),enemyDrive:stat('enemyDrive',SCREEN.drive),
    enemyGuns:stat('enemyGuns',SCREEN.guns),shots:stat('shots',SCREEN.shots),
    yielded:raw.yielded===true};
}
export const covering=c=>!!c.escort&&!c.escort.yielded&&c.escort.enemyHull>12&&
  c.escort.enemyDrive>SCREEN.stop&&c.escort.enemyGuns>0;
export const aimEscort=c=>covering(c)&&(c.aim==='escort'||c.stopped);
export function aim(s,key){
  const c=s.pendingCombat;
  if(!c?.raid||c.boarding||!covering(c)||!['escort','transport'].includes(key)||c.stopped)
    return s.say('No second target available.',false);
  c.aim=key;c.control='manual';
  return s.say(key==='escort'?'Firing solution on the escort.':'Firing solution on the transport.');
}
export function escortOrders(c){
  if(!covering(c))return 'clear';
  if(c.stopped)return 'counterattack';
  if(c.escort.enemyHull<30)return 'withdraw';
  return c.round%2?'screen':'attack';
}

// An escort can be disarmed or driven off without damaging the prize.
// Its volley is independent of the transport's guns and surrender.
export function escortRound(s,c,plan,me,tactic,lines,exchange){
  const e=c.escort;
  if(!e||!covering(c))return;
  const order=escortOrders(c);
  if(order==='withdraw'){
    e.yielded=true;
    lines.push('The damaged escort disengages.');
    return;
  }
  const target=plan.guard??plan.target;
  const ship=target.view.ship;
  const guided=e.shots>0&&order!=='screen';
  if(guided)e.shots--;
  const defence=guided&&tactic==='decoy'?36:tactic==='evade'?20:tactic==='drone-screen'?15:0;
  const odds=Math.max(10,Math.min(87,Math.round((guided?67:52)-me.pilot*.18-
    (guided&&me.jamming?15:0)-defence-me.wingCover)));
  const shot=guided?'missile':'burst';
  if(s.rng.int(1,100)>odds){
    lines.push('Escort '+shot+' missed '+ship.name+'.');
    return;
  }
  const damage=Math.max(1,Math.round(e.enemyGuns*(guided ? .48 : .28)*(1-me.armour/150)*me.damageMult));
  const lost=ship.applyDamage(ship.integrity-damage<=BREAKUP_HULL?ship.integrity:damage);
  exchange.ship=ship;
  exchange.received=lost;
  exchange.incoming=true;
  lines.push('Escort '+shot+' hit '+ship.name+' · hull −'+lost+'.');
}
