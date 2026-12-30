// The reference book is a separate file so none of its imagery is loaded by the game.
import fs from 'node:fs';
import { GAME_VERSION } from '../src/constants.js';
import { FRAMES, SHIP_CLASSES, COMPONENTS } from '../src/data/shipyard.js';
import { systemById } from '../src/data/systems.js';
import { FACTIONS } from '../src/data/factions.js';
import { HULL_LAYOUTS, componentFit } from '../src/data/hullTiers.js';
import { COMPLEMENTS } from '../src/data/shipCompanies.js';
import { BAYS } from '../src/data/drydock.js';
import { topView, metrics } from '../src/ui/Drydock.js';
import { designStats, normalizeDesign } from '../src/engine/ShipBuilder.js';
import { partIcon } from '../src/ui/PartArt.js';

const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const lights = {yard:'Dry dock', flight:'Flight', sunset:'Low sun', alarm:'Red alert'};
const tier = id => HULL_LAYOUTS[id].tier;
const frames = Object.keys(FRAMES).sort((a,b)=>tier(a)-tier(b));
const chapters = [
  ['First flight','picker390','Choose both founders','Pick a portrait for your captain and best friend. Skill choices matter on the first jobs. A new name keeps the same face.'],
  ['Recovery','rescue390','Get the Petrel moving','Use the numbered mounts to price each repair. The main computer is optional. Keep enough for a crew, fuel and wages before deciding whether to sell the survey suite.'],
  ['Work','jobs390','Find a civilian job','Under Contracts, open Ready to fly. Civilian only combines legal transport, exploration and extraction. Rank by cash if the job fails when you are close to missing payroll. Select a row to review the job.'],
  ['Design','dock390','Compare before committing','At the yard, choose a frame and press a mount. Check power and fitting limits as well as price. Keep up to three drafts with your save. Compare them on local contracts. Signing an order costs a deposit.'],
  ['Refit','service390','Work on an existing ship','Select a fitted component and check how long the work takes. A preview is free. Booking a refit ties up the ship and costs money.'],
  ['Flight deck','wing390','Bring the pilot home','Check the fuel forecast for finishing a sortie and compare it with Recall now. A fighter still needs fuel for the journey home.'],
  ['Trade','brokers49','Trade under seal','In Market, put a small sealed lot alongside paid freight. Paying duty covers future inspections of that lot. At a Night desk you can buy unregistered coils, which never qualify for papers. Baffles and a quiet hull reduce risk.'],
  ['Customs','black49','Decide before loading','Compare the shared-trip margin with the cost of flying just for the lot. A seizure costs the lot, a fine and standing. Check the bid again on arrival. Buyers can run out of cash.'],
  ['Supply','order53','Turn salvage into machine parts','Open Commercial relations in Market at Hollow Drift. Buying a lot loads real salvage. Head to Arclight and hand it over in the same panel. The estimate includes one day at berth and outbound fuel. Check the return market before flying home.'],
  ['Captains','assign54','Put the skiff to work','Sign an exclusive agreement and open Assign a captain. Compare the ship’s costs with the guaranteed payment. A costly ship can need more return freight than the market has. Bring a crewed ship to either end of the lane.'],
  ['Limits','active54','Control the cost of an assignment','Set a departure ceiling, a repair threshold and a 28-day allowance. Leave enough cash to buy the next load. A captain can wait for funds and lose the pickup window. Release on arrival lets the current leg finish.'],
  ['Results','result54','What did this ship earn?','Open Last assignment. A full tank at the start can hide a loss. The last line prices the missing fuel at the pickup port. In this run five paid returns helped Juniper Vale earn 4,991 GT after fuel replacement.'],
  ['Hiring','limits390x59','Set a hiring allowance','Under Market → Commercial relations, allow the captain to fill permanent vacancies. Budget for the signing bonus and 28 days of pay. Zero keeps hiring in your hands. After a lost route you can wait for a qualifying job before committing to another salary.'],
  ['Payroll','crew390x59','The first replacement','Juniper recruited Saoirse Sato for 136 GT plus 136 GT a day. That committed 3,944 GT of hiring authority. The ledger shows only money actually paid. The wage continues even when the ship is idle.'],
  ['Both legs','bid390x59','Book a return before departure','The survey pays 5,039 GT on full success. The empty return forecast loses 86 GT. Reserving nine units of medicine for the way back improves the round trip forecast to 1,984 GT. Check the delivery deadline before accepting.'],
  ['Receipt','return390x59','Two legs can have different outcomes','The survey failed but the medicine still reached Kejik Gate on day 146 and paid 2,070 GT. The ledger includes every job since the route was lost. A new offer is already available at this port.'],
  ['Fallback','limits390x58','Before asking for a raise','Set Captain’s limits under Commercial relations. Ask me first keeps launch authority with you. Book within limits lets a captain find a new local job at each stop until the original term ends. Fleet orders can still prevent launch.'],
  ['Job','search390x58','When the buyer switches','Open the HQ decision to see the current offer. A survey here has a positive one-way forecast but would lose money with an empty return. A captain can search from the destination instead.'],
  ['Miss','result390x58','A failed job still costs fuel','The survey failed. Shoestring kept the advance but had used fuel already in her tank. Replacing that fuel put the assignment 2,334 GT in the red.'],
  ['Recovery','earn390x58','Can a displaced captain recover?','In another career Juniper completed sixteen jobs and failed one. This is the result at day 192. Once her search ends, the ship will hold at the last port. Give her another job before berth fees and payroll erase her gains.'],
  ['Terms','asks1280x57','Is the buyer good for it?','In Market → Commercial relations, open Renegotiate supply terms. Compare the number of pickups covered by current cash before asking. Here the buyer could pay for all six at +10%, but only five with the fuel and time package. Closing this panel keeps the current agreement.'],
  ['Raise','accepted390x57','Check the rate after signing','This buyer accepted 5,966 GT for each lot. The one-way estimate includes cargo, fuel and berth costs. Check the captain’s round trip before assigning a ship. Only delivered cargo earns the extra money.'],
  ['Rival','receipt390x57','Who got the work?','The buyer can refuse and stay with you or give the remaining pickups to a competitor. Here Vesta collected on day 109 and delivered on day 111. Rival payments stay off your books. Find your captain another paying job.'],
  ['Relief','choice56','Can the regular ship make it?','Select Cover one pickup in Commercial relations. Compare the earliest pickup to the deadline. Order an overhaul within the repair budget. A relief ship needs its own captain and a berth at the pickup port.'],
  ['Handoff','relief56','Send the other ship','The regular ship keeps its assignment while the relief crew works one round trip. Choose whether relief stays on hold or returns to independent work. Long Harbor delivered in this run but crew and fuel costs put the trip in the red.'],
  ['Hire','delivered56','What did the carrier make you?','Stock and the freight fee come out at loading. Vesta earned the company 1,571 GT on delivery here. The assignment ledger also includes the regular ship’s overhead and overhaul.'],
  ['Loss','failed56','Who takes the loss?','You carry the risk on a subcontracted lot. Vesta lost this shipment, costing the company 3,756 GT and a strike. Two strikes end the agreement.'],
  ['Review','loss55','Should we keep this lane?','Select Review agreement in HQ. See what the captain has earned since assignment and what it will cost to wait. Keep running silences the reminder for seven days. Pickup deadlines still apply. On this run Kejik Gate paid only 1,874 GT for a partial delivery.'],
  ['Alternatives','other55','Price the trip back','Open Review withdrawal and other work. Check the expected one-way net, empty return and success chance together. Accepting the job breaks the agreement and launches one trip. The ship waits for orders at the destination. This Arclight delivery paid the full 4,548 GT.'],
  ['Spare hold','space55','Carry a second load','Allow spare outbound freight in Captain’s limits. The captain tries to fill unused space on the scheduled trip without adding a stop. The buyer’s lot keeps priority. A failed secondary delivery can still harm your reputation.'],
  ['Disputes','claim53','Protect your delivery deadline','Two successful orders can earn exclusive terms. A rival can pay to dispute your paperwork. Let the claim expire, pay for inspection or spend a point of influence. Losing the cargo leaves you responsible for replacing it.'],
  ['Defence','treaty53','Set a guard budget','An industrial ally can send real relief ships to your station. The budget covers the whole treaty. Raising the limit authorizes future launches. Reducing it leaves guards already in flight alone.'],
  ['Loyalty','offer52','Would you match the offer?','A network can pay one of your guard captains to sit out an attack. Open Market → Criminal diplomacy before the due day. Check the takeover odds under Criminal networks. Matching the rival keeps the captain on your side for this attack. The ship still has to survive the fight.'],
  ['Allies','ally52','A guard for a favour','At three trust you can ask a partner for a 42-day alliance. A named ship joins your watch after two days. Fund allied reinforcements before the battle or lose two trust and the alliance.'],
  ['Sources','spy52','Check the name before you use it','Use a source once to divert a raid or call off a pursuit. A quarter of candidates work undercover. A fit signals specialist on the flagship makes identity checks cheaper. Cut contact safely if the check comes back bad.'],
  ['Networks','fleet51','Know who owns a desk','Open Market, then Criminal networks. A leader can divert a ship from guard duty to attack a rival or pursue a courier. Check the ship roster and the next attack date before committing.'],
  ['Dispatch','choice51','Choose your buyer','Carry an inspection roster from Hollow Drift. The original fee is held in reserve. A rival may pay more to stop an attack, at the cost of trust and a possible pursuit. Hand over the case in Market before the deadline.'],
  ['Takeover','control51','Run your own brokerage','Open an outlaw post and challenge a local guard. Drive it off or force a surrender. Watch the Bridge for incoming challenges. Crew and station a ship before an attack, or pay to hire guards. Budget for weekly wages and daily rent.'],
  ['Fences','fence50','Moving a flagged serial','At Hollow Drift, open Market and find Splice Union. Compare the fence bid at Blackline with the seizure risk. A registered wreck can also yield a marked module. At a yard you can pay restitution and install it in a free utility slot.'],
  ['Inspectors','officer50','Who can you trust?','Complete an unfiled delivery or sell a crate to earn trust. Payoffs only cover the named port if you land there next, within six days. An inspector can report you. A routine wanted fine still applies.'],
  ['Registry','audit50','Review a counterfeit sale','At two trust, meet an off-book fleet ship at a Night desk. False papers cover a single sale attempt for 30 days. Review the audit risk and lender deductions at a shipyard before confirming. The ship stays off-book until sold.'],
  ['Colony','watch390','Keep the landing shuttle flying','Check orbit, land and confirmed inbound loads separately. Reserve fuel for the shuttle if necessary. Guards may have to stand down. A willing buyer can only pay you for goods delivered.'],
  ['Crew','people49','The watch roster','Examples of crew portraits at different ages, with different assignments, equipment, fatigue and morale.'],
  ['Kit','locker49','Personal equipment and supplies','Issue equipment in the company locker. Salvage can turn up unusual gear. The last two rows show supplies and trade goods.'],
  ['Systems','systems49','Nine equipment bays','These parts go into the main design. Installation still depends on the hull, available power, yard and clearance.'],
  ['Utilities','utilities48','Add-on modules','Check available utility slots before buying. Some local options are only sold by a particular yard.']
];

function framePage(id) {
  const f=FRAMES[id];
  const example=Object.values(SHIP_CLASSES).find(item=>item.design.frame===id);
  const hold={sprat:'baffled',lantern:'bonded'}[id];
  const d=normalizeDesign(hold?{frame:id,hold}:example?.design??{frame:id});
  const stats=designStats(d), watch=COMPLEMENTS[id];
  const inventory={'Fuel capacity':stats.fuelCapacity,'Racks':stats.fit.racks,'Missiles':stats.missileCapacity,'Drones':stats.droneCapacity,'Probes':stats.probeCapacity,'Power left':stats.power.margin};
  const ratings={...inventory,Cargo:stats.cargoTotal,Bunks:stats.maxCrew,'Speed %':Math.round(stats.speed*100),'Min. crew':stats.minCrew,'Watch staff':watch?watch.service+watch.deck:0,'Fit left':stats.fit.capacity-stats.fit.used};
  const market=f.salvageOnly?'Recovery only · unavailable to order':f.yard?'Yard · '+systemById[f.yard].short:'General shipyards';
  const standing=f.clearance?' · '+FACTIONS[f.clearance.faction].label+' standing '+f.clearance.standing+' · reputation '+f.clearance.reputation:'';
  const mounts=BAYS.map(k=>{
    const part=COMPONENTS[k].options[d[k]];
    const power=k==='reactor'?stats.power.capacity+' output':(stats.power.draw[k]??0)+' power';
    const fit=componentFit(k,d[k]);
    const description=part.name+' · T'+fit.tier+' · '+fit.points+' pt · '+power+'. '+part.blurb;
    return `<li><button data-mount="${k}" data-description="${esc(description)}" aria-pressed="false">${partIcon(k,d[k])}<span><small>${esc(COMPONENTS[k].label)}</small>${esc(part.name)}</span></button></li>`;
  }).join('');
  return `<article data-frame-id="${id}" data-ratings="${esc(JSON.stringify(ratings))}" ${id==='petrel'?'':'hidden'}>
    <div class="split"><div>
      ${Object.keys(lights).map(light=>'<div data-light="'+light+'" '+(light==='yard'?'':'hidden')+'>'+topView(d,{light,job:'inspect'})+'</div>').join('')}
      <div class="metrics">${f.salvageOnly?metrics(stats).replace(/Build<b>[^<]*<\/b>/,'Source<b>Salvage</b>'):metrics(stats)}</div>
      <div class="readout" role="status">Select a mount or its name below to inspect that component.</div>
    </div><div class="caption">
      <small>Tier ${tier(id)} · ${f.length} m · ${f.utilitySlots} utility slots</small>
      <h2>${esc(f.name)}</h2><p>${esc(f.blurb)}</p>
      <p>${stats.minCrew} named crew minimum · ${stats.optimalCrew} ideal${watch?'<br>Support watch of '+watch.service+' hands and '+watch.deck+' on deck':''}</p>
      <div class="metrics stores">${Object.entries(inventory).map(([label,n])=>'<div>'+label+'<b>'+n+'</b></div>').join('')}</div>
      <p class="clearance">${esc(market+standing)}</p><small>Illustrative fit · ${esc(example?.name??'Standard components')}</small>
      <button class="pin">Compare with another hull</button>
      <div class="comparison"></div>
    </div></div><ul>${mounts}</ul></article>`;
}

export function fieldGuide() {
  const gameStyles=fs.readFileSync('style.css','utf8').split('\n').filter(line=>/^\.keel-|^\.deck-bay |^\.fit-icon/.test(line)).join('\n');
  const pages=chapters.map(([label,id,title,text])=>{
    const folder=id.endsWith('59')?'pairs59':id.endsWith('58')?'recovery58':id.endsWith('57')?'terms57':id.endsWith('56')?'cover56':id.endsWith('55')?'reviews55':id.endsWith('54')?'captains54':id.endsWith('53')?'accords53':id.endsWith('52')?'diplomacy52':id.endsWith('51')?'networks51':id.endsWith('50')?'underground50':id.endsWith('49')?'drydock49':'drydock48';
    const bytes=fs.readFileSync('docs/'+folder+'/'+id+'.png').toString('base64');
    return `<article class="page" hidden><h2>${esc(title)}</h2><p>${esc(text)}</p><img class="sheet" src="data:image/png;base64,${bytes}" alt="${esc(label)} reference"></article>`;
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TallySpace · Flight manual</title>
  <style>
  *{box-sizing:border-box}body{margin:0;background:#06101c;color:#e5f2ff;font:16px/1.45 system-ui,sans-serif}main{max-width:1100px;padding:clamp(10px,3vw,32px);margin:auto}
  header,nav,.helm,.modes{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  header{justify-content:space-between;border-top:4px solid #76e8d7;padding:1rem 0}header div{font:bold 14px monospace;color:#8fece1;letter-spacing:.1em}
  h1,h2{font:bold clamp(22px,4vw,32px)/1.2 Consolas,monospace;margin:6px 0;color:#ffce78}
  h2{font-size:clamp(20px,3vw,26px)}p{max-width:72ch;margin:.6rem 0 1rem}
  nav{padding:8px 0 15px;border-bottom:1px solid #325274}
  button,a,select{background:#152b43;color:#e3efff;border:1px solid #416686;padding:.55rem;min-height:43px;font:600 14px system-ui;border-radius:3px;cursor:pointer;text-decoration:none}
  button:hover,a:hover,select:hover{background:#264366}button[aria-pressed=true],a{background:#154453;color:#9dfff2;border-color:#69e8dd}
  .helm{justify-content:space-between;padding:15px 0}select{max-width:100%;min-width:0;width:min(100%,300px);font-size:16px}
  .modes{flex:1;min-width:min(280px,100%)}.modes button{flex:auto;padding:5px}
  .split{display:grid;gap:16px;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}
  .caption{background:#0f2136;border-left:3px solid #64cec8;padding:16px}
  .metrics,ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0;padding:0;list-style:none}
  .metrics div,li{background:#14283d;padding:.5rem;font-size:.9rem;overflow-wrap:anywhere}
  .metrics b{display:block;color:#ffdf9d}.over{color:#ff8e70}ul{margin-top:16px}li{display:flex;gap:10px;align-items:center}
  small{color:#a3c9dc;display:block}footer{border-top:1px solid #335574;color:#abc6d8;margin-top:18px;padding-top:14px;font-size:14px}
  .page{padding:1rem 0}.sheet{display:block;max-width:100%;height:auto;margin:12px auto}.keel-view img{image-rendering:pixelated}
  .stores{margin:12px 0}.stores div{font-size:.8rem;background:#0a192b}
  .comparison p{font-size:14px;color:#a0ede7}.pin{margin-top:.7rem}
  .readout{padding:.7rem;background:#0b2936;color:#9ef5ed;border-left:3px solid #6be1d0;font-size:.92rem}
  .clearance{color:#fbd385;font-weight:600}
  li{padding:0}li button{width:100%;text-align:left;display:flex;align-items:center;gap:.4rem;height:100%;font:inherit}
  .keel-view button.deck-bay[aria-pressed=true],.keel-view button.deck-bay:focus-visible{outline:2px solid #fff4a1;outline-offset:1px;background:#1f4b58}
  ${gameStyles}
  @media(max-width:720px){.split{grid-template-columns:minmax(0,1fr)}ul{grid-template-columns:repeat(2,minmax(0,1fr))}li{font-size:.8rem;gap:5px}li .fit-icon{width:30px}.metrics div{font-size:.8rem}}
  </style>
  <main><header><div>TALLYSPACE · ${esc(GAME_VERSION)}<h1>Flight manual</h1></div><a href="Play%20TallySpace.html">Open game ↗</a></header>
  <nav aria-label="Chapters">${['Ship register',...chapters.map(c=>c[0])].map((name,i)=>'<button aria-pressed="'+(!i)+'">'+name+'</button>').join('')}</nav>
  <section class="page" aria-label="Ship register"><div class="helm"><select aria-label="Hull">${frames.map(id=>'<option value="'+id+'" '+(id==='petrel'?'selected':'')+'>T'+tier(id)+' · '+esc(FRAMES[id].name)+'</option>').join('')}</select>
  <div class="modes">${Object.entries(lights).map(([id,name])=>'<button data-mode="'+id+'" aria-pressed="'+(id==='yard')+'">'+name+'</button>').join('')}</div></div>
  <div aria-live="polite">${frames.map(framePage).join('')}</div></section>${pages.join('')}
  <footer>Offline reference · Examples are independent of your save. Use Download in the game to take your company to another computer.</footer></main>
  <script>
  const all=s=>Array.from(document.querySelectorAll(s));
  function switchTo(group,target){all(group).forEach(b=>b.setAttribute('aria-pressed',b===target))}
  all('nav button').forEach((b,i)=>b.onclick=()=>{switchTo('nav button',b);all('.page').forEach((p,j)=>p.hidden=i!==j)});
  const select=document.querySelector('select');
  let anchor;
  function showDifference(article){
    const out=article.querySelector('.comparison');
    const pin=article.querySelector('.pin');
    pin.textContent=anchor?'Clear comparison':'Compare with another hull';
    out.replaceChildren();
    if(!anchor)return;
    const text=document.createElement('p');
    const first=JSON.parse(anchor.dataset.ratings);
    const changes=Object.entries(JSON.parse(article.dataset.ratings)).filter(([key,n])=>n!==first[key])
      .map(([key,n])=>key+' '+(n>first[key]?'+':'')+(n-first[key]));
    text.textContent=anchor===article?'Choose a second hull above. This fit is the reference.':'Compared with '+anchor.querySelector('h2').textContent+' · '+(changes.join(' · ')||'Same capacities');
    out.appendChild(text);
  }
  all('.pin').forEach(button=>button.onclick=()=>{
    const card=button.closest('article');
    anchor=anchor?null:card;
    showDifference(card);
    if(anchor)select.focus();
  });
  select.onchange=()=>all('[data-frame-id]').forEach(p=>{
    p.hidden=p.dataset.frameId!==select.value;
    if(!p.hidden)showDifference(p);
  });
  select.onchange();
  all('[data-frame-id]').forEach(article=>{
    article.querySelectorAll('[data-arg],[data-mount]').forEach(button=>button.onclick=()=>{
      const key=button.dataset.mount||button.dataset.arg;
      const item=article.querySelector('[data-mount="'+key+'"]');
      article.querySelector('.readout').textContent=item.dataset.description;
      article.querySelectorAll('[data-arg],[data-mount]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.mount||b.dataset.arg)===key));
      if(button.dataset.mount)article.querySelector('.readout').scrollIntoView({block:'nearest'});
    });
  });
  all('[data-mode]').forEach(b=>b.onclick=()=>{switchTo('[data-mode]',b);all('[data-light]').forEach(p=>p.hidden=p.dataset.light!==b.dataset.mode)});
  </script></html>`;
}
