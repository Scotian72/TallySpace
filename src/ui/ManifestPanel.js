import { quartermaster, launchSkiff, supportFee } from '../engine/Quartermaster.js';
import { systemById } from '../data/systems.js';

export function manifestPanel(s) {
  if (s.derelict?.status === 'adrift') return `<aside class="panel">
    <h3>Free Fleet · Quartermaster rack</h3>
    <p>The Kittiwake still reads wartime container seals. Recover her to earn 12% extra on standard freight, courier and emergency deliveries for three years, then 6%. A load back to your last port adds another 8 percentage points.</p>
    <p>Strip her or let her fall and the salvage syndicate ends its support. Flying the original skiff costs ${supportFee} GT per day. You keep 35% on ordinary board jobs after paying a licensed carrier to underwrite your load.</p></aside>`;
  if (launchSkiff(s)) return `<p class="panel">Unbonded skiff · ${supportFee} GT daily support while active. You keep 35% on ordinary board jobs. Replace this hull to trade on your own account.</p>`;
  const rack = quartermaster(s);
  if (!rack) return '';
  const port = systemById[rack.home]?.short;
  const fault = {cargoBay:'cargo bay', reactor:'reactor', bridge:'bridge'}[rack.fault];
  return `<aside class="panel"><strong>Quartermaster rack · ${fault ? 'Offline' : 'Online'}</strong>
    <p>${fault ? 'Restore the '+fault+' to 45% to read military seals.' :
      '+'+rack.rate+'% on ordinary freight, courier and emergency deliveries.'+(port?' +'+(rack.rate+8)+'% total back to '+port+'.':'')}</p>
    <span class="subtext">Built into this hull · rate fixed at booking${rack.rate===12?' · base bonus drops to 6% on day '+(s.derelict.endedDay+1095):''}</span></aside>`;
}
