import {DAYS_PER_YEAR as YEAR} from './Campaign.js';
import {systemById} from '../data/systems.js';
import {recallLastJob} from './CrewJobMemory.js';

const localName=p=>systemById[p]?.short??'Uncharted';
const founders={
  childhood:'Remember the pressure suit we used to share?',brother:'I got you out of that dock fight. Give me a chance to do it again.',
  sister:'The workshop was easier. When an engine stopped we could walk home.',parent:'I still find myself checking your harness like I did on your first flight.',
  cousin:'I skipped half the training. I’d rather you heard that from me.',aunt:'I put my pension into this. Sometimes I miss rescue watch.',
  uncle:'I could strip that first drive blindfolded. The charts still get me.',twin:'When did we stop taking turns at the helm?',
  longtime:'We used to make plans on night watch. We never talked about who’d give the orders.',
  business:'When I matched your savings, I thought we’d make the big decisions together.',
  venture:'I remember what we shook hands on at that auction.'
};

// The same person answers on the bridge or by post. Only speaking in person can
// change a relationship. Evaluate this once at the time of the reply.
export function personalLetter(s,c,role){
  const memory=s.cabin.visits[c.personnelId];
  const personal=c.isPartner||c.personnelId===s.legacy?.partner;
  const previous=memory?memory.answer==='listen'?'You made time for me on day '+memory.day+'. I remember. ':'Last time you told me to get back to work. ':'';
  const connection=personal?founders[s.legacy?.origin]:null;
  const last=c.crewJobs?.[0];
  const relative=c.life?.name;
  const home=c.life?.home;
  const subjects=[
    relative&&home?'I wonder how '+relative+' is doing. Next time we’re near '+localName(home)+', could we stop in?':null,
    c.record?.mentorDays?'I’ve spent '+c.record.mentorDays+' days teaching on watch. I wish someone had done that for me.':null,
    last&&last.result==='SUCCESS'?'I still remember the look on everyone’s face when we came in at '+localName(last.to)+'.':null,
    c.fatigue>50?'I’ve been waking up before the bell. I could do with a day ashore.':null,
    c.morale<40?'It’s getting hard to talk myself into another watch.':null
  ].filter(Boolean);
  if(c.isCaptain||role==='Captain'){
    subjects.push('I still wait for someone else to give the order. Then the whole bridge turns to look at me.');
    if(personal)subjects.push('There’s an empty seat by the chart table. I keep expecting you to take it.');
  }
  const smallTalk=(memory||!personal)&&subjects.length?subjects[(Math.floor(s.day/14)+(c.personnelId??0))%subjects.length]:null;
  const history=c.requestLog?.[0];
  const line=history?'I still think about “'+history.title+'”. Your answer was '+history.answer+'.':
    last&&last.result!=='SUCCESS'&&!last.response?recallLastJob(c).slice(1,-1):smallTalk??(personal?(connection??'We started with a skiff.')+' Whatever happens with this company, I want us to keep talking.':
    c.record?.rough?'I’ve been through '+c.record.rough+' rough jobs. I want to know you’ll bring us home.':
    'I’d like a chance to prove myself on '+String(role).toLowerCase()+' duty.');
  const issue=c.request??c.objection;
  return previous+(issue?issue.title+'. I need an answer before day '+issue.due+'.':c.injuredDays?'I still need '+c.injuredDays+' days to recover.':c.morale<40?'People are worn down. We should talk about conditions.':line);
}

// These details are household memories. Do not look up an adult child's current
// employer, location or availability when answering a question from a ship.
export function homeLetter(s,c){
  const children=c.personnelId?s.legacy.children.filter(k=>k.parent===c.personnelId):[];
  if(children.length){
    return children.map(k=>{
      const age=Math.floor((s.day-k.born)/YEAR);
      const place=localName(k.home);
      if(age>=18)return k.name+' grew up at '+place+'. '+(k.grant?'Your scholarship helped. ':'')+'What they do next is up to them.';
      if(age>=12)return k.name+' is '+age+' now. '+(k.grant?'They got the scholarship. I kept the letter.':'I’m thinking about their schooling. Would the company sponsor them?');
      return k.name+' is '+(age?'already '+age:'still a baby')+'. I’d like a little more time at '+place+' while they’re young.';
    }).join(' ');
  }
  const p=c.life;
  if(!p?.home)return 'I’d rather keep that part of my life private today.';
  const place=localName(p.home);
  const last=p.visit&&s.day>=p.visit?s.day-p.visit:null;
  const timing=last===0?'I was home today.':last!==null?'It’s been '+last+(last===1?' day':' days')+' since I was home.':'I still think about '+place+'.';
  return timing+' '+(p.name?'I ought to write to '+p.name+'.':'Some places stay with you.')+
    (last===null||last>30?' Let me know the next time we’re headed for '+place+'.':'');
}
