import { NORTH_WORK } from './outerWorkNorth.js';
import { INDUSTRIAL_WORK } from './outerWorkIndustrial.js';
import { DEEP_WORK } from './outerWorkDeep.js';

// The public board replaces one normal slot with a rotating local brief.
// A brief carries the same deposits, expenses, risks and settlement as other work.
export const BRIEF_CYCLE_DAYS = 6;
export const OUTER_WORK = Object.fromEntries(Object.entries({ ...NORTH_WORK, ...INDUSTRIAL_WORK, ...DEEP_WORK })
  .flatMap(([region, ports]) => Object.entries(ports).map(([origin, briefs]) => {
    const port = region + '-' + origin;
    return [port, briefs.map(([to, kind, cargo], index) => ({ id: port + '-' + (index + 1), to: region + '-' + to, kind, cargo }))];
  })));
