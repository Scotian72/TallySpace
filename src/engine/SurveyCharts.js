import { creditWork } from './CompanyRecord.js';
import { logDuty } from './CrewCareer.js';
import { SURVEY_BY_ID, SURVEY_BY_SITE, SURVEY_CORRIDORS, SURVEY_RULES as RULES } from '../data/surveyRoutes.js';
import { TRAINING_PORTS } from '../data/crewCareer.js';
import { systemById } from '../data/systems.js';
import { PLACES } from '../data/sectors.js';
import { formatTallies } from '../currency.js';
import { practise } from './Growth.js';
import { fieldAssessment } from './CrewCareer.js';
import { earnDuty } from './Officers.js';
import { longRoadLead, recordLongRoadSample } from './LongRoad.js';
import { maxStores, spendStore, stores } from './FlightEquipment.js';
import { supportsPoweredEquipment } from './ShipPower.js';

const surveyJobs = new Set(['Survey', 'Scouting', 'Prospecting']);
const validDay = (day, max) => Number.isSafeInteger(day) && day >= 1 && day <= max;
const recordOf = (s, id) => s.surveyCharts.records[id] ?? null;
const regionOf = (port) => systemById[port].region;

export function newSurveyCharts() {
  return { records: {}, lastSweep: null, expeditions: {} };
}

export function loadSurveyCharts(raw, day) {
  const book = newSurveyCharts();
  book.lastSweep = validDay(raw?.lastSweep, day) ? raw.lastSweep : null;
  for (const corridor of SURVEY_CORRIDORS) {
    const record = raw?.records?.[corridor.id];
    if (!Array.isArray(record?.fixes)) continue;
    const seen = new Set();
    const fixes = [];
    for (const fix of record.fixes.slice(0, corridor.sites.length)) {
      if (!corridor.sites.includes(fix?.site) || seen.has(fix.site) || !validDay(fix.day, day)
        || typeof fix.observer !== 'string' || typeof fix.ship !== 'string') continue;
      seen.add(fix.site);
      fixes.push({ site: fix.site, day: fix.day, observer: fix.observer.slice(0, 96), ship: fix.ship.slice(0, 90) });
    }
    if (!fixes.length) continue;
    const filed = fixes.length >= RULES.fixesRequired && validDay(record.filed, day) && fixes.every((fix) => fix.day <= record.filed) ? record.filed : null;
    book.records[corridor.id] = { fixes, filed };
  }
  return book;
}

function observerFor(view) {
  const crew = view.activeCrew();
  if (!crew.length) return null;
  const best = view.getBestCrew('navigation');
  const science = crew.find((person) => person.post === 'science');
  return science && science.effectiveSkill('navigation') >= (best?.effectiveSkill('navigation') ?? 0) - 6 ? science : best;
}

export function canMeasure(view) {
  return (view.ship.compartments.sensors ?? 0) >= RULES.sensorFloor && Boolean(observerFor(view));
}

export function needsCorridorFix(s, site) {
  const corridor = SURVEY_BY_SITE[site];
  if (!corridor || !Object.hasOwn(SURVEY_BY_SITE, site)) return false;
  const record = recordOf(s, corridor.id);
  return !record?.filed && !record?.fixes.some((fix) => fix.site === site);
}

function needsFix(s, site) {
  return needsCorridorFix(s, site) || Boolean(longRoadLead(s, site));
}

function recordCorridorFix(s, view, site, observer, manual = false) {
  if (!needsCorridorFix(s, site)) return false;
  const corridor = SURVEY_BY_SITE[site];
  const record = s.surveyCharts.records[corridor.id] ??= { fixes: [], filed: null };
  record.fixes.push({ site, day: s.day, observer: observer.name, ship: view.ship.name });
  logDuty(observer, view.ship, 'fix', 'SUCCESS');
  view.grantXp(observer, 12, 'navigation', 'Survey fix at ' + PLACES[site].name);
  practise(s, observer, 'navigation', 4, { toLog: false });
  if (['science', 'pilot'].includes(observer.post)) earnDuty(s, observer, 2, { toLog: false, ship: view.ship });
  if (manual) fieldAssessment(s, view.ship, observer, { kind: 'sweep', detail: site, key: 'survey:' + site, action: 'Survey fix at ' + PLACES[site].name },
    (...args) => view.grantXp(...args), false);
  s.log(observer.name + ' recorded a survey fix at ' + PLACES[site].name + ' aboard ' + view.ship.name + '.');
  return true;
}

function recordFix(s, view, site, observer, manual = false) {
  const corridor = recordCorridorFix(s, view, site, observer, manual);
  return recordLongRoadSample(s, view, site, observer, manual) || corridor;
}

export function recordSurveyJob(s, view, contract, result, routeSites) {
  if (result !== 'SUCCESS' || !surveyJobs.has(contract.type) || !routeSites.some((site) => needsFix(s, site)) || !canMeasure(view)) return;
  const observer = observerFor(view);
  for (const site of routeSites) recordFix(s, view, site, observer);
}

export function preflight(s) {
  const observer = observerFor(s);
  const sensors = s.ship.compartments.sensors ?? 0;
  return (sensors < RULES.sensorFloor ? 'Repair sensors' : 'Sensors ready') + ' (' + sensors + '% / ' + RULES.sensorFloor + '% required). '
    + (observer ? observer.name + ' can observe.' : 'Needs a fit observer.') + ' Allow ' + RULES.scanFuel + ' fuel per manual fix.';
}

function sweepBlocker(s) {
  if (!canMeasure(s)) return 'Needs working sensors at ' + RULES.sensorFloor + '% and a fit observer.';
  if (s.surveyCharts.lastSweep === s.day) return 'The survey crew has already swept this passage today.';
  if (s.ship.fuel < RULES.scanFuel) return 'Needs ' + RULES.scanFuel + ' fuel for the sensor sweep.';
  return null;
}

function probeBlocker(s) {
  if (!stores(s.ship, 'probes')) return 'No probes aboard. Restock at a shipyard.';
  if ((s.ship.compartments.sensors ?? 0) < 35 || !supportsPoweredEquipment(s.ship) || !observerFor(s)) {
    return 'A probe needs sensors at 35%, a fit observer and enough reactor output.';
  }
  return null;
}

export function surveyOptions(s, routeSites) {
  return routeSites.filter((site) => needsFix(s, site)).map((site) => ({
    id: site, name: PLACES[site].name, lead: needsCorridorFix(s, site) ? SURVEY_BY_SITE[site].lead : longRoadLead(s, site),
    blocker: sweepBlocker(s), fuel: RULES.scanFuel,
    probe: maxStores(s.ship).probes ? { blocker: probeBlocker(s), units: stores(s.ship, 'probes') } : null
  }));
}

export function sweepRoute(s, routeSites, site, probe = false) {
  const target = surveyOptions(s, routeSites).find(({ id }) => id === site);
  if (!target) return s.say('Choose an unresolved survey site on the current passage.', false);
  const blocker = probe ? target.probe?.blocker ?? (target.probe ? null : 'This hull has no survey probe rack.') : target.blocker;
  if (blocker) return s.say(blocker, false);
  if (!recordFix(s, s, site, observerFor(s), true)) return s.say('This survey fix is already recorded.', false);
  if (probe) spendStore(s.ship, 'probes');
  else {
    s.ship.fuel -= RULES.scanFuel;
    s.surveyCharts.lastSweep = s.day;
  }
  return s.say((probe ? 'Probe returned a survey fix at ' : 'Survey fix recorded at ') + target.name + '.');
}

export function expeditionFix(s, view, site) {
  return canMeasure(view) && recordCorridorFix(s, view, site, observerFor(view), true);
}

function filingBlocker(s, corridor, view = s) {
  const record = recordOf(s, corridor.id);
  if (record?.filed) return 'This crossing is already on the chart.';
  if ((record?.fixes.length ?? 0) < RULES.fixesRequired) return 'Needs ' + RULES.fixesRequired + ' distinct survey fixes.';
  if (view.ship.travelPlan) return 'Dock at a local survey or gate office first.';
  const { from, to } = corridor;
  const port = view.ship.location;
  if (port !== from && port !== to && !(TRAINING_PORTS[port] && [regionOf(from), regionOf(to)].includes(regionOf(port)))) {
    return 'File the chart at a suitable training port or corridor terminal in this area.';
  }
  return s.company.cash < RULES.filingFee ? 'The company cannot cover the chart fee.' : null;
}

export function fileSurveyChart(s, id, view = s, pay = (fee) => {
  s.company.cash -= fee;
  s.trackFinance({ otherExpense: fee });
}) {
  const corridor = Object.hasOwn(SURVEY_BY_ID, id) ? SURVEY_BY_ID[id] : null;
  if (!corridor) return s.say('Choose an unresolved corridor.', false);
  const blocker = filingBlocker(s, corridor, view);
  if (blocker) return s.say(blocker, false);
  pay(RULES.filingFee);
  recordOf(s, id).filed = s.day;
  creditWork(s, 'survey');
  const access = systemById[corridor.to].wild ? ' is available to an independently flown flagship.' : ' is available to your ships.';
  return s.say(corridor.name + ' charted. The crossing between ' + systemById[corridor.from].short
    + ' and ' + systemById[corridor.to].short + access);
}

export function surveyRegionView(s, region) {
  return SURVEY_CORRIDORS.filter(({ from, to }) => regionOf(from) === region || regionOf(to) === region).map((corridor) => {
    const record = recordOf(s, corridor.id);
    const local = regionOf(corridor.from) === region ? corridor.from : corridor.to;
    return { ...corridor, local, fixes: record?.fixes ?? [], filed: record?.filed ?? null, fee: RULES.filingFee,
      needed: RULES.fixesRequired, blocker: filingBlocker(s, corridor) };
  });
}
