import { LONG_ROAD as ROUTE, LONG_ROAD_RESOLUTIONS as RESOLUTIONS } from '../data/longRoad.js';
import { systemById } from '../data/systems.js';
import { PLACES } from '../data/sectors.js';
import { formatTallies } from '../currency.js';
import { chartKnown } from './Contacts.js';
import { changeFaction } from './Factions.js';
import { changeStanding } from './Reach.js';
import { fieldAssessment, recordPosting } from './CrewCareer.js';

const validDay = (day, max) => Number.isSafeInteger(day) && day > 0 && day <= max;
const clues = Object.keys(ROUTE.sites);
const atArchive = (s) => !s.ship.travelPlan && ROUTE.archives.includes(s.ship.location);
const knowsBand = (s) => Boolean(s.longRoad?.started || s.echoes?.length);
const confirmed = (book, band) => clues.some((id) => ROUTE.sites[id].band === band && book.samples[id]);
const haveComparison = (book) => confirmed(book, 'archive') && confirmed(book, 'watch');

export const newLongRoad = () => ({ started: null, samples: {}, reply: null, resolution: null });

export function longRoadLead(s, site) {
  if (!s.longRoad || !knowsBand(s) || !Object.hasOwn(ROUTE.sites, site) || s.longRoad.samples[site]) return null;
  const clue = ROUTE.sites[site];
  return confirmed(s.longRoad, clue.band) ? null : clue.lead;
}

export function recordLongRoadSample(s, view, site, observer, manual = false) {
  if (!longRoadLead(s, site)) return false;
  s.longRoad.started ??= s.day;
  s.longRoad.samples[site] = { day: s.day, observer: observer.name, ship: view.ship.name };
  view.grantXp(observer, 12, 'navigation', 'Compared a Long Road signal at ' + PLACES[site].name);
  recordPosting(s, observer, view.ship, 'Recorded the Long Road signal at ' + PLACES[site].name);
  if (manual) fieldAssessment(s, view.ship, observer,
    { kind: 'sweep', detail: site, key: 'survey:' + site, action: 'Long Road bearings at ' + PLACES[site].name }, (...args) => view.grantXp(...args), false);
  s.log(observer.name + ' recorded a Long Road signal at ' + PLACES[site].name + ' aboard ' + view.ship.name + '.');
  return true;
}

function replyCrew(s) {
  return [{ id: 'flagship', view: s }, ...s.fleet.filter(({ ship }) => !ship.travelPlan && ship.location === ROUTE.relay)
    .map((entry) => ({ id: entry.id, view: s.fleetView(entry) }))].flatMap(({ id, view }) => {
    if (view.ship.travelPlan || view.ship.location !== ROUTE.relay) return [];
    const observer = view.getBestCrew('navigation');
    return observer?.isFit ? [{ id, ship: view.ship.name, observer, view }] : [];
  });
}

export function longRoadAction(s, action, value) {
  const book = s.longRoad;
  if (action === 'open') {
    if (book.started) return s.say('The Long Road notes are already on the chart.');
    if (!atArchive(s)) return s.say('Ask for the archives at Quorum Radio or Archive Berth.', false);
    book.started = s.day;
    return s.say('The archivist marked both bands on your chart. Compare the old handshake with a present-day response.');
  }
  if (action === 'reply') {
    if (book.reply) return s.say('Ninefold has already answered this call.', false);
    if (!haveComparison(book)) return s.say('You need the old handshake and a live reply sample first.', false);
    const recipient = replyCrew(s).find(({ id }) => id === value);
    if (!recipient) return s.say('Dock a company ship with a fit crew at Ninefold Signal to answer.', false);
    if (s.company.cash < ROUTE.fee) return s.say('The receiver desk charges ' + formatTallies(ROUTE.fee) + ' for a reserved circuit.', false);
    s.company.cash -= ROUTE.fee;
    s.trackFinance({ otherExpense: ROUTE.fee });
    const { observer, view, ship } = recipient;
    book.reply = { observer: observer.name, ship, day: s.day };
    view.grantXp(observer, 18, 'navigation', 'Opened the Long Road circuit at Ninefold Signal');
    recordPosting(s, observer, view.ship, 'Established contact with the Long Road watch at Ninefold Signal');
    return s.say(observer.name + ' received an answer from the Long Road watch. The call is in the chart report.');
  }
  if (action !== 'resolve' || !book.reply || book.resolution || !Object.hasOwn(RESOLUTIONS, value)) return s.say('The Long Road report has no open decision.', false);
  book.resolution = { choice: value, day: s.day };
  if (value === 'chart') {
    changeFaction(s, 'union', 3);
    changeFaction(s, 'freeholds', 2);
    changeStanding(s, 'quorum-radio', 7);
    s.changeReputation(2);
    return s.say('Quorum Radio published the rescue bearings. Ninefold kept the family names under seal.');
  }
  changeFaction(s, 'freeholds', 5);
  changeStanding(s, ROUTE.relay, 8);
  return s.say('Amal sealed your copy with the original manifests at Ninefold. Families can still ask for a name.');
}

export function longRoadView(s) {
  const book = s.longRoad;
  const starter = atArchive(s);
  if (!knowsBand(s) && !starter && !book.reply) return null;
  return {
    ...book, starter, canOpen: starter && !book.started, relay: ROUTE.relay, fee: ROUTE.fee,
    signals: knowsBand(s) ? clues.filter((id) => chartKnown(s, systemById[ROUTE.sites[id].from].region))
      .map((id) => ({ id, ...ROUTE.sites[id], name: PLACES[id].name, sample: book.samples[id] ?? null, needed: Boolean(longRoadLead(s, id)) })) : [],
    ready: haveComparison(book),
    ships: haveComparison(book) && !book.reply ? replyCrew(s).map(({ id, ship, observer }) => ({ id, ship, observer: observer.name })) : []
  };
}

export function loadLongRoad(raw, through) {
  const book = newLongRoad();
  if (!validDay(raw?.started, through)) return book;
  book.started = raw.started;
  for (const id of clues) {
    const sample = raw.samples?.[id];
    if (sample && validDay(sample.day, through) && sample.day >= book.started && typeof sample.observer === 'string' && typeof sample.ship === 'string') {
      book.samples[id] = { day: sample.day, observer: sample.observer.slice(0, 96), ship: sample.ship.slice(0, 90) };
    }
  }
  const reply = raw.reply;
  if (haveComparison(book) && reply && typeof reply.observer === 'string' && typeof reply.ship === 'string'
    && validDay(reply.day, through) && Object.values(book.samples).every(({ day }) => day <= reply.day)) {
    book.reply = { day: reply.day, observer: reply.observer.slice(0, 96), ship: reply.ship.slice(0, 90) };
  }
  if (book.reply && validDay(raw.resolution?.day, through) && raw.resolution.day >= book.reply.day && Object.hasOwn(RESOLUTIONS, raw.resolution.choice)) {
    book.resolution = { choice: raw.resolution.choice, day: raw.resolution.day };
  }
  return book;
}
