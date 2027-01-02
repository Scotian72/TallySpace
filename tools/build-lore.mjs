// Regenerate the portable questionnaire with the same artwork as the in-game roster.
import {writeFileSync} from 'node:fs';
import {avatar} from '../src/ui/art.js';
import {peoples} from '../src/data/peoples.js';
import {communities,seats,frames,bonusText} from '../src/data/communities.js';

const groups = [
 ['The cluster',[
  ['What do locals call this cluster?'],
  ['Keep the eight peoples and their region, planet and lifespan figures shown above?','Yes','Revise'],
  ['Are those figures typical lifespans or the oldest people can reach?','Typical','Upper limit','Varies'],
  ['Who keeps the gates open?','Local powers','Neutral guild','The Forge','Unknown'],
  ['Who enforces claims on a newly settled world?','First settlers','Regional navy','Treaty court','Nobody'],
  ['Which two powers are closest to war?']
 ]],
 ['The Ark and the derelict',[
  ['How do we spell the human Ark’s name?'],
  ['Keep 2.7 million passengers, 3,500 years in stasis and arrival 163 years ago?','Yes','Revise'],
  ['Keep Golj Prime, Jupitos and Lyrit as the three human seats?','Yes','Revise'],
  ['What caused the human split?','Ark charter','Rationing','Religion','Trade embargo'],
  ['Were the Whalom driven out by the Xeyvox or a separate people called Xeyrox?','Xeyvox','Xeyrox','Disputed'],
  ['Did anyone besides the Whalom crew the derelict before it went dark?','Yes','No','Unknown'],
  ['Whose records might identify the shipbuilder?','Original crew','Later salvagers','The player'],
  ['Could a living Tikah recall the war 317 years ago?','Yes','No','Only in fragments'],
  ['What, if anything, should we see of the Whalom?','Sealed suit','Recovered portrait','No likeness']
 ]],
 ['People and loyalties',[
  ['Keep Svryns, Xeyvox, Brai’le, Tikah, Proti, Tendu and Mubb as written?','Yes','Revise'],
  ['What did the Svryns leave behind?'],
  ['How do Xeyvox queens rule?','One per world','One per hive','One per region'],
  ['Can a Xeyvox officer refuse a queen’s order?','Yes','No','At a price'],
  ['Do Brai’le still fly under their own power?','Yes','Glide only','No'],
  ['How do Tikah pass on memories?','Teaching','Fragments of stone','Shared archives'],
  ['Do Proti gardens share a mind?','Yes','No','Sometimes'],
  ['Why did the Tendu come here?','Refuge','Exploration','Trade','Exile'],
  ['Do free androids have the same rights at every port?','Yes','No'],
  ['Who should be able to captain a ship at the start?','All eight','Include androids','Humans only']
 ]],
 ['Inside a Mubb frame',[
  ['Is six inches the height of a typical adult Mubb?','Yes','No'],
  ['Who builds a first frame?','The pilot','Their family','A guild'],
  ['Why keep the faceplate closed?','Respect','Privacy','Safety','Personal choice'],
  ['What earns a shipmate a glimpse of the pilot?','Trust','A rescue','Shared downtime','No special event'],
  ['What happens if a specialist frame loses power?','Utility mode','Stranded pilot','Emergency battery'],
  ['Can a pilot go to work outside their frame?','Anywhere safe','Only on Mubb decks','No'],
  ['A Mubb custom we should show on the Bridge?']
 ]],
 ['Political register',[
  ['Confirm Arlevak, Brador and Kelorn Inc. as the three Human charters?','Yes','Revise'],
  ['Keep Snphl Exchange as the merchants’ name?','Yes','Revise'],
  ['Do Xeyvo and Vyxe still seat a queen from every colony?','Both','Xeyvo only','Neither'],
  ['Keep Goha’ta, Eghawl and Pratep Order for the Brai’le?','Yes','Revise'],
  ['Does Lanhk publish charts for free after a delay?','Yes','No'],
  ['Should Galan allow foreign ships to land?','Orbit only','With a permit','Open'],
  ['What does the Imperial Tendu synod forbid outsiders from measuring?'],
  ['Can a foreign engineer join the Astral Warrior Empire’s frame guilds?','Yes','No','By invitation'],
  ['Which pairing should have the strongest defence treaty?'],
  ['Which government flag or leader would you change first?']
 ]]
];
const portrait=(species,frame='utility',showPilot=false,size=144)=>avatar({
 species,frame,showPilot,frameCharge:180,name:peoples[species].example,rolePreference:'engineering',morale:80,
 identity:species==='robot'?'Android':undefined
},size);
let count=0;
const questions=groups.map(([title,rows],n)=>`<details ${n?'':'open'}><summary>0${n+1} &nbsp; ${title}</summary>${[...rows,['Corrections or additions for this section']].map(([q,...choices])=>{
 const id='q'+(++count);
 return `<fieldset><legend>${count}. ${q}</legend>${choices.length?choices.map(c=>`<label><input type="radio" name="${id}" value="${c}"><span>${c}</span></label>`).join(''):`<input type="text" name="${id}" maxlength="250" aria-label="${q}" placeholder="A few words…">`}</fieldset>`;
}).join('')}</details>`).join('');
const lineup=Object.entries(peoples).filter(([key])=>key!=='whalom').map(([key,p])=>{
 const c=communities[key],worlds=p.regions.flatMap(r=>seats[r].slice(1));
 return `<article>${portrait(key,key==='mubb'?'engineer':'utility')}<div><h3>${key==='robot'?'Android':p.name}</h3><b>${p.example}</b><p>${c?.trade??'Independent synthetic crew'}</p><small>${c?`${p.regions.length} reg · ${worlds.length} worlds · ${c.life} yr`:'No age limit'}</small></div></article>`;
}).join('');
const page=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TallySpace • Cluster field guide &amp; lore desk</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1120px;background:#07101d;color:#eff6f7;font:17px/1.45 system-ui,sans-serif;color-scheme:dark}
section,form{padding:24px;background:linear-gradient(120deg,#0d2134,#081321);margin-bottom:16px}
h1,h2,h3,summary{font:700 24px/1.18 ui-monospace,Consolas,monospace;margin:0}h1,h2{font-size:32px;margin:6px 0 18px;letter-spacing:-1px}
b,small{font:600 14px/1.4 Consolas,monospace;color:#91e5dc}small{color:#bad0e2;display:block}header{color:#ffc676;letter-spacing:2px;font:700 14px Consolas,monospace;border-left:6px solid;padding-left:10px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
article,figure{margin:0;background:#13263b;border:1px solid #34526b;border-top:3px solid #69cfc6;padding:12px;text-align:center}
article p{font-size:15px;margin:4px 0 6px;color:#e4edf6}svg{display:block;margin:0 auto 10px;max-width:100%;height:auto;image-rendering:pixelated}
#mubb{background:linear-gradient(122deg,#10263b,#181c30)}figure{flex:1;min-width:0;border-top-color:#ffb661}figure b{color:#ffc676;font-size:16px}figure p{margin:6px 0 0} .pair{display:flex;gap:10px}
nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px;background:#0b1b2d}nav b{margin-right:auto}
nav a,button,.load,label span{font:600 16px system-ui;display:inline-block;background:#1d3851;color:#f4fafc;padding:11px 13px;border:1px solid #53799a;cursor:pointer;border-radius:4px;text-decoration:none}
button.primary,label input:checked+span{background:#89e6d4;color:#061728}input[type=radio],#load{position:absolute;width:1px;height:1px;opacity:0}label input:focus-visible+span,.load:focus-within,button:focus-visible{outline:3px solid #ffc876}label span{margin:4px 6px 4px 0}
details{border-top:1px solid #42617b;padding:16px 0}summary{cursor:pointer;color:#a2efe3;font-size:20px}fieldset{border:0;margin:18px 0;padding:0;min-width:0}legend{padding:0;margin-bottom:4px}input[type=text]{padding:12px;border:1px solid #507597;width:100%;font:inherit;background:#071321;border-radius:4px}
#status{padding:10px 0;min-height:42px;color:#ffc676}.actions{position:sticky;bottom:0;border-top:1px solid #336580}#frames{margin-top:14px}#frames figure{background:none;padding:8px;border:0}#frames figure svg{width:96px}
@media(max-width:720px){section,form{padding:12px}.grid{grid-template-columns:1fr}article{display:flex;align-items:center;text-align:left;gap:14px}article svg{width:96px;margin:0;flex-shrink:0}h1,h2{font-size:26px}figure{padding:6px}figure p{font-size:14px}nav{padding:8px}#frames{grid-template-columns:repeat(2,1fr)}nav a,button,.load{padding:11px 8px;font-size:15px}}
</style>
<nav><b>TALLYSPACE / 3.10</b><a href="#mubb">Mubb</a><a href="#questions">Answer questions ↓</a></nav>
<section id="lineup"><header>CREW RECORDS &nbsp; / &nbsp; TALLYSPACE 3.10</header><h1>Peoples of the cluster</h1><div class="grid">${lineup}</div></section>
<section id="skills"><header>FOUNDERS &amp; CREW &nbsp; / &nbsp; 3.10</header><h2>20% per species</h2>
<p>Each background has the same total. Human cross-training adds 5% to course effort outside a personal talent. Equipment and experience are separate.</p>
${Object.entries(communities).map(([id,c])=>`<p><b>${peoples[id].name}</b><br>${bonusText(c.bonus)}</p>`).join('')}</section>
<section id="mubb"><header>ENGINEERING &nbsp; / &nbsp; MUBB</header><h2>Pimi Rook • Two views, one engineer</h2>
<div class="pair"><figure>${portrait('mubb','engineer',false,336)}<b>ON DUTY</b><p>Powered engineering frame</p></figure>
<figure>${portrait('mubb','engineer',true,336)}<b>OUT OF FRAME</b><p>Six inches tall · enlarged view</p></figure></div>
</section>
<section><header>WORKSHOP</header><h2>Specialist frames</h2><p>Powered frames replace the utility allocation. The 20% total stays fixed. Running out of charge restores ${bonusText(frames.utility.bonus)}.</p><div class="grid" id="frames">${Object.entries(frames).slice(1).map(([id,f])=>`<figure>${portrait('mubb',id,false,96)}<b>${f.name}</b><small>${f.price.toLocaleString('en-US')} GT</small><small>${bonusText(f.bonus)}</small></figure>`).join('')}</div>
<p>The Whalom fled the cluster centuries ago. Their likeness remains open for your story. The android here represents independent synthetics. Task robots use model ratings.</p></section>
<form id="questions"><header>AUTHOR’S COPY &nbsp; / &nbsp; OFFLINE</header><h2>Set the lore</h2><p>Skip anything. Use the last box in each section for corrections. This file tries to remember answers in this browser. Save a copy to move them between devices or send them back in chat.</p>
${questions}
<label class="load">Load saved answers<input type="file" id="load" accept=".json"></label>
<div role="status" id="status"></div>
<nav class="actions"><b id="progress"></b><button type="button" id="copy">Copy</button><button type="button" class="primary" id="save">Save answers</button></nav></form>
<script>
const form=document.querySelector('form'),key='tallyspace.lore.390',items=[...form.querySelectorAll('fieldset')],statusBox=document.querySelector('#status');
form.onsubmit=e=>e.preventDefault();
function rows(){return items.map((el,i)=>({question:el.querySelector('legend').textContent,answer:form.elements.namedItem('q'+(i+1)).value.trim()}))}
function changed(){
 const answers=rows();
 document.querySelector('#progress').textContent=answers.filter(r=>r.answer).length+' / '+items.length;
 try{localStorage.setItem(key,JSON.stringify(answers))}catch{statusBox.textContent='Browser storage unavailable. Save a copy before closing.'}
}
function restore(s){
 const a=JSON.parse(s);if(!Array.isArray(a)||a.length!==items.length||rows().some((r,i)=>r.question!==a[i]?.question||typeof a[i].answer!=='string'))throw Error();
 form.reset();a.forEach((r,i)=>{form.elements.namedItem('q'+(i+1)).value=r.answer.slice(0,250)});changed()
}
try{const prior=localStorage.getItem(key);if(prior)restore(prior)}catch{}
form.oninput=changed;changed();
document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(rows(),null,2)],{type:'application/json'}));a.download='TallySpace-lore.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
document.querySelector('#load').onchange=async e=>{try{restore(await e.target.files[0].text());statusBox.textContent='Answers loaded.'}catch{statusBox.textContent='Choose an answers file from this edition.'}e.target.value=''};
document.querySelector('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(rows().filter(r=>r.answer).map(r=>r.question+' — '+r.answer).join('\\n'));statusBox.textContent='Copied. Paste your answers in chat.'}catch{statusBox.textContent='Clipboard unavailable. Use Save answers.'}};
</script></html>`;
writeFileSync(new URL('../docs/Cluster-Lore.html',import.meta.url),page);
console.log('Created portable guide with '+count+' prompts');