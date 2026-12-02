// Usage: node tools/run-bot.mjs [days=365] [runsPerShip=5]
// Plays sandboxed games with the autoplay bot and prints a balance summary.
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { starterShips } from '../src/data/starterShips.js';
import { newTestGame } from './helpers.mjs';

const days = Number(process.argv[2] ?? 365);
const runs = Number(process.argv[3] ?? 5);
let failures = 0;
for (const ship of starterShips) {
  const rows = [];
  for (let i = 0; i < runs; i += 1) {
    const game = newTestGame({ seed: 1000 + i, shipId: ship.id });
    const bot = new AutoplayBot({ snapshot: game.toSave(), seed: 5000 + i });
    const r = bot.run(days);
    if (r.invariantFailures.length) failures += 1;
    rows.push(r);
    console.log(`${ship.name.padEnd(18)} run ${i}: ${r.stopReason.padEnd(12)} days ${String(r.daysCompleted).padStart(3)} cash ${String(r.finalCash).padStart(8)} low ${String(r.lowestCash).padStart(8)} missions ${r.missionsSucceeded}/${r.missionsPartial}/${r.missionsFailed} hull ${r.finalIntegrity} crew ${r.finalCrew} quits ${r.crewQuit}`);
    if (r.invariantFailures.length) console.log('   ↳', r.invariantFailures[0].reasons.join(' | '));
  }
  const avg = (k) => Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length);
  console.log(`  avg final cash ${avg('finalCash')}, avg missions ${avg('totalMissionsCompleted')}, debt runs ${rows.filter((r) => r.finalCash < 0).length}/${runs}\n`);
}
process.exit(failures ? 1 : 0);
