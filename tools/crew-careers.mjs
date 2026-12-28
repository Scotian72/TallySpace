// Match the same starting ships and crews. No injections, reassignments or bailouts after day 12.
import { newMiningPatrolGame } from './helpers.mjs';
import { careerExperience as xp } from '../src/engine/CrewMember.js';
import { commandReadiness } from '../src/engine/CrewCareer.js';
import assert from 'node:assert/strict';

const levels = [3, 5, 8, 10];
const median = a => {
  if (!a.length) return null;
  a.sort((x,y)=>x-y);
  return (a[Math.floor(a.length/2)] + a[Math.floor((a.length-1)/2)]) / 2;
};
const checkpoints = [90, 365, 1825].filter(d => d <= Number(process.argv[2] ?? 1825));
for (const mode of ['fixed', 'flex', 'ordinary', 'parked']) {
  const results = new Map(checkpoints.map(d=>[d, []]));
  for (let seed=1111; seed<1121; seed++) {
    const g = newMiningPatrolGame({seed, miners:1, patrol:false});
    const e = g.fleet[0], captain = e.ship.captain, team = [...e.crew];
    const initial = team.map(xp), reached = team.map(()=>({})), start = g.day;
    if (['fixed','flex'].includes(mode)) {
      assert.ok(g.miningAction('assign','ember',e.id).ok);
      assert.ok(g.miningAction('policy','ember',mode).ok);
    } else assert.ok(g.setFleetOrder(e.id,'hold',mode === 'parked').ok);
    let firstReady = null, exhausted = null;
    for (const days of checkpoints) {
      let guard = 20 * days;
      while (!g.isOver && g.day < start + days) {
        assert.ok(guard-- > 0, 'Simulation stalled at day '+g.day);
        if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
        else if (g.pendingCombat) g.combatRound('run');
        else if (g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
        else g.advanceDay();
        if (!exhausted && e.reports[0]?.includes('exhausted. Holding for new work')) exhausted = g.day-start;
        if (commandReadiness(captain).ready) firstReady ??= g.day-start;
        team.forEach((p,i)=>{ for (const l of levels) if (p.level >= l) reached[i][l] ??= g.day-start; });
      }
      const gain = team.map((p,i)=>xp(p)-initial[i]);
      results.get(days).push({ seed, elapsed:g.day-start, ended:g.isOver, exhausted, bankClosed:g.isOver && g.company.eventLog.some(msg=>msg.includes('closed by the bank')), gain, reached:structuredClone(reached),
        morale:team.filter(p=>e.crew.includes(p)).map(p=>p.morale), firstReady, sold:g.mining.claims.ember.sold,
        commands:captain.career.commandJobs, quit:g.stats.crewQuit ?? 0, died:g.stats.crewDeaths ?? 0 });
    }
  }
  for (const [days, rows] of results) {
    const sum = key => rows.reduce((a,r)=>a+r[key],0);
    const gains = rows.flatMap(r=>r.gain);
    const milestones = levels.map(l=>{
      const times = rows.flatMap(r=>r.reached.map(a=>a[l])).filter(Number.isFinite);
      return [l,{n:times.length,median:median(times)}];
    });
    console.log(JSON.stringify({mode,days,ended:sum('ended'),medianDays:median(rows.map(r=>r.elapsed)),sold:sum('sold'),
      xp:gains.reduce((a,b)=>a+b,0), gained:gains.filter(x=>x>0).length, qualified:rows.filter(r=>r.firstReady!==null).length,
      bankClosed:sum('bankClosed'), exhausted:rows.filter(r=>r.exhausted!==null).length,
      readyDay:median(rows.map(r=>r.firstReady).filter(Number.isFinite)), commands:sum('commands'),quit:sum('quit'),died:sum('died'),morale:median(rows.flatMap(r=>r.morale)),levels:Object.fromEntries(milestones)}));
  }
}
