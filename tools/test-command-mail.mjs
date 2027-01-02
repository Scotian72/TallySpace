// Isolate the mail clock and routing on the opening network. No economy ticks.
// A move below is a staged change of address, not a claim about flight time.
import assert from 'node:assert/strict';
import { newFleetCommandGame } from './helpers.mjs';
import { systemById } from '../src/data/systems.js';
import { RADIO } from '../src/data/dispatches.js';
import * as Dispatch from '../src/engine/Dispatches.js';

const fixture = newFleetCommandGame({ shipCount: 2 });
fixture.dispatchAction('enable');
const seed = fixture.toSave();
const day = RADIO.day;

function run(from, forward) {
  let s = fixture.constructor.fromSave(structuredClone(seed));
  const message = 'Test dispatch from ' + from;
  const sent = Dispatch.now(s);
  const packet = Dispatch.report(s, from, message, null, false, {
    sender: 'Stationmaster', source: from, kind: 'Company'
  });
  const letters = () => s.cabin.letters.filter(l => l.message === message);
  assert.equal(letters().length, Number(from === s.ship.location), from);
  if (!packet) return { mode: 'local', minutes: 0 };
  const disconnected = packet.mode === 'waiting';
  if (forward) s.ship.location = 'arclight-yard';
  s = s.constructor.fromSave(s.toSave());

  function verifyInTransit() {
    const next = s.comms.packets.find(p => p.id === packet.id);
    if (next) assert.equal(letters().length, 0, 'Visible in transit from ' + from);
    if (next && next.due > Dispatch.now(s) && ['radio', 'courier', 'drone'].includes(next.mode)) {
      s.comms.minute = Math.min(day - 1, next.due - 1 - s.day * day);
      Dispatch.processMail(s);
      assert.equal(letters().length, 0, 'Premature receipt from ' + from);
    }
    assert.deepEqual(Dispatch.problems(s), []);
  }
  verifyInTransit();
  for (let i = 0; i < 2 * RADIO.letterMaxDays && s.comms.packets.length; i++) {
    const p = s.comms.packets[0];
    if (p.mode === 'radio' && p.due < (s.day + 1) * day) {
      assert.ok(Dispatch.listen(s).ok);
    } else {
      s.comms.minute = 0;
      s.day++;
      Dispatch.processMail(s);
    }
    verifyInTransit();
  }
  assert.equal(s.comms.packets.length, 0, from);
  const [receipt] = letters();
  if (disconnected) {
    assert.equal(receipt, undefined, from);
    assert.ok(Dispatch.now(s) >= packet.until);
  } else {
    assert.ok(receipt, 'No delivery from a reachable address ' + from);
    assert.equal(receipt.sent, sent);
    assert.equal(receipt.received, Dispatch.now(s));
    assert.equal(receipt.sender, 'Stationmaster');
  }
  Dispatch.processMail(s);
  assert.equal(letters().length, disconnected ? 0 : 1, 'Duplicate delivery from ' + from);
  return { mode: disconnected ? 'expired' : 'delivered', minutes: Dispatch.now(s) - sent };
}

for (const forward of [false, true]) {
  const totals = { local: 0, delivered: 0, expired: 0, longestMinutes: 0 };
  for (const from of Object.keys(systemById)) {
    const { mode, minutes } = run(from, forward);
    if (from === 'arclight-yard') assert.equal(minutes, forward ? 24 : 12);
    if (from === 'vesta-ring') assert.equal(minutes, 3 * day + (forward ? 12 : 0));
    totals[mode]++;
    if (mode === 'delivered') totals.longestMinutes = Math.max(totals.longestMinutes, minutes);
  }
  console.log(forward ? 'Forwarded to Arclight' : 'New Canaan', totals);
}
