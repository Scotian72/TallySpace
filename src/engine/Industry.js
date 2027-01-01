import { INDUSTRY as R, WORKS } from '../data/industry.js';
import { MINING_RULES as M, ORE_REFINERIES as plants } from '../data/mining.js';
import { systemById } from '../data/systems.js';

const price = M.orderValue * R.input;
const unit = (x, cap = 1e9) => Number.isSafeInteger(x) && x > 0 ? Math.min(x, cap) : 0;
const regions = {};
for (const port of Object.keys(plants)) (regions[systemById[port].region] ??= []).push(port);

function weekly(port) {
  return Math.ceil(plants[port].smelt * R.week / (M.orePerProduct * R.input));
}
function capacity(port) { return Math.ceil(weekly(port) / R.week); }
export function loadLine(port, raw, output, day) {
  const made = unit(raw?.made, Math.floor(output / R.input));
  const hull = unit(raw?.hull, made);
  const service = unit(raw?.service, made - hull);
  const stock = unit(raw?.stock, Math.min(made - hull - service, R.racks));
  return {
    pending: unit(raw?.pending, Math.min(R.buffer, output - made * R.input)),
    made: hull + service + stock, hull, service, stock,
    tickets: unit(raw?.tickets, weekly(port) + R.extraJobs),
    traffic: unit(raw?.traffic, R.extraJobs),
    advance: unit(raw?.advance, price), localOre: unit(raw?.localOre),
    contractOre: unit(raw?.contractOre), lastDelivery: unit(raw?.lastDelivery, day),
    lastDay: unit(raw?.lastDay, day), lastSale: unit(raw?.lastSale, day)
  };
}
export function freshPlant(port) {
  const spec = plants[port];
  return { feed: 0, cash: spec.cash, orders: spec.orders, output: 0, received: 0, line: loadLine(port) };
}

// A paid mining job belongs to its commissioning firm. Its ore is not also
// sold as player cargo. Count one local service request per completed voyage.
export function recordWork(s, contract, result) {
  if (result !== 'SUCCESS' && result !== 'PARTIAL') return;
  const ports = regions[systemById[contract.origin]?.region];
  if (!ports) return;
  const port = ports.includes(contract.destination) ? contract.destination : ports[s.day % ports.length];
  const k = s.mining.kilns[port] ??= freshPlant(port);
  const line = k.line;
  line.traffic = Math.min(R.extraJobs, line.traffic + 1);
  if (contract.type === 'Mining') {
    const amount = Math.min(plants[port].bin - k.feed, result === 'SUCCESS' ? 12 : 6);
    k.feed += amount;
    line.contractOre += amount;
  }
}

function settle(k, spec, quantity, day) {
  const line = k.line;
  line.stock -= quantity;
  const receipt = quantity * price;
  const withheld = Math.min(line.advance, receipt);
  line.advance -= withheld;
  // Anything above the purchasing limit leaves the desk as a distribution.
  k.orders = Math.min(spec.orders, k.orders + receipt - withheld);
  line.lastSale = day;
}

// Public maintenance has a finite weekly book. Unused customer authorizations
// expire. Only fitted kits generate receipts. Process downstream first so
// today's smelt cannot be fitted to a hull on the same day.
export function shift(s, port, k) {
  const spec = plants[port];
  const line = k.line ??= loadLine(port);
  if (line.lastDay >= s.day) return 0;
  line.lastDay = s.day;
  if (s.day % R.week === 0) {
    const factor = [1, 0.8, 0.55, 0.9][Math.floor(s.day / R.week) % 4];
    line.tickets = Math.floor(weekly(port) * factor) + line.traffic;
    line.traffic = 0;
    // A busy refinery attracts a second supplier. Extra ore competes
    // for bin space and cash only while real yard orders remain open.
    if(k.received>=360 && s.day-line.lastDelivery<=R.week && line.tickets>0 &&
       line.stock<R.racks/2 && s.day%(2*R.week)===0){
      const units=Math.min(R.localLot*2,spec.bin-k.feed);
      const bill=units*R.localPrice;
      if(units>0 && k.cash>=bill+(k.feed+units)*M.processCost){
        k.feed+=units;
        k.cash-=bill;
        line.localOre+=units;
      }
    }
    // Small independent operators serve quiet works. Pay from the same
    // till and leave room for the player's inbound loads.
    if (s.day >= 2 * R.week && s.day - line.lastDelivery >= 2 * R.week
      && k.feed < spec.smelt && k.cash >= R.localLot * (R.localPrice + M.processCost) + k.feed * M.processCost) {
      k.feed += R.localLot;
      k.cash -= R.localLot * R.localPrice;
      line.localOre += R.localLot;
    }
  }
  const reserve = line.advance || k.orders < price ? 0 : R.reserved;
  const fitted = Math.min(line.tickets, capacity(port), Math.max(0, line.stock - reserve));
  if (fitted) {
    settle(k, spec, fitted, s.day);
    line.tickets -= fitted;
    line.service += fitted;
  }
  const market = s.market.stations[port][spec.product];
  const lots = Math.min(R.fabrication, R.racks - line.stock,
    Math.floor(Math.min(market.stock, line.pending) / R.input));
  // A legacy works can have exhausted its last export order. A dock may
  // advance one funded kit against a real batch. Deduct it at settlement.
  if (lots && k.orders < price && !line.advance && line.tickets && !line.stock) {
    line.advance = price - k.orders;
    k.orders += line.advance;
  }
  const built = Math.min(lots, Math.floor(k.orders / price));
  if (built) {
    const quantity = built * R.input;
    market.stock -= quantity;
    line.pending -= quantity;
    line.made += built;
    line.stock += built;
    k.orders -= built * price;
    k.cash = Math.min(spec.cash * R.reserveWeeks, k.cash + built * price);
  }
  const output = Math.min(R.buffer - line.pending, 2000 - market.stock,
    Math.floor(Math.min(k.feed, spec.smelt) / M.orePerProduct),
    Math.floor(k.cash / (M.processCost * M.orePerProduct)));
  if (output > 0) {
    k.cash -= output * M.orePerProduct * M.processCost;
    k.feed -= output * M.orePerProduct;
    k.output += output;
    line.pending += output;
    market.stock += output;
  }
  return output - built * R.input;
}

// Use only the portion of a paid repair invoice that can cover whole kits.
export function fitRepair(s, port, amount) {
  let used = 0;
  for (const supplier of regions[systemById[port]?.region] ?? []) {
    if (WORKS[supplier] !== port) continue;
    const k = s.mining.kilns[supplier];
    const count = Math.min(Math.floor(amount / price) - used, k?.line?.stock ?? 0);
    if (count > 0) {
      settle(k, plants[supplier], count, s.day);
      k.line.service += count;
      used += count;
    }
  }
  return used;
}

export function yardPlan(s, yard, days, retainedDeposit) {
  const ports = (regions[systemById[yard]?.region] ?? []).filter(p => WORKS[p] === yard);
  const available = ports.reduce((n, p) => n + (s.mining.kilns[p]?.line?.stock ?? 0), 0);
  const saved = Math.max(0, Math.min(R.maxDaysSaved, Math.floor(days / 4),
    Math.floor(Math.min(available, retainedDeposit / price) / R.kitsPerDaySaved)));
  return { ports, available, saved, kits: saved * R.kitsPerDaySaved, days: days - saved };
}
export function fitHull(s, plan) {
  let left = plan.kits;
  for (const port of plan.ports) {
    if (!left) break;
    const k = s.mining.kilns[port];
    const used = Math.min(k?.line?.stock ?? 0, left);
    if (!used) continue;
    settle(k, plants[port], used, s.day);
    k.line.hull += used;
    left -= used;
  }
}

// A regional co-op needs a real end customer too. Each imported part
// displaces a ticket that could have gone to locally fabricated kits.
export function acceptSpareParts(s, depot, available) {
  let used = 0;
  for (const port of regions[systemById[depot]?.region] ?? []) {
    const line = s.mining.kilns[port]?.line;
    if (!line || line.lastDay !== s.day) continue;
    const units = Math.min(available - used, line.tickets, capacity(port));
    if (units <= 0) continue;
    line.tickets -= units;
    used += units;
  }
  return used;
}

export function regionalWorks(s, region) {
  return (regions[region] ?? []).map(port => {
    const k = s.mining.kilns[port] ?? freshPlant(port);
    const spec = plants[port];
    return { port, feed: k.feed, bin: spec.bin, cash: k.cash, orders: k.orders,
      product: spec.product, smelt: spec.smelt, ...worksView(s, port, k) };
  });
}

export function worksView(s, port, k) {
  const l = k.line ?? loadLine(port);
  const blocked = k.feed >= plants[port].bin ? 'Ore bins full' :
    l.stock >= R.racks ? 'Yard racks full' :
    l.pending >= R.input && k.orders < price ? 'Awaiting dock payment' :
    l.pending >= R.input && s.market.stations[port][plants[port].product].stock < R.input ? 'Waiting for market stock' :
    s.market.stations[port][plants[port].product].stock >= 2000 ? 'Market storage full' :
    k.cash < M.processCost * M.orePerProduct ? 'Short of working cash' :
    k.feed < M.orePerProduct ? 'Taking ore' : 'Smelting';
  return { ...l, yard: WORKS[port], blocked, rackLimit: R.racks, next: s.day + R.week - s.day % R.week,
    kitPrice: price, capacity: capacity(port) };
}
const lineFields = Object.keys(loadLine('arclight-yard'));
export function industryProblems(s) {
  for (const [port, k] of Object.entries(s.mining.kilns)) {
    const l = k.line;
    if (!Object.hasOwn(plants, port) || !l || lineFields.some(key => !Number.isSafeInteger(l[key]) || l[key] < 0)
      || l.pending > R.buffer || l.stock > R.racks || l.made !== l.service + l.hull + l.stock
      || l.made * R.input + l.pending > k.output || l.advance > price
      || l.tickets > weekly(port) + R.extraJobs || l.traffic > R.extraJobs || l.lastDay > s.day
      || k.orders > plants[port].orders) return ['Invalid industrial stock or funding at ' + port];
  }
  return [];
}
