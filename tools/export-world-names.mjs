import { writeFile } from 'node:fs/promises';
import { CHARACTERS } from '../src/data/characters.js';
import { COMPANIES } from '../src/data/companies.js';
import { TRAINING_PORTS } from '../src/data/crewCareer.js';
import { DEMAND_ROUTES } from '../src/data/demand.js';
import { FACTIONS } from '../src/data/factions.js';
import { FREIGHT_CIRCUITS } from '../src/data/freightCircuits.js';
import { COLONY_DISTRICTS } from '../src/data/frontierColony.js';
import { OUTPOST_SITES } from '../src/data/frontierOutpost.js';
import { FRONTIER_INDUSTRIES } from '../src/data/frontierServices.js';
import { ORE_FIELDS } from '../src/data/mining.js';
import { FIRST_NAMES, LAST_NAMES } from '../src/data/names.js';
import { GATES, REGIONS } from '../src/data/regions.js';
import { MODULES } from '../src/data/rules.js';
import { ROBOT_MODELS, SPECIALISTS } from '../src/data/robotics.js';
import { PLACES } from '../src/data/sectors.js';
import { SHIP_CLASSES, SHIP_NAME_PARTS, COMPONENTS } from '../src/data/shipyard.js';
import { starterShips } from '../src/data/starterShips.js';
import { systems, systemById } from '../src/data/systems.js';
import { STATION_DECKS } from '../src/ui/StationDecks.js';

const rows = [];
const add = (kind, id, name, context = '') => {
  if (typeof name === 'string' && name.trim()) rows.push([kind, id, name, '', context]);
};
const list = (kind, entries, where) => entries.forEach((entry) => add(kind, entry.id, entry.name, where?.(entry)));
const table = (kind, entries, context) => Object.entries(entries).forEach(([id, entry]) =>
  add(kind, id, entry.name ?? entry.label, context));
const port = (id) => systemById[id]?.name ?? '';
const slug = (value) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

table('Region', REGIONS);
systems.forEach((site) => add(site.wild ? 'Survey site' : 'Port', site.id, site.name, REGIONS[site.region].name));
table('Chart landmark', PLACES);
GATES.forEach(({ id, a, b, authority }) => add('Jump gate', id, authority, `${port(a)} → ${port(b)}`));
table('Faction', FACTIONS);
list('Company', COMPANIES, ({ home }) => port(home));
list('Story crew', CHARACTERS, ({ station, home }) => port(station ?? home));
list('Robotics specialist', SPECIALISTS, ({ port: home }) => port(home));
table('Robot model', ROBOT_MODELS);
list('Starter ship', starterShips);
table('Ship class', SHIP_CLASSES);
table('Ship upgrade', MODULES);
for (const [slot, { options }] of Object.entries(COMPONENTS)) {
  Object.entries(options).forEach(([id, entry]) => add('Ship component', slot + ':' + id, entry.name, slot));
}
for (const [pool, names] of [['Crew given name', FIRST_NAMES], ['Crew surname', LAST_NAMES], ...Object.entries(SHIP_NAME_PARTS)
  .map(([kind, names]) => [`Ship name pool · ${kind}`, names])]) {
  names.forEach((name) => add(pool, slug(name), name));
}
Object.entries(ORE_FIELDS).forEach(([id, field]) => add('Ore deposit', id, field.name, port(field.port)));
Object.keys(OUTPOST_SITES).forEach((id) => add('Outpost candidate', id, port(id), REGIONS[systemById[id].region].name));
table('Colony district', COLONY_DISTRICTS);
table('Orbital industry', FRONTIER_INDUSTRIES);
table('Training school', TRAINING_PORTS);
for (const [id, deck] of Object.entries(STATION_DECKS)) {
  add('Station deck', id, deck.deckName, port(id));
  for (const stop of deck.stops) {
    add('Deck venue', id + ':' + stop.id, stop.room, port(id));
    add('Deck host', id + ':' + stop.id, stop.name, port(id));
  }
}
DEMAND_ROUTES.forEach(({ id, broker, from, to }) => add('Freight customer', id, broker, `${port(from)} → ${port(to)}`));
list('Freight circuit', FREIGHT_CIRCUITS, ({ ports }) => ports.map(port).join(' → '));

rows.sort((a, b) => a[0].localeCompare(b[0], 'en') || a[2].localeCompare(b[2], 'en') || a[1].localeCompare(b[1], 'en'));
const csv = (row) => row.map((field) => '"' + field.replaceAll('"', '""') + '"').join(',');
const data = [['Category', 'Game ID', 'Current name', 'Proposed name', 'Location or use'], ...rows].map(csv).join('\n') + '\n';
if (process.argv[2]) await writeFile(process.argv[2], data, 'utf8');
else process.stdout.write(data);
