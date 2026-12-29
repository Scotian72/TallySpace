import RNG from './RNG.js';
import { FACTIONS, FACTION_IDS, FACTION_RULES } from '../data/factions.js';
import { POLICY, SURVEY_FUND as R } from '../data/powerIndustry.js';
import { SURVEY_RULES } from '../data/surveyRoutes.js';
import { UNCHARTED, UNCHARTED_BY_REGION } from '../data/uncharted.js';
import { systemById } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { reserveBalance } from './CashPlan.js';
import { standingWith } from './Factions.js';
import { distressed } from './RivalSettlement.js';

export const newScouts=()=>({next:R.start,flight:null,reports:{},failures:0});
const visible=(s,r)=>chartKnown(s,systemById[r.staging].region);
const eligible=(s,r)=>visible(s,r) && !s.uncharted.regions[r.id].charted;
const valid=(v,max)=>Number.isSafeInteger(v) && v>=0 && v<=max;
const regionOf=port=>UNCHARTED_BY_REGION[systemById[port].region];
const label=id=>FACTIONS[id].label;
const rival=(r,port)=>r.rivals[Object.keys(r.sites).indexOf(port)%r.rivals.length];
const seeded=(s,day)=>new RNG((s.rng.seed^Math.imul(day,0x4973bc57))>>>0);

// Only a completed expedition can establish a public filing in a region
// the player has never visited. Never turn that record into a player visit.
export function loadScouts(s,raw){
  const book=newScouts();
  if(!raw)return book;
  if(valid(raw.next,s.day+R.interval))book.next=Math.max(R.start,raw.next);
  if(valid(raw.failures,s.day))book.failures=raw.failures;
  const validTrip=(r,t)=>t && Object.hasOwn(r.sites,t.port) && visible(s,r) &&
    FACTION_IDS.includes(t.id) && chartKnown(s,FACTIONS[t.id].contactRegion) &&
    valid(t.sent,s.day) && t.sent>=R.start && (t.sent-1)%POLICY.period===0;
  for(const r of UNCHARTED){
    const t=raw.reports?.[r.id];
    if(validTrip(r,t) && t.sent+R.transit<=s.day)
      book.reports[r.id]={id:t.id,port:t.port,sent:t.sent,sold:t.sold===true};
    const f=raw.flight;
    if(!book.reports[r.id] && validTrip(r,f) && f.sent+R.transit>s.day)
      book.flight={id:f.id,port:f.port,sent:f.sent};
  }
  return book;
}

export function publicRace(t){
  return {rival:rival(regionOf(t.port),t.port),due:t.sent+R.transit+R.filing,claimed:false};
}

// One funded expedition at a time. The survey vessel is unavailable for
// commercial contracts and supply duty until its third monthly review.
export function scoutRound(s,freeShips,pay,report){
  const book=s.outposts.scouts;
  const f=book.flight;
  if(f){
    if(s.day<f.sent+R.transit)return;
    book.flight=null;
    const r=regionOf(f.port),a=s.powers.accounts[f.id];
    const lost=seeded(s,f.sent+1).int(1,100)<=Math.round(r.threat/4);
    if(!a.ships || a.claims || lost){
      book.failures++;
      book.next=s.day+R.retry;
      report(s,label(f.id)+' called off the '+r.name+' survey. No bearing recovered.',true);
      return;
    }
    book.next=s.day+R.interval;
    if(!eligible(s,r) || s.outposts.races[f.port]){
      report(s,'Your crews reached '+r.name+' before '+label(f.id)+'. Local filing dates stand.',true);
      return;
    }
    book.reports[r.id]={...f,sold:false};
    const race=s.outposts.races[f.port]=publicRace(f);
    report(s,label(f.id)+' surveyed '+systemById[f.port].name+'. '+race.rival+' files on day '+race.due+'. See Factions for a survey fix.',true);
    return;
  }
  if(s.day<book.next)return;
  const regions=UNCHARTED.filter(r=>eligible(s,r) && !book.reports[r.id]);
  if(!regions.length)return;
  const bidders=FACTION_IDS.filter(id=>{
    const a=s.powers.accounts[id];
    return chartKnown(s,FACTIONS[id].contactRegion) && freeShips(id)>=3 && a.offices &&
      !a.claims && a.lastNet>0 && !distressed(a.settlement) && !a.outlying.some(distressed) && !a.strain && a.stock>=R.stock+12 &&
      a.cash>=POLICY.floor+R.cost+90000;
  });
  if(!bidders.length)return;
  const roll=seeded(s,s.day),id=roll.pick(bidders),r=roll.pick(regions),a=s.powers.accounts[id];
  const port=roll.pick(Object.keys(r.sites));
  if(!pay(a,R.cost))return;
  a.stock-=R.stock;
  book.flight={id,port,sent:s.day};
  a.decision='Sent a survey vessel to '+r.name;
  report(s,label(id)+' launched for '+r.name+' via '+systemById[r.staging].short+'. Report due day '+(s.day+R.transit)+'.',true);
}

export function scoutView(s){
  const {flight,reports,failures}=s.outposts.scouts;
  const active=flight?{...flight,region:regionOf(flight.port),due:flight.sent+R.transit}:null;
  const rows=Object.values(reports).map(t=>{
    const r=regionOf(t.port),race=s.outposts.races[t.port];
    const record=s.surveyCharts.records[r.crossing],fixes=record?.fixes??[];
    const site=r.bearing.sites.find(p=>!fixes.some(f=>f.site===p));
    const price=s.powers.pact?.id===t.id?R.allied:R.price;
    const offer=!t.sold && !record?.filed && site && fixes.length<SURVEY_RULES.fixesRequired;
    const blocker=standingWith(s,t.id)<FACTION_RULES.hostileBelow?'Resolve hostilities first.'
      :s.company.cash-price<reserveBalance(s) || s.getWageArrears().total?'Protect cash reserves and outstanding pay.':null;
    return {...t,region:r,race,held:!!s.outposts.projects[t.port],price,offer,blocker,site,
      fixes:fixes.length,filed:!!record?.filed,receipt:[t.sent,site,price].join('-')};
  }).sort((a,b)=>b.sent-a.sent);
  return {active,rows,failures};
}

export function buyFix(s,id,port,receipt,invoice){
  const q=scoutView(s).rows.find(t=>t.port===port && t.id===id);
  if(!q?.offer || q.receipt!==receipt)return s.say('That survey quote has changed.',false);
  if(q.blocker)return s.say(q.blocker,false);
  const r=q.region;
  const record=s.surveyCharts.records[r.crossing]??={fixes:[],filed:null};
  record.fixes.push({site:q.site,day:s.day,observer:label(id),ship:rival(r,port)});
  s.outposts.scouts.reports[r.id].sold=true;
  s.company.cash-=q.price;
  s.trackFinance({otherExpense:q.price});
  invoice(s.powers.accounts[id],q.price);
  return s.say(r.bearing.name+' · '+record.fixes.length+' of '+SURVEY_RULES.fixesRequired+' fixes. File at '+systemById[r.staging].short+' before jumping.');
}
