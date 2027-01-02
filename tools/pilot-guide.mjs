// Use the same vector pixel tiles as the game. The reference can be
// consulted offline and doesn't read or modify any career data.
import { stations,deckScene } from '../src/ui/DeckScenes.js';
import { stamp,stamps } from '../src/ui/PixelStamps.js';
import { REGIONS } from '../src/data/regions.js';
import { GOODS } from '../src/data/trade.js';
import { systemById } from '../src/data/systems.js';
import { PASSAGES } from '../src/data/passages.js';
import { DEPARTMENTS } from '../src/engine/Professions.js';

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const decks={
  market:'Price a lot or negotiate an exclusive supply agreement.',
  contracts:'Sort offers by earnings per day. Check the cash left on failure.',
  crew:'Compare watch assignments, pay, demands and employment terms.',
  finances:'Check debt, payroll and the next payment date.',
  fleet:'Set authority and spending limits for each captain.',
  headquarters:'Review decisions, staff, earnings and settlements.',
  log:'Read the events behind a change to your balance or standing.',
  reach:'Check faction relations and port services before departure.',
  ship:'Check system damage, outfit the ship and restock.',
  shipyard:'Compare proposed builds against actual work before ordering.',
  freight:'Look for circuits with paid legs in both directions.',
  assets:'Find a hull and check its assignment, crew and equipment.'
};
const keys={day:'Date',cash:'Galactic Tallies',loan:'Loan',rep:'Reputation',fuel:'Fuel',hull:'Hull',morale:'Morale',
  crew:'Crew',wrench:'Repair',warning:'Warning',ship:'Ship',route:'Course',yard:'Shipyard',check:'Ready',x:'Blocked',
  dice:'Chance',injury:'Injury',star:'Standing',play:'Go',forward:'Advance',save:'Save',menu:'Menu',radio:'Message',module:'Module'};

export const referenceCSS=`
.pilot-book{margin:18px 0 22px}
.pilot-book h2{color:#ffcf88;margin-bottom:8px}
.pilot-book h3{margin:20px 0 8px;color:#98eee0;font:700 17px/1.4 Consolas,monospace;letter-spacing:.06em;text-transform:uppercase}
.pilot-book .places,.pilot-book .checklist,.pilot-book .colour-key{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr))}
.pilot-book figure,.pilot-book .checklist>div,.pilot-book .colour-key>div{min-width:0;border:1px solid #355672;margin:0;background:#0c1e33;padding:12px;box-shadow:inset 0 2px #234058;overflow-wrap:anywhere}
.pilot-book .deck-scene{display:block;width:100%;height:auto;image-rendering:pixelated}
.pilot-book b{display:block;color:#fff0cd;margin:8px 0 2px}
.pilot-book p{color:#c4d6e9;line-height:1.45}
.pilot-book .colour-key{grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:6px}
.pilot-book .colour-key>div{font-size:14px;padding:8px;display:flex;align-items:center;gap:9px}
.pilot-book .stamp{width:32px;height:32px;flex-shrink:0;vertical-align:middle;image-rendering:pixelated}
.pilot-book summary{cursor:pointer;color:#92eae0;line-height:1.5;padding:12px 0}
.pilot-book .checklist b .stamp{margin-right:8px}
.pilot-book .checklist small{display:block;line-height:1.5;color:#93e5d6;margin:6px 0}
`;
export function pilotGuide(){
 const items=ids=>'<div class="colour-key">'+ids.map(id=>'<div>'+stamp(id)+'<span>'+esc(keys[id]??GOODS[id]?.short??id)+'</span></div>').join('')+'</div>';
 const checks=body=>'<div class="checklist">'+body+'</div>';
 const screens=Object.keys(stations).map(id=>'<figure>'+deckScene(id)+'<figcaption><b>'+esc(stations[id][0])+'</b>'+esc(decks[id])+'</figcaption></figure>').join('');
 const occupations=Object.entries(DEPARTMENTS).map(([id,subjects])=>'<div><b>'+stamp(id)+esc(id)+'</b>'+esc(Object.values(subjects).join(' · '))+'</div>').join('');
 const trips=PASSAGES.map(p=>{
   const id=systemById[p.stops[0]].region;
   const cargo=p.cargo.map(key=>GOODS[key]?.short??'—');
   return '<div><b>'+stamp(id)+esc(REGIONS[id].name)+'</b><small>'+esc(p.name)+'</small>'+esc(p.stops.map(k=>systemById[k].short).join(' → '))+
     (p.cargo.every(key=>key==='-')?'<small>Survey · carry return fuel</small>':'<small>'+esc(cargo.join(' / '))+'</small>')+'</div>';
 }).join('');
 const jobs=Object.keys(stamps).filter(key=>![keys,GOODS,DEPARTMENTS,REGIONS].some(book=>Object.hasOwn(book,key)));
 return `<article class="page pilot-book" hidden><h2>Shipboard directory</h2>
 <p>Use the screen finder to search by task. Choose Jump to on a deck to open a section. The watch log folds away until a notice changes.</p>
 <div class="places">${screens}</div>
 <h3>Flight computer</h3>${items(Object.keys(keys))}
 <h3>Work</h3>${items(jobs)}
 <h3>Cargo</h3>${items(Object.keys(GOODS))}
 <h3>Departments</h3>${checks(occupations)}
 <details><summary>Show all ${PASSAGES.length} routes, including undiscovered regions</summary>
 <p>Each row lists ports in order. Cargo follows the same order by leg. A dash leaves that leg open. For estimates using your own ship, look up a known route under Pilot’s notes on the Bridge.</p>${checks(trips)}</details>
 </article>`;
}
