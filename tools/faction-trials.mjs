// Matched economic stress test. Advance industrial periods, not flight days.
// The frontier and the earned alliance are prepared to exercise late play.
import assert from 'node:assert/strict';
import { newTestGame } from './helpers.mjs';
import { FACTION_IDS } from '../src/data/factions.js';
import { powerDay, powerProblems, issueMaterials } from '../src/engine/PowerIndustry.js';
import { COMPANY_SITE } from '../src/data/companyDevelopment.js';

import { towns } from '../src/engine/Territory.js';
import {normalStock} from '../src/engine/Trade.js';
import { INDUSTRIES } from '../src/data/powerIndustry.js';
const n=Number(process.argv[2]??100);
for(const alliance of [false,true]){
  const totals=Object.fromEntries(FACTION_IDS.map(k=>[k,{active:0,maxFleet:0,cash:0,founded:0,procurement:0,downs:0,metal:0}]));
  for(let i=0;i<n;i++){
    const s=newTestGame({seed:370240+i*131});
    s.outposts.races['veil-sluice']={claimed:true,rival:'Independent carrier',due:1};
    s.development.stage=COMPANY_SITE.work.length;
    s.company.cash=1000000;
    const id='consortium';
    s.factions.standing[id]=80;
    if(alliance){
      assert.ok(s.industrialAction('ally',id).ok);
      assert.ok(s.industrialAction('repeat',id,COMPANY_SITE.port).ok);
    }
    for(let period=1;period<=260;period++){
      s.day=period*28+1;
      // The calendar skips market drift here. Restore normal availability.
      for(const {home} of Object.values(INDUSTRIES))
        for(const good of ['food','water','parts','medicine'])s.market.stations[home][good].stock=normalStock(home,good);
      powerDay(s,{explore:false});
      if(alliance){
        // Model a yard using one lot per period. Settle each delivery.
        s.day+=9;
        powerDay(s,{explore:false});
        issueMaterials(s,COMPANY_SITE.port,'metals',12);
      }
      assert.deepEqual(powerProblems(s),[]);
      for(const id of FACTION_IDS){
        const a=s.powers.accounts[id];
        if(period>13 && a.ships && a.ships<7 && a.cash>=230000)totals[id].procurement++;
        assert.equal(a.cash, (INDUSTRIES[id].cash+a.sales-a.spending));
      }
    }
    for(const k of FACTION_IDS){
      const a=s.powers.accounts[k],t=totals[k];
      if(a.ships)t.active++;
      if(a.ships===7)t.maxFleet++;
      t.founded+=towns(a).filter(c=>c.people).length;
      t.cash+=a.cash;
      t.downs+=a.downs;
      t.metal+=a.supplied;
    }
  }
  for(const t of Object.values(totals)){
    t.cash=Math.round(t.cash/n);
    t.procurement=Math.round(100*t.procurement/(247*n));
  }
  console.log(alliance?'Repeat metal supply':'No alliance');
  console.table(totals);
}
