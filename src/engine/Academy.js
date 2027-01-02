import {activeBonuses} from '../data/communities.js';
import { TRAINING_PORTS } from '../data/crewCareer.js';
import { SUBJECTS, hash, score } from './Professions.js';
import { formatTallies as money } from '../currency.js';
import { recordOperations } from './OperatingAccounts.js';

export const FORMATS={
  campus:{name:'Campus',days:7,fee:1650},
  online:{name:'Online',days:14,fee:850}
};
const validKey=k=>Object.hasOwn(SUBJECTS,k);
const bounded=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max;

export function restore(c,day){
  const t=c.study;
  delete c.study;
  if(t && !c.career?.course && validKey(t.key) && Object.hasOwn(FORMATS,t.mode)
    && (t.mode==='online'||Object.hasOwn(TRAINING_PORTS,t.port)) && typeof t.hard==='boolean'
    && bounded(t.start,day) && t.start && bounded(t.last,day) && t.last>=t.start
    && bounded(t.done,Math.min(t.last-t.start,FORMATS[t.mode].days-1)) && bounded(t.work,t.done*100)){
    c.study={key:t.key,mode:t.mode,port:t.mode==='campus'?t.port:null,hard:t.hard,
      start:t.start,last:t.last,done:t.done,work:t.work};
  }
  if(Array.isArray(c.education))c.education=c.education.filter(x=>x && bounded(x.day,day) && x.day &&
    validKey(x.key) && Object.hasOwn(FORMATS,x.mode) && bounded(x.gain,5) && bounded(x.grade,100))
    .slice(-6).map(({day,key,mode,gain,grade})=>({day,key,mode,gain,grade}));
  else delete c.education;
}

export function tuition(s,ship,c,mode,entry=null){
  const f=FORMATS[mode], school=TRAINING_PORTS[ship.location];
  const campus=mode==='campus';
  const fee=campus && school?s.officeTuition(ship.location,f.fee):f.fee;
  const blocker=c.career?.course||c.study?'Finish or leave the current course first.':
    !c.isFit?'Wait until fit for duty.':campus && (!school||ship.travelPlan)?'Dock at a training port.':
    campus && entry && (!entry.orders.hold || entry.orders.sendTo || s.getOtherRegularDuty(entry.id)
      || s.taskFleetFor(entry.id)||s.getMiningAssignment(entry.id)||s.getSurveyAssignment(entry.id))?'Hold the ship and release assignments.':
    s.company.cash<fee?'Insufficient tuition funds.':null;
  return {...f,fee,blocker,school:campus?school?.name:null};
}

export function enroll(s,id,index,key,mode,effort){
  const entry=s.getFleetShip(id);
  const roster=id==='flagship'?{ship:s.ship,crew:s.company.crew}:id==='office'?s.officeRoster():entry;
  const c=roster?.crew[Number(index)];
  if(!c)return s.say('Select a current employee.',false);
  if(mode==='leave' && c.study){
    delete c.study;
    return s.say(c.name+' withdrew. Tuition is non-refundable.');
  }
  if(!validKey(key)||!Object.hasOwn(FORMATS,mode)||!['normal','hard'].includes(effort))
    return s.say('Choose a subject, format and study load.',false);
  const q=tuition(s,roster.ship,c,mode,entry);
  if(q.blocker)return s.say(q.blocker,false);
  if(score(c,key)>=100)return s.say('Already at maximum proficiency.',false);
  s.company.cash-=q.fee;
  s.trackFinance({otherExpense:q.fee});
  if(entry){
    entry.totals.costs+=q.fee;
    s.recordTaskFleetCost(id,q.fee);
    recordOperations(entry.ship,s.day,{costs:q.fee,category:'training'});
  }
  c.study={key,mode,hard:effort==='hard',port:mode==='campus'?roster.ship.location:null,
    start:s.day,last:s.day,done:0,work:0};
  return s.say(c.name+' started '+SUBJECTS[key]+' · '+q.name+' · '+money(q.fee)+' paid. Normal pay continues.');
}

// Ordinary payroll continues. Never charge wages twice or draw from the
// voyage RNG. Work records the actual conditions on each attended day.
export function coachedDays(c,instructor){
  if(!c.isFit || !instructor || instructor===c || instructor.study || !instructor.isFit)return 0;
  if(c.career?.course)return TRAINING_PORTS[c.career.course.port].days-c.career.course.attended;
  if(c.study && c.fatigue<80 && score(instructor,c.study.key)>=60)
    return FORMATS[c.study.mode].days-c.study.done;
  return 0;
}

export function lesson(s,c,ship,instructor){
  const t=c.study;
  if(!t||s.day<=t.last)return false;
  t.last=s.day;
  if(t.port && (ship.travelPlan||ship.location!==t.port)){
    s.log(c.name+' left campus early. Tuition lost for '+SUBJECTS[t.key]+'.');
    delete c.study;
    return false;
  }
  if(!c.isFit||c.fatigue>=80)return false;
  const taught=coachedDays(c,instructor)>0;
  const effort=0.40*c.profession.intellect+0.25*c.discipline+0.20*c.morale
    +0.15*(100-c.fatigue)+(t.hard?8:0)+(t.port?6:0)+(taught?7:0)+(c.profession.talent===t.key?5:0);
  const crossTraining=c.profession.talent!==t.key?(activeBonuses(c).crossTraining??0):0;
  t.work+=Math.min(100,Math.max(0,Math.round(effort*(1+crossTraining))));
  c.fatigue=Math.min(100,c.fatigue+(t.hard?4:1));
  if(++t.done<FORMATS[t.mode].days)return taught;
  const exam=hash(c.appearance.seed+'|'+t.key+'|'+t.start+'|'+c.profession.intellect)%31-15;
  const grade=Math.min(100,Math.max(0,Math.round(t.work/t.done)+exam));
  const gain=Math.min(100-score(c,t.key),grade<55?0:1+Number(grade>=70)+Number(grade>=85)+Number(grade>=95)+Number(!!t.port));
  const marks=Object.hasOwn(c.profession.marks,t.key)?c.profession.marks:c.attributes;
  marks[t.key]+=gain;
  c.education=[...(c.education??[]),{day:s.day,key:t.key,mode:t.mode,grade,gain}].slice(-6);
  delete c.study;
  s.log(c.name+' · '+SUBJECTS[t.key]+' · '+grade+'% · '+(grade>=55?'passed, +'+gain:'failed, no gain')+'.');
  return taught;
}
