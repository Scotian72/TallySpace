// Continue the saved stations past the first day the long campaign permits a colony.
// This deliberately changes to a caretaker policy. No injected cash or supplies.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import Game from '../src/engine/GameSession.js';
import Bot from '../src/testing/AutoplayBot.js';
import { INDUSTRIES } from '../src/data/powerIndustry.js';
const dir=process.argv[2];
if(!dir)throw Error('Pass a directory of power-careers results.');
const read=f=>JSON.parse(fs.readFileSync(dir+'/'+f,'utf8'));
for(const policy of ['invite','open','relief'])for(const name of fs.readdirSync(dir).filter(n=>/^\d+\.json$/.test(n)).sort()){
  const info=read(name);
  if(info.end.elapsed!==7300||!info.end.station||info.end.colony||info.reason)continue;
  const snapshot=read(info.id+'-end.save');
  const bot=new Bot({snapshot,seed:info.seed+500000,style:'careful',trade:info.variant!=='no-trade',workPolicy:'mixed'});
  const s=bot.session,start=s.company.cash;
  assert.equal(s.day,7301);
  const orders=bot.takeActions.bind(bot);
  let date=null,opening=null,firstHold=s.getOutpostView().active.colony?.landingBlocker??null;
  const issued={};
  let first=0,peak=0,offline=0,damaged=0,low=0,sampled=-1;
  const handle=(key,arg)=>{
    const result=s.outpostAction(key,arg);
    if(result.ok)issued[key]=(issued[key]??0)+1;
    return result.ok;
  };
  bot.takeActions=(...args)=>{
    if(!s.guard()&&s.outposts.project?.station?.opened){
      const v=s.getOutpostView().active,c=v.colony;
      if(c?.opened){
        opening??=c.opened;
        if(sampled!==s.day){
          sampled=s.day;
          if(!first)first=c.population;
          peak=Math.max(peak,c.population);
          if(!v.online)offline++;
          if(c.habitat<65)damaged++;
          if(c.approval<=30)low++;
        }
        if(policy!=='invite'&&c.arrivals!=='open')handle('colony-arrivals','open');
        if(policy==='relief'){
          if(c.charter!=='rest')handle('colony-charter','rest');
          if(v.station.payroll.vacancies&&v.online&&v.station.morale>30)handle('station-staff');
        }
      }
      if(c?.built&&!date&&!c.opened&&!c.landingBlocker&&handle('colony-land'))date=s.day;
      if(v.station.integrity<75&&!v.station.repairBlocker)handle('station-repair');
      const tender=v.tenders;
      if(s.company.cash>120000&&tender.cash<12000)handle('tender-fund',Math.max(...tender.funds));
      for(const job of tender.active.filter(j=>j.phase==='open')){
        const offer=job.bids.find(b=>!b.blocker);
        if(offer)handle('tender-award',job.id+':'+offer.id);
      }
      if(s.company.cash>120000&&s.day%7===0&&tender.active.length<3){
        for(const post of tender.posting){
          if(post.lots.length&&!tender.active.some(j=>j.good===post.good)
            &&handle('tender-post',post.good+':'+Math.max(...post.lots)))break;
        }
      }
    }
    return orders(...args);
  };
  const report=bot.run(365);
  assert.deepEqual(report.invariantFailures,[]);
  const g=Game.fromSave(s.toSave()),c=g.outposts.project?.colony;
  for(const [id,a] of Object.entries(g.powers.accounts))assert.equal(a.cash,INDUSTRIES[id].cash+a.sales-a.spending);
  console.log(JSON.stringify({id:info.id,seed:info.seed,day:s.day,stop:report.stopReason,start,cash:s.company.cash,
    policy,first,peak,offline,damaged,low,firstHold,ordered:date,opened:c?.opened??opening,people:c?.population,health:c?.health,stock:c?.stock,departed:c?.departed,arrivals:c?.immigrants,approval:c?.approval,shortages:c?.shortageDays,issued}));
}