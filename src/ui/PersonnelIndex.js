import { SUBJECTS, strengths,score,WATCH,suitability } from '../engine/Professions.js';
import { DERELICT_RULES } from '../data/derelict.js';
import { systemById } from '../data/systems.js';
import { SKILL_LABELS } from '../data/growth.js';
import { commandReadiness } from '../engine/CrewCareer.js';
import { postOf, rankOf } from '../engine/Officers.js';
import { jobBoundary } from '../engine/Characters.js';
import { safetyView } from '../engine/CrewSafety.js';

export const PERSONNEL_FILTERS = {
  all: 'Everyone', fit:'Fit for duty', renewal:'Contract ends within 90 days', bids:'Outside offers', raises:'Pay requests', low:'Low morale', notice:'Leaving or under notice', partner:'Founders and partners', command: 'Command candidates', officers: 'Officers and captains',
  training: 'Attending a course', recovery: 'Needs rest or treatment', safety: 'Duty concerns and notice'
};

const normalize = (text) => text.normalize('NFKD').replace(/\p{M}/gu, '').trim().toLowerCase();

function companyPostings(s) {
  const rosters = [{ id: 'flagship', ship: s.ship, crew: s.company.crew, entry: null },
    ...s.fleet.map((entry) => ({ id: entry.id, ship: entry.ship, crew: entry.crew, entry }))];
  const office = s.officeRoster();
  if (office) rosters.push({ id: 'office', ...office });
  if (s.derelict?.crew?.length) {
    rosters.push({ id: 'derelict', crew: s.derelict.crew, entry: null,
      ship: { name: 'Derelict work party', location: DERELICT_RULES.station, maxCrew: DERELICT_RULES.partyMax } });
  }
  return rosters;
}

export function personnelIndex(s, { department='all', query = '', filter = 'all', posting = 'all', sort='default' } = {}) {
  const groups = companyPostings(s);
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const rows = [];
  const totals=Object.fromEntries(Object.keys(PERSONNEL_FILTERS).map(key=>[key,0]));
  for (const { id, crew, ship, entry } of groups) {
    const port = systemById[ship.travelPlan?.to ?? ship.location];
    for (const [index, person] of crew.entries()) {
      const command = commandReadiness(person);
      const post = postOf(person);
      const captain = ship.captain === person;
      const group = captain ? s.taskFleetFor(id) : null;
      const leadsFleet = group?.commander === id;
      const concern = safetyView(s, person, entry);
      const boundary = jobBoundary(person);
      const course = person.career?.course;
      const role = leadsFleet ? `Fleet commander · ${group.name}` : captain ? 'Captain' : post ? rankOf(person).name + ' ' + post.name : person.isFounder ? 'Owner'
        : person.isPartner ? 'Company partner' : person.archetype;
      const daysLeft=person.employment?.end-s.day;
      const category = {
        all:true,fit:!!person.isFit,renewal:daysLeft>0&&daysLeft<=90,bids:!!person.outsideOffer,
        raises:!!person.raiseAsk,low:person.morale<=30,partner:!!(person.isFounder||person.isPartner),
        notice:!!(person.leavingAtPort||person.leavingForPay||person.dismissAtBerth||person.safetyNoticeDay||person.resigning||person.wageArrears?.notice),
        command: command.ready && !captain, officers: Boolean(captain || post), training: Boolean(course||person.study),
        recovery: !person.isFit || person.fatigue >= 55,
        safety: Boolean(concern || person.leavingAtPort || person.leavingForPay || person.resigning || person.civilDutiesThrough >= s.day)
      };
      for (const key of Object.keys(totals)) if (category[key]) totals[key]++;
      if ((posting !== 'all' && posting !== id) || !category[filter]) continue;
      const primary=strengths(person)[0].name;
      if(department!=='all' && primary!==department)continue;
      const name = person.name;
      const text = normalize([name,primary,...Object.keys(SUBJECTS).filter(k=>score(person,k)>=60).map(k=>SUBJECTS[k]),ship.name, port?.name, role, person.archetype, ...(person.traits ?? []),
        ...Object.keys(person.attributes ?? {}).filter((skill) => (person.attributes[skill] ?? 0) >= 60).map((skill) => SKILL_LABELS[skill]),
        boundary].filter(Boolean).join(' '));
      if (!terms.every((term) => text.includes(term))) continue;
      rows.push({ primary,id,category,term:daysLeft>0?daysLeft:null, index, person, entry, ship, port, role, command, captain, group, leadsFleet, boundary,
        wage: id === 'derelict' ? person.wage : s.crewDailyPay(person, entry),
        eta: ship.travelPlan ? s.day + ship.travelPlan.daysRemaining : null });
    }
  }
  rows.sort(filter === 'command'
    ? (a, b) => b.command.reliability - a.command.reliability || b.command.watches - a.command.watches || a.person.name.localeCompare(b.person.name)
    : (a, b) => a.person.name.localeCompare(b.person.name));
  const rank={
    pay:r=>r.wage, morale:r=>r.person.morale, loyalty:r=>r.person.loyalty,
    tired:r=>-r.person.fatigue, performance:r=>-r.command.reliability,
    term:r=>r.term??Infinity, veteran:r=>-r.command.watches
  };
  const key=sort.startsWith('watch-')&&Object.hasOwn(WATCH,sort.slice(6))?r=>-suitability(r.person,sort.slice(6)):Object.hasOwn(SUBJECTS,sort)?r=>-score(r.person,sort):Object.hasOwn(rank,sort)?rank[sort]:null;
  if(key)rows.sort((a,b)=>key(a)-key(b)||a.person.name.localeCompare(b.person.name));
  const postings = groups.map(({ id, ship, crew }) => ({ id, name: ship.name, crew: crew.length, berths: ship.maxCrew,
    port: ship.location, underway: Boolean(ship.travelPlan) }));
  return { rows, postings, totals };
}
