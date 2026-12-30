import { ARTICLES, TERMS } from '../data/partnership.js';
import { DIFFICULTIES } from '../data/rules.js';
import { FORGE } from '../data/forge.js';
import { formatTallies as money } from '../currency.js';
import { tradeInValue } from './ShipBuilder.js';
import { financeIntoLoan, releaseShipAssignments } from './Fleet.js';
import { amortizedWeeklyPayment } from './Loan.js';
import { capital } from './Forge.js';
import { identifyCrew } from './CrewRelations.js';
import { careerAge } from './Campaign.js';
import { wingPostingBlocker } from './CarrierWing.js';
import { impoundBlocker, inDefault } from './DebtRecovery.js';
import { disputedFlight } from './ShipRecovery.js';
import { settle } from './Legacies.js';
import { recordPosting } from './CrewCareer.js';
import { hashString } from './Appearance.js';
import { recordSplit, divisionPayroll, corporateDeal, rollCall, titleBlock } from './Division.js';
import { appraisal, credit, expense, distribute, keyOf, leaders, pct, review, staff, bounded, payout as payoutAvailable, log, allegiance } from './Equity.js';

const dock=s=>!s.ship.travelPlan&&!s.currentSystem.wild&&!s.comeback.ashore;
const fail=(s,m)=>s.say(m,false);
const ok=(s,m)=>{log(s,m);return {ok:true,message:s.lastMessage=m};};
const live=s=>s.board.stake>0&&!!leaders(s)[1]?.isPartner;
const minimum=5000;
const fixed=n=>Math.max(minimum,n);
export const basis=s=>fixed(appraisal(s).claim);
export function proposal(s,mode,ids=[],discount=0){
  if(!Object.hasOwn(TERMS,mode)||!Array.isArray(ids)||!ids.every(id=>typeof id==='string')||
     new Set(ids).size!==ids.length||![0,5,15].includes(discount))return null;
  const b=s.board,heads=leaders(s),[you,p]=heads;
  if(!b.stake||!p?.isPartner||!you)return null;
  const split=mode==='split'||mode==='walk',force=mode==='force';
  if((split&&!ids.length)||(!split&&ids.length))return null;
  const ships=s.fleet.filter(e=>ids.includes(e.id));
  if(ships.length!==ids.length)return null;
  const a=appraisal(s),stake=mode==='partial'?Math.min(10,b.stake-1):b.stake;
  const share=mode==='partial'?Math.ceil(fixed(a.claim)*stake/b.stake):fixed(a.claim);
  const assets=ships.reduce((n,e)=>n+tradeInValue(e.ship,s.day),0);
  const goodwill=mode==='cash'?3500:0;
  const concession=force?b.award:discount;
  const price=mode==='silent'?0:Math.ceil(share*(100-concession)/100)+goodwill;
  const remaining=price-assets;
  const deferred=mode==='bank'?pct(remaining,75):mode==='note'?pct(remaining,70):0;
  const cash=remaining-deferred;
  const weekly=mode==='bank'?amortizedWeeklyPayment(Math.ceil(s.loan.balance)+deferred,DIFFICULTIES[s.difficulty].apr):
    mode==='note'?Math.ceil(deferred*1.08/26):0;
  const people=['partial','silent'].includes(mode)?[]:rollCall(s,ships,heads,force);
  if(force)for(const t of people)if(t.row.id!=='flagship'&&canRun(s,t.row))t.choice='stay';
  const aboard=s.company.crew.includes(p);
  const partnerShip=ships.find(e=>e.crew.includes(p));
  const vacancies=s.ship.maxCrew-s.company.crew.length+Number(aboard)+people.filter(t=>t.row.id==='flagship'&&t.choice!=='stay').length;
  const moved=people.filter(t=>t.choice==='transfer').length;
  const continuing=mode==='partial'||mode==='silent';
  const left=continuing?s.company.crew.length:s.company.crew.length-Number(aboard)+moved-people.filter(t=>t.row.id==='flagship'&&t.choice!=='stay').length;
  const going=people.filter(t=>t.choice==='follow').length;
  const {pay,relief,appointments}=divisionPayroll(s,ships,people);
  const short=[];
  const departing=new Set(people.filter(t=>t.choice!=='stay').map(t=>t.c));
  const roster=s.company.crew.filter(c=>(continuing||c!==p)&&!departing.has(c)).concat(people.filter(t=>t.choice==='transfer').map(t=>t.c));
  let payroll=roster.reduce((sum,c)=>sum+s.crewDailyPay(c),0)+(continuing?ARTICLES[b.pact].salary:0);
  for(const row of staff(s)){
    if(ships.includes(row))continue;
    const retained=row.id==='flagship'?roster:row.crew.filter(c=>!departing.has(c));
    const need=row.ship.minCrew-retained.filter(c=>c.isFit).length;
    if(need>0)short.push(row.ship.name+' needs '+need+' more fit crew '+(need===1?'member':'members'));
    if(row.id!=='flagship')payroll+=retained.reduce((sum,c)=>sum+s.crewDailyPay(c,row),0);
  }
  const reason=ships.map(e=>titleBlock(s,e,false,p)??(s.taskFleetFor(e.id)?'Remove the ship from its formation first.':null)).find(Boolean);
  const authority=b.stake>50;
  const overleveraged=s.loan.balance>Math.max(0,a.hulls-assets)*.65;
  const blocker=!dock(s)||(!aboard&&!partnerShip)||p===s.ship.captain?'Meet at port with the partner off flagship command or include their ship in a division.':
    wingPostingBlocker(s.ship,p.name)??impoundBlocker(s,'flagship',s.ship)??
    (s.ship.activeContract?'Complete the active contract first.':
    s.getWageArrears().total||b.salaryDue?'Settle wages before dividing the company.':
    inDefault(s)?'The Forge has frozen ownership transfers during default.':
    b.filing?'Await the registry ruling.':
    mode==='partial'&&b.stake<=10?'Settle the remaining stake in full.':
    mode==='silent'&&b.silent?'Already a silent investor.':
    force&&authority&&!b.settled?'A majority owner can only be removed after arbitration.':
    mode==='walk'&&(s.companyHq.active||s.development.filed||Object.keys(s.outposts.projects).length||
      s.forge.firms.some(f=>!f.closed&&f.share)||s.loan.balance||s.comeback.lease||s.shipOrder)?
      'Settle the loan, lease, projects and investment stakes before leaving with the flagship.':
    mode==='walk'&&ships.length!==s.fleet.length?'Include every secondary hull when selling your interest.':
    reason??(split&&(!s.hasShipyard(s.ship.location)||s.forge.firms.filter(f=>!f.closed).length>=FORGE.maxOperators)?
      'Need an operating yard and an open Forge licence.':
    split&&1+going>ships.reduce((sum,e)=>sum+e.ship.maxCrew,0)?'More followers than bunks. Retain some crew or include another ship.':
    split&&overleveraged?'The Forge refuses to release collateral. Keep 35% equity in the remaining hulls.':
    split&&cash<FORGE.reserve?'Transfer fewer assets or raise cash. The new company needs '+money(FORGE.reserve)+' to operate.':
    split&&ships.every(e=>e.ship.cargoCapacity<10)?'Include a hull with freight capacity for ten units.':
    moved>vacancies?'Free '+(moved-vacancies)+' more flagship bunks for crew staying with you.':
    mode==='bank'&&(s.loan.strikes||s.loan.deferral||deferred>capital(s)||s.loan.balance+deferred>a.hulls*.65)?
      'Financing declined. Check strikes, outstanding deferrals, Forge capital and collateral.':
    cash>s.company.cash?'Raise '+money(cash-s.company.cash)+' or propose different terms.':null));
  const consent=mode==='silent'?b.pressure<55&&p.loyalty>=45:
    force||discount===0||discount===5&&p.loyalty>=70&&b.pressure<40||
    discount===15&&p.loyalty>=95&&s.legacy.score>5&&b.pressure<15;
  const token=String(hashString(JSON.stringify([s.day,b.stake,b.pressure,mode,ids,discount,cash,weekly,price,a.net,
    payroll,pay,short,people.map(t=>[keyOf(t.c),t.c.name,t.choice]),consent,b.refusals])));
  return {mode,ids,discount,price,assets,ships,weekly,cash,deferred,left,going,people,blocker,consent,token,stake,payroll,short,pay,relief,appointments};
}

function sign(s,q){
  const b=s.board,[you,p]=leaders(s);
  if(q.blocker)return fail(s,q.blocker);
  if(!q.consent){
    b.refusals++;b.pressure=bounded(b.pressure+12);
    b.deal=null;
    const counter=proposal(s,q.mode==='silent'?'partial':q.mode,q.ids,0);
    if(counter)b.deal={mode:counter.mode,ids:q.ids,discount:0,token:counter.token};
    return ok(s,p.name+' rejected the offer. Review the counterproposal before signing.');
  }
  b.deal=null;
  b.petition=null;
  if(q.mode==='silent'){
    b.silent=true;b.pressure=0;b.veto=0;
    return ok(s,p.name+' stepped back from company votes and retains '+b.stake+'% dividend rights.');
  }
  if(q.mode==='partial'){
    expense(s,q.cash);credit(p,q.cash);b.paid+=q.cash;b.stake-=q.stake;if(b.stake<50)b.veto=0;
    return ok(s,'Paid '+money(q.cash)+'. You now own '+(100-b.stake)+'%.');
  }
  b.paid+=q.cash+q.assets+(q.mode==='bank'?q.deferred:0);
  if(q.mode==='bank')financeIntoLoan(s,q.deferred);
  if(q.mode==='note')b.note={balance:Math.ceil(q.deferred*1.08),weekly:q.weekly,next:s.day+7,missed:0};
  const force=q.mode==='force';
  if(force)warnCaptains(s);
  expense(s,q.cash);
  b.stake=0;b.silent=false;b.veto=0;
  delete p.isPartner;
  p.archetype=p.archetype.replace(/^Best friend · /,'');
  const origin=staff(s).find(row=>row.crew.includes(p));
  origin.crew.splice(origin.crew.indexOf(p),1);
  releaseShipAssignments(origin.ship,origin.crew,p);
  if(origin.ship.captain===p)origin.ship.captain=null;
  origin.ship.crewCount=origin.crew.length;
  s.recordCrewDeparture(p,origin.ship,'released');
  if(s.flagshipDeputy===p.personnelId)s.flagshipDeputy=null;
  p.wage=p.baseWage=180+10*p.level;
  const r=s.crewDepartures.cases.find(row=>row.person===p);
  r.willing=!force;
  if(!q.ships.length)credit(p,q.cash+(q.mode==='bank'?q.deferred:0));
  const text=TERMS[q.mode]+' · '+money(q.cash)+' cash, '+money(q.assets)+' hulls, '+money(q.deferred)+' financed.';
  settle(s,p,force?'cut':'bought',force?-60:5,text);
  recordPosting(s,p,s.ship,text);
  recordSplit(s,q,p,r);
  b.settled=s.day;
  const leavers=q.people.filter(t=>t.choice==='resign'||t.choice==='follow').map(t=>t.c.name);
  if(leavers.length)log(s,'Left the payroll · '+leavers.join(', '));
  return ok(s,text+' '+q.left+' aboard '+s.ship.name+'.');
}

// A hostile captain must have an available ship, support aboard and a full
// warning period. Recheck the actual roster before opening a recovery case.
function canRun(s,e){
  const c=e.ship.captain;
  if(!c||!c.isFit||c.isPartner||titleBlock(s,e,true)||s.taskFleetFor(e.id)||e.ship.minCrew>e.crew.length)return false;
  const heads=leaders(s);
  const backs=person=>{
    const a=allegiance(s,person,e,heads);
    return !a.retained&&!a.signed&&person.isFit&&a.partner>a.management&&a.company<60;
  };
  return backs(c)&&e.crew.filter(backs).length>=e.ship.minCrew;
}
function warnCaptains(s){
  for(const e of s.fleet)if(canRun(s,e)&&!s.board.threats.some(t=>t.ship===e.id)){
    s.board.threats.push({ship:e.id,captain:identifyCrew(s,e.ship.captain),until:s.day+7});
    log(s,e.ship.captain.name+' is organizing a walkout aboard '+e.ship.name+'. Secure the title or replace command within seven days.');
  }
}

function succession(s,key){
  const c=s.company.crew.find(p=>keyOf(p)===key);
  if(!c||c.isFounder||c.isPartner||c.robot||!c.isFit||c.outsideOffer||c.retirementDay||c.wageArrears||
    wingPostingBlocker(s.ship,c.name)||careerAge(s,c).age<18)return fail(s,'Choose a fit adult employee aboard the flagship.');
  const id=identifyCrew(s,c);
  if(s.board.heir!==id){
    s.board.heir=id;
    return ok(s,c.name+' is named in the succession register. They still need to be aboard at handover.');
  }
  return fail(s,'Already named. Use the handover action to retire.');
}

function handover(s,key){
  const b=s.board,old=s.founder;
  const next=s.company.crew.find(c=>c.personnelId===b.heir&&keyOf(c)===key);
  if(!dock(s)||!next||!old||s.board.filing||s.board.veto>s.day||s.ship.activeContract||s.day<366||s.company.crew.length<=2||
    next.isPartner||next.isFounder||next.robot||next.retirementDay||next.outsideOffer||next.wageArrears||!next.isFit||
    next.study||next.career?.course||next.loyalty<40||wingPostingBlocker(s.ship,next.name)||wingPostingBlocker(s.ship,old.name))
    return fail(s,'After a year, dock with your willing, fit successor and a spare hand. Finish outstanding work first.');
  const result=s.assignCaptain(s.company.crew.indexOf(next));
  if(!result.ok)return result;
  const inheritance=old.forgeAccount?.saved??0;
  if(inheritance){old.forgeAccount.saved=0;old.forgeAccount.used+=inheritance;credit(next,inheritance);}
  const style=old.commandStyle;
  delete old.isFounder;
  old.wage=old.baseWage=0;
  s.company.crew.splice(s.company.crew.indexOf(old),1);
  releaseShipAssignments(s.ship,s.company.crew,old);
  s.recordCrewDeparture(old,s.ship,'retired');
  next.isFounder=true;next.commandStyle=style;next.wage=next.baseWage=0;
  for(const k of ['employment','raiseAsk','request','objection','leavingAtPort','dismissAtBerth','retirementDay'])delete next[k];
  s.ship.crewCount=s.company.crew.length;
  b.heir=null;b.handovers++;
  s.reconcileCharacters();
  const detail=old.name+' retired. '+next.name+' inherited '+(100-b.stake)+'%, the flagship and '+money(inheritance)+' personal savings.';
  recordPosting(s,next,s.ship,detail);
  return ok(s,detail);
}

function payPartner(s){
  const b=s.board,p=leaders(s)[1];
  if(!p||!b.salaryDue||s.company.cash<b.salaryDue)return false;
  expense(s,b.salaryDue);credit(p,b.salaryDue);
  b.salaryPaid+=b.salaryDue;b.salaryDue=0;
  return true;
}
function dispute(s){
  const b=s.board;
  b.petition=null;b.pressure=bounded(b.pressure+15);
  b.truce=s.day+28;
  if(b.stake>=50)b.veto=s.day+28;
  log(s,b.stake>=50?'Deadlock. The partner blocked fleet acquisitions for 28 days.':'The board overruled your partner. Watch for a walkout.');
  if(b.stake>50){
    const p=leaders(s)[1];
    if(p&&s.company.crew.includes(p)&&p.isFit&&!s.ship.activeContract&&dock(s)){
      const result=s.assignCaptain(s.company.crew.indexOf(p));
      if(result.ok)log(s,p.name+' used the majority vote to assume command. Mediate or wait out the freeze.');
    }
    if(payoutAvailable(s))distribute(s);
  }
  warnCaptains(s);
}
export function daily(s){
  const b=s.board;
  if(!b)return;
  b.deal=null;
  for(const [id,day] of Object.entries(b.retained))if(day<s.day)delete b.retained[id];
  if(b.stake&&ARTICLES[b.pact].salary){
    b.salaryDue+=ARTICLES[b.pact].salary;
    if((s.day-1)%7===0&&!payPartner(s))log(s,'Co-founder pay overdue · '+money(b.salaryDue));
  }
  const n=b.note;
  if(n&&n.next<=s.day){
    const due=Math.min(n.weekly,n.balance);
    n.next=s.day+7;
    if(s.company.cash>=due){
      expense(s,due);credit(leaders(s)[1],due);n.balance-=due;b.paid+=due;n.missed=0;
      if(!n.balance){b.note=null;log(s,'Final partner instalment paid.');}
    }else if(++n.missed>=3){
      financeIntoLoan(s,Math.ceil(n.balance*1.15));credit(leaders(s)[1],n.balance);b.paid+=n.balance;
      b.note=null;
      log(s,'Forge paid the disputed note and added the outstanding balance plus 15% to secured debt.');
    }else log(s,'Settlement instalment missed. After three consecutive misses the Forge collects with a 15% penalty.');
  }
  if(b.filing&&s.day>=b.filing+14){
    b.award=b.issues.includes('losses')&&s.legacy.score>0?5:0;
    b.filing=0;b.settled=s.day;b.veto=0;b.truce=s.day+90;b.petition=null;
    log(s,'Registry ruling permits compulsory purchase at '+(100-b.award)+'% of the assessed claim.');
  }
  if(b.stake&&!b.silent&&!b.filing){
    if(s.day>=b.lastReview+28)review(s);
    if(b.petition&&s.day>b.petition.deadline)dispute(s);
  }
  b.threats=b.threats.filter(t=>{
    const e=s.getFleetShip(t.ship);
    if(!e||e.ship.captain?.personnelId!==t.captain)return false;
    if(s.day<t.until)return true;
    const escaped=canRun(s,e)&&disputedFlight(s,e);
    log(s,e.ship.name+(escaped?' defected. Open ship recovery to pursue the title.':' stayed under company control.'));
    return false;
  });
}
export function current(s){
  const d=s.board.deal;
  if(!d)return null;
  const q=proposal(s,d.mode,d.ids,d.discount);
  return q?.token===d.token?q:null;
}
export function quick(s,action,value){
  const q=proposal(s,action==='cut'?'force':'cash');
  return q&&q.cash===Number(value)?sign(s,q):fail(s,'Check the current settlement.');
}
export function action(s,op,value=''){
  const b=s.board,treasury=s.company.cash;
  if(op==='company')return corporateDeal(s,value);
  if(op==='will')return succession(s,value);
  if(op==='handover')return handover(s,value);
  if(op==='dividend')return distribute(s);
  if(op==='wages')return payPartner(s)?ok(s,'Partner salary paid.'):fail(s,'Check funds and accrued pay.');
  if(op==='reinvest'){
    const a=s.founder?.forgeAccount;
    if(!a?.saved||value!==String(a.saved))return fail(s,'Check your personal balance.');
    const cash=a.saved;
    a.saved=0;a.used+=cash;s.company.cash+=cash;
    return ok(s,'Contributed '+money(cash)+' from personal savings.');
  }
  if(op==='preview'){
    const [mode,d,ids]=value.split('|');
    const q=proposal(s,mode,ids?ids.split(','):[],Number(d));
    if(!q)return fail(s,'For division or departure, select the ships to transfer. Otherwise clear the hull selection.');
    b.deal={mode,discount:q.discount,ids:q.ids,token:q.token};
    return s.say('Review the settlement and crew choices before submitting.');
  }
  if(op==='sign'){
    const q=current(s);
    if(!q||value!==q.token)return fail(s,'The terms have changed. Preview again.');
    return sign(s,q);
  }
  if(op==='secure'){
    const t=b.threats.find(x=>x.ship===value);
    if(!t||treasury<2500)return fail(s,'Need a threatened hull and 2,500 GT.');
    expense(s,2500);b.threats.splice(b.threats.indexOf(t),1);
    return ok(s,'The registry locked the transfer. The captain stood down.');
  }
  if(op==='retain'&&(b.stake||b.threats.length)){
    for(const row of staff(s)){
      const c=row.crew.find(m=>keyOf(m)===value&&!m.isPartner&&!m.isFounder&&!m.robot);
      if(!c)continue;
      const a=allegiance(s,c,row);
      if(a.retained||treasury<a.price)return fail(s,'Check funds and existing retention agreements.');
      expense(s,a.price);credit(c,a.price);
      c.loyalty=bounded(c.loyalty+4);
      b.retained[identifyCrew(s,c)]=s.day+89;
      return ok(s,c.name+' agreed to stay through day '+b.retained[value]+'. Review the new terms.');
    }
  }
  if(live(s)&&!b.filing){
    if(op==='refuse'&&b.petition){dispute(s);return s.say(b.events[0].text);}
    if(op==='meet'&&(b.pressure||b.veto>s.day)&&treasury>=1500){
      expense(s,1500);b.petition=null;b.pressure=bounded(b.pressure-30);b.truce=s.day+90;b.veto=0;
      return ok(s,'Mediation secured 90 days without another vote.');
    }
    if(op==='arbitrate'&&!b.settled&&treasury>=4500){
      expense(s,4500);b.filing=s.day;
      return ok(s,'Registry hearing filed. Ownership frozen until day '+(s.day+14)+'.');
    }
  }
  return fail(s,'Check the proposal, available cash and the current roster.');
}
export function problems(s){
  const b=s.board;
  if(!b)return ['Missing ownership record'];
  const errors=[];
  if(!Number.isInteger(b.stake)||b.stake<0||b.stake>ARTICLES[b.pact].stake||b.stake&&['cut','bought'].includes(s.legacy.decision))errors.push('Invalid co-founder stake');
  if(b.note&&(b.note.balance<=0||b.note.weekly<=0||b.stake))errors.push('Invalid settlement note');
  const ids=new Set(s.fleet.map(e=>e.id));
  const workers=new Set();
  for(const f of s.forge.firms)if(!f.closed&&f.spin){
    for(const h of f.spin.hulls){
      if(ids.has(h.id))errors.push('Duplicate title '+h.id);
      ids.add(h.id);
    }
    for(const id of f.spin.workers){
      if(workers.has(id))errors.push('Duplicate payroll '+id);
      workers.add(id);
    }
  }
  return errors;
}
