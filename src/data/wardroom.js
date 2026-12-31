import {portraitIdentity} from '../engine/Appearance.js';

// A transmission is a dated snapshot. Never rebuild its text from the recipient's current game.
export const CATEGORIES = ['Crew','Fleet','Contract','Company','Rival','Colony','Dispatch'];
export const archiveSize = 80;
export const newCabin = () => ({next:1,letters:[],visits:{},lastTalk:0,news:{},alerts:{},conversations:0});
export const enquiries={watch:'Ship status',crew:'Crew welfare',books:'Running costs',personal:'How are you?',home:'News from home'};
export const topics = {
  watch:'Your watch', work:'Talk contracts', lead:'Any leads?', personal:'How are you?', future:'Your plans'
};
export const rooms = {
  bridge:'Bridge', party:'Repair party', flight:'Flight line', engine:'Engineering', mess:'Mess', quarters:'Quarters', office:'HQ', council:'Council', visitors:'Visitors',tour:'Visit ship'
};
export const voices = {
  command:['Someone has to make the call.','Who has the watch if we miss the rendezvous?'],
  navigation:['Give me a chart and a quiet minute.','I like to know our way home before we leave.'],
  tactical:['I count the exits first.','I’d like a way out if it goes wrong.'],
  engineering:['Let me show you where the hours go.','I still hear the pumps in my sleep.']
};
const kinds = new Set(CATEGORIES);
const int = (v,cap) => Number.isSafeInteger(v)&&v>=0&&v<=cap;
// A signature keeps a face and the uniform worn at the time of writing.
// Never retain the mutable employee record or a copy of their equipment.
export function signature(person){
  if(!person?.name)return {};
  const role=person.post??person.rolePreference;
  return {face:{appearance:portraitIdentity(person),name:person.name,
    ...(Number.isSafeInteger(person.personnelId)&&person.personnelId>0?{personnelId:person.personnelId}:{}),
    ...(typeof role==='string'&&/^[a-z]{1,24}$/.test(role)&&!Object.hasOwn(Object.prototype,role)?{rolePreference:role}:{}),
    ...(person.isCaptain===true?{isCaptain:true}:{})}};
}
export const envelope = v => v&&kinds.has(v.kind)&&typeof v.sender==='string'&&v.sender.trim()&&v.sender.length<=100 ?
  {kind:v.kind,sender:v.sender,
    ...(v.face?.appearance?signature({...v.face,name:v.sender}):{}),
    ...(/^[a-z0-9-]{1,60}$/.test(v.source??'')?{source:v.source}:{}),
    ...(/^FS-\d+$/.test(v.vessel??'')?{vessel:v.vessel}:{}),
    ...(/^CT-\d+$/.test(v.offer??'')?{offer:v.offer}:{}),
    ...(v.urgent===true?{urgent:true}:{}),...(v.alert===true?{alert:true}:{}),...(int(v.expires,1e8)&&v.expires?{expires:v.expires}:{})} : null;

export function restoreCabin(raw,day,minute=0) {
  const c=newCabin(),ids=new Set();
  if (!raw||typeof raw!=='object')return c;
  if(raw.survey&&typeof raw.survey.port==='string'&&/^[a-z0-9-]{1,60}$/.test(raw.survey.port)&&
      int(raw.survey.day,day)&&raw.survey.day>0&&day-raw.survey.day<14&&typeof raw.survey.by==='string')
    c.survey={port:raw.survey.port,day:raw.survey.day,by:raw.survey.by.slice(0,100)};
  for(const key of ['lastTalk','conversations'])if(int(raw[key],day))c[key]=raw[key];
  for(const m of Array.isArray(raw.letters)?raw.letters:[]){
    const meta=envelope(m);
    if(!meta||!int(m.id,1e10)||!m.id||ids.has(m.id)||!int(m.received,day*1440+(int(minute,1439)?minute:0))||
       !int(m.sent,m.received)||typeof m.message!=='string'||m.message.length>1600||
       typeof m.via!=='string'||m.via.length>1600)continue;
    c.letters.push({...meta,id:m.id,sent:m.sent,received:m.received,via:m.via,message:m.message,read:m.read===true});
    ids.add(m.id);c.next=Math.max(c.next,m.id+1);
    if(c.letters.length===archiveSize)break;
  }
  for(const [key,v] of Object.entries(raw.visits??{}).slice(-128)){
    if(/^\d{1,10}$/.test(key)&&int(v?.day,day)&&['listen','rush'].includes(v.answer))
      c.visits[key]={day:v.day,answer:v.answer};
  }
  for(const [key,v] of Object.entries(raw.alerts??{}).slice(-128)){
    if(/^[a-z0-9-]{1,60}$/.test(key)&&typeof v==='string'&&/^[a-z0-9-]{1,120}$/i.test(v))c.alerts[key]=v;
  }
  for(const [key,v] of Object.entries(raw.news??{}).slice(-128)){
    if(/^(?:site|ship|deal|rival|crew)-[\w-]{1,60}$/.test(key)&&int(v,day))c.news[key]=v;
  }
  return c;
}
// Only the receipt stamp can tell a player whether they ever had a chance to answer.
export function deliveryTiming(m,day){
  const elapsed=m.received-m.sent;
  const days=Math.floor(elapsed/1440),hours=Math.floor(elapsed%1440/60),minutes=elapsed%60;
  const parts=[];
  if(days){
    const duration=[days+(days===1?' day':' days'),hours?hours+'h':'',minutes?minutes+'m':''];
    parts.push(duration.filter(Boolean).join(' ')+' in transit');
  }
  if(m.expires){
    if(Math.floor(m.received/1440)>m.expires)parts.push('Window closed before delivery');
    else parts.push(day>m.expires?'Window closed':'Until day '+m.expires);
  }
  return parts.join(' · ');
}
export const priorityLetter=(m,day)=>m.urgent&&!m.read&&(!m.expires||m.expires>=day);
export function archive(s,row,meta) {
  if(!s.cabin)return;
  const c=s.cabin;
  c.letters.unshift({...row,...(envelope(meta)??{kind:'Dispatch',sender:'Signals desk'}),id:c.next++,read:false});
  if(c.letters.length>archiveSize){
    // Up to eight active priority notices can outlast routine traffic.
    const keep=new Set(c.letters.filter(m=>priorityLetter(m,s.day)).slice(0,8));
    const drop=c.letters.findLastIndex(m=>!keep.has(m));
    c.letters.splice(drop,1);
  }
}
