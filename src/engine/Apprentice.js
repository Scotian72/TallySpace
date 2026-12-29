import { practise, skillCeiling } from './Growth.js';
import { noteJobMoment } from './CrewJobMemory.js';

export function pairing(entry) {
  const {subject,trainee}=entry.orders;
  if(!subject||!trainee)return null;
  const student=entry.crew.find(c=>c.name===trainee && c!==entry.ship.captain);
  if(!student)return null;
  const ready=c=>c.isFit && c.fatigue<70;
  const teacher=entry.crew.filter(c=>c!==student && ready(c) && c.effectiveSkill(subject)>=65
    && c.effectiveSkill(subject)>student.effectiveSkill(subject))
    .sort((a,b)=>b.effectiveSkill(subject)-a.effectiveSkill(subject))[0];
  const issue=!ready(student)?'Needs rest or treatment.':student.attributes[subject]>=skillCeiling(student)?
    'Reached personal skill ceiling.':!teacher?'Needs a rested, stronger specialist with 65 effective skill.':null;
  return {student,teacher,subject,issue};
}

export function learn(s,entry,view,contract,result) {
  if(!entry.orders.subject || result==='FAILURE')return;
  const pair=pairing(entry);
  if(!pair || pair.issue)return;
  const {student,teacher,subject}=pair;
  if(view.getContractSkill(contract).skill!==subject && !(subject==='engineering' && contract.production))return;
  const full=result==='SUCCESS';
  const gained=practise(s,student,subject,full?6:3,{toLog:false});
  view.grantXp(student,full?12:6,subject,'Apprentice to '+teacher.name);
  const line=student.name+' studied '+subject+' with '+teacher.name+' · '+(full?6:3)+' practice'+(gained?' · +'+gained+' skill':'');
  noteJobMoment(contract,s.day,line,[student,teacher]);
  return line;
}

// Only the additional partial-success band proves that the relief mattered.
export function resultFor(view,contract,chance,roll) {
  if(roll<=chance)return 'SUCCESS';
  const {relief,partialChance}=view.contractRecovery(contract,chance);
  if(roll>chance+partialChance)return 'FAILURE';
  if(relief && roll>chance+Math.min(15,Math.max(0,96-chance))){
    const backup=view.activeCrew().find(c=>c.name===relief);
    if(backup){
      const line=backup.name+' saved a partial result as relief on '+contract.type+'.';
      noteJobMoment(contract,view.day,line,[backup]);
      contract.savedBy=backup.name;
    }
  }
  return 'PARTIAL';
}

export function creditRelief(view,job) {
  const c=job.savedBy && view.company.crew.find(c=>c.name===job.savedBy);
  if(!c)return;
  view.grantXp(c,15,view.getContractSkill(job).skill,'Saved a partial result as relief');
  return c.name+' rescued a partial result on '+job.type+'.';
}
