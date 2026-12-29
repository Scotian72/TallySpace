import { adjudicate } from './SettlementBids.js';
import { POLICY as R, CONCESSION as C } from '../data/powerIndustry.js';
import { FACTIONS } from '../data/factions.js';
import { systemById } from '../data/systems.js';
import { bidScore, distressed, readSettlement, runSettlement } from './RivalSettlement.js';

export const maxTowns=3;
// Keep the oldest surviving concession in the original save slot.
export const towns=a=>a.settlement?[a.settlement,...(a.outlying??[])]:[];
export function assignTowns(a,list){
  a.settlement=list[0]??null;
  a.outlying=list.slice(1);
  a.peak=Math.max(a.peak??0,list.length);
  if(list.length<2)a.strain=0;
}
const title=id=>FACTIONS[id].label;
const name=p=>systemById[p].short;
const age=(s,c)=>s.day-Math.max(c.filed,c.transferred||0);
export const wagesDue=a=>towns(a).reduce((n,c)=>n+c.arrears+c.staff*C.wage+C.upkeep,0);

// The convoy pool is split, not copied. The oldest town gets first call on
// the last working hull, leaving exposed satellites dependent on relief.
export function convoyShare(ships,count,index){
  return Math.floor(ships/count)+Number(index<ships%count);
}

export function reviewTowns(s,id,a,ships,cut,pay,invoice,report){
  const holdings=towns(a);
  const live=holdings.filter(c=>s.day>=c.filed+R.settlementDays);
  if(!live.length)return;
  const lost=new Set();
  for(const [i,c] of live.entries()){
    const opening=!c.people;
    const reason=runSettlement(s,id,a,pay,invoice,convoyShare(ships,live.length,i),c,cut);
    if(c.missing.length)a.shortMonths++;
    if(reason){
      a.failures++;
      a.retry=s.day+R.period*C.cooling;
      a.claims+=c.arrears;
      lost.add(c);
      report(s,title(id)+' abandoned '+name(c.port)+' after '+reason+'.',true);
    }else if(opening){
      a.openings++;
      report(s,title(id)+' opened a settlement at '+name(c.port)+'.',true);
    }
  }
  if(lost.size)assignTowns(a,holdings.filter(c=>!lost.has(c)));
}

export function updateStrain(a,available,payroll){
  const n=towns(a).length;
  const tight=available<2*n-1 || a.cash<R.floor+2*(payroll+wagesDue(a));
  a.strain=n<2?0:tight?Math.min(6,a.strain+1):Math.max(0,a.strain-1);
}

// Under strain only the youngest holding goes up for review. A neighbouring
// power can also take on a long-running humanitarian emergency.
export function exposed(a,c){
  if(!c.people || !a.outlying.length)return false;
  return c.hardship>=3 || (a.strain>=3 && a.outlying.at(-1)===c);
}

function candidates(s,ids,port,ships){
  return ids.flatMap(id=>{
    const a=s.powers.accounts[id],held=towns(a),n=held.length;
    if(n>=maxTowns || a.claims || s.day<a.retry || ships(id)<2+n*2 || a.offices<Math.min(3,n+1)
      || a.cash<R.outlay+R.floor+40000+85000*n || a.stock<24+6*n || a.lastNet<=0
      || a.strain || held.some(c=>!c.people || distressed(c) || c.hardship || age(s,c)<R.period*9))return [];
    const local=held.some(c=>systemById[c.port].region===systemById[port].region);
    return [{id,a,held,score:bidScore(s,id,port)-6*n+(local?3:0)}];
  }).sort((a,b)=>b.score-a.score);
}

function invest(winner){
  const {a}=winner;
  a.cash-=R.outlay;
  a.spending+=R.outlay;
  a.stock-=24;
}

// Registry rights belong to the original filing firm. Only the operating
// concession changes hands. Never put a player's own project in the pool.
export function territoryRound(s,ids,ships,report){
  const accounts=s.powers.accounts;
  const owners=new Map(Object.entries(accounts).flatMap(([id,a])=>towns(a).map(c=>[c.port,{id,a,c}])));
  const sites=Object.keys(s.outposts.races).filter(p=>s.outposts.races[p].claimed && !s.outposts.projects[p] && s.powers.concession?.town.port!==p)
    .sort((x,y)=>s.outposts.races[x].due-s.outposts.races[y].due || (x<y?-1:x>y?1:0));
  const pending=s.powers.offer;
  const due=[];
  for(const port of sites){
    const old=owners.get(port);
    if(!old)continue;
    const c=old.c;
    if(!ids.includes(old.id) || !exposed(old.a,c) || age(s,c)<6*R.period){
      c.review=0;
      continue;
    }
    if(!c.review){
      c.review=s.day+R.period;
      report(s,name(port)+' under review. Submit a concession bid by day '+(c.review-1)+'.',true);
    }else if(c.review<=s.day){
      c.review=s.day; // Close all expiring tenders even when only one can transfer.
      if(port===pending?.port)due.unshift(port);
      else due.push(port);
    }
  }
  if(pending && !due.includes(pending.port))adjudicate(s,null,null,report);
  let awarded=false;
  for(const port of due){
    const old=owners.get(port);
    const [winner]=candidates(s,ids.filter(id=>id!==old.id),port,ships);
    const player=port===pending?.port && adjudicate(s,old,winner,report);
    old.c.review=0;
    if(awarded || (!winner && !player))continue;
    awarded=true;
    if(!player)invest(winner);
    const {a,c}=old;
    const reason=c.hardship>=3?'a supply and staffing crisis':'overextension';
    a.claims+=c.arrears;
    c.arrears=0;
    a.lost++;
    a.retry=s.day+R.period*C.cooling;
    assignTowns(a,towns(a).filter(t=>t!==c));
    a.strain=0;
    // Residents, shortages, staff and stores survive the handover.
    c.transferred=s.day;
    a.decision='Lost '+name(port)+' after '+reason;
    if(player)continue;
    winner.a.takeovers++;
    assignTowns(winner.a,[...winner.held,c]);
    winner.a.decision='Took over '+name(port);
    report(s,title(winner.id)+' took over '+name(port)+' from '+title(old.id)+' after '+reason+'. '+c.people+' residents remain.',true);
  }
  if(awarded)return;
  const port=sites.find(p=>!owners.has(p));
  if(!port)return;
  const [winner]=candidates(s,ids,port,ships);
  if(!winner)return;
  invest(winner);
  const {id,a,held}=winner;
  assignTowns(a,[...held,readSettlement({port,filed:s.day,people:0})]);
  a.decision='Financing a settlement at '+name(port);
  report(s,title(id)+' financed '+s.outposts.races[port].rival+' at '+name(port)+'. First settlers expected day '+(s.day+R.settlementDays)+'.',true);
}
