// Standalone recognition guide. All flags, uniforms and company marks come
// from the same functions and sources as the live atlas.
import {readFileSync} from 'node:fs';
import {governments,industries} from '../src/data/sovereigns.js';
import {peoples} from '../src/data/peoples.js';
import {firms} from '../src/engine/ClusterCouncil.js';
import {insignia,portrait,livery,orbital,recognition} from '../src/ui/Heraldry.js';
import {GAME_VERSION} from '../src/constants.js';

const sheet=id=>'data:image/png;base64,'+readFileSync(new URL('../assets/'+id+'310.png',import.meta.url)).toString('base64');
const symbols=['Ark keel','Naval chevrons','Split K','Exchange ledgers','Crowned hive','Free queen','Open wings','Forged E','Talon helm','Twin peaks','Sight star','Seed leaves','Root cutting','Measured orbit','Frame gauntlet'];
export function flagBook(){
 const title=(n,t)=>`<header><span>TALLYSPACE / ${GAME_VERSION}</span><h1>${t}</h1><b>${n} / 05</b></header>`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TallySpace · Flag book</title><style>
*{box-sizing:border-box}body{background:#05121f;color:#f8f3df;font:16px/1.3 system-ui;margin:0}
nav,section{max-width:1200px;margin:auto;padding:22px;background:#0a1929}
nav,header,.wrap{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
a,small,span,b,h2{color:#95e0da;font:bold 15px/1.4 monospace}
a{padding:9px}h1,h2,p{margin:0}h1{font:700 26px monospace}header{justify-content:space-between;border-bottom:2px solid #346276;padding:4px 0 17px;margin-bottom:18px}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}article{padding:12px;background:#11283c;text-align:center}
article>svg{width:100%;display:block;margin-bottom:8px}strong{font-size:17px;display:block}small{font-weight:500;display:block}h2{text-transform:uppercase;margin:16px 0 5px}
#houses .seal{width:68px;margin:auto}#houses article{padding:6px}#houses strong{font-size:14px}
.council-face,.pier-art{width:100%;aspect-ratio:1;display:block;image-rendering:pixelated;margin-bottom:8px}
.council-face{background:url(${sheet('Council')}) 0 0/500% 300%}
.pier-art{background:url(${sheet('Ports')}) 0 0/400% 200%}
#ports .grid{grid-template-columns:repeat(4,1fr)}#faces .seal{width:38px;margin:0}
#faces .wrap{justify-content:center;gap:6px;font-size:14px}
#faces strong{font-size:16px;margin:5px 0}section{margin-bottom:18px}
@media(max-width:970px){.grid,#ports .grid{grid-template-columns:repeat(3,1fr)}}
@media(max-width:680px){.grid,#ports .grid{grid-template-columns:repeat(2,minmax(0,1fr))}section,nav{padding:12px}article{padding:6px}small{font-size:13px}strong{font-size:15px}h1{width:100%;order:1}#faces .wrap{display:block}#faces .seal{display:block;margin:auto}}
#fleets .grid{grid-template-columns:repeat(3,1fr)}
.ship-id{margin:0 auto}.ship-id span{display:block;background:url(${sheet('Operators')}) 0 0/300% 200%;aspect-ratio:1;image-rendering:pixelated}
figcaption{color:#a3e2db;font:600 16px monospace;padding:8px 0}
@media(max-width:680px){#fleets .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style><nav><a href="#flags">Flags</a><a href="#faces">Leaders</a><a href="#houses">Companies</a><a href="#ports">Station families</a><a href="#fleets">Working ships</a></nav>
<section id="flags">${title('01','Flags of the cluster')}<div class="grid">${governments.map(g=>`<article>${insignia(g,true)}<strong>${g.name}</strong><small>${symbols[g.index]}</small></article>`).join('')}</div></section>
<section id="faces">${title('02','Heads of government')}<div class="grid">${governments.map(g=>`<article>${portrait(g)}<div class="wrap">${insignia(g,true)}${g.name}</div><strong>${g.leader}</strong><small>${g.capital}</small></article>`).join('')}</div></section>
<section id="houses">${title('03','House marks')}${industries.map(k=>`<h2>${k}</h2><div class="grid">${firms.filter(m=>m.sector===k).map(m=>`<article>${livery(m)}<strong>${m.name}</strong></article>`).join('')}</div>`).join('')}</section>
<section id="ports">${title('04','Orbital architecture')}<div class="grid">${governments.filter((g,i)=>governments.findIndex(a=>a.species===g.species)===i).map(g=>`<article>${orbital(g)}<strong>${peoples[g.species].name}</strong><small>${g.capital}</small></article>`).join('')}</div></section>
<section id="fleets">${title('05','Working ships')}<div class="grid">${industries.map((k,i)=>`<article>${recognition(firms[5*i])}<strong>${k}</strong></article>`).join('')}</div></section></html>`;
}
