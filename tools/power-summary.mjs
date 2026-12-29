// Summarize only completed, validated Normal careers. Write one row per
// career and per faction without copying user saves or crew names.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { towns } from '../src/engine/Territory.js';
import { INDUSTRIES } from '../src/data/powerIndustry.js';
const [root='../QA-Factions/careers31',csv]=process.argv.slice(2);
const files=fs.readdirSync(root);
const all=files.filter(f=>/^\d+\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(root+'/'+f))).sort((a,b)=>a.id-b.id);
const keys=Object.keys(INDUSTRIES);
const count=(a,f)=>a.filter(f).length;
const sum=(a,f)=>a.reduce((n,x)=>n+(f(x)??0),0);
function median(values){
  const a=values.sort((a,b)=>a-b);
  return a.length?Math.round((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2):null;
}
const fieldNames=['ships','cash','wins','openings','failures','shortMonths','reliefUsed','people','staff','arrears','peak','lost','takeovers','activeTowns'];
const rows=[['career','seed','policy','variant','elapsed','outcome','balance_GT','wages_due_GT','ships','HQ_day','third_ship_day',
  'rival_day','station_day','pact_day','first_investor','minimum_active','active_towns','abandonments','guard_hires','guard_fees_GT','surveys','failed_surveys',
  'second_town_day','third_town_day','transfer_day','downturns','down_months','closures_during_downturns','takeovers_during_downturns','overextended_months',
  'first_petition_day','petitions','hull_service_GT','tenders','bids','awards','managed_at_end','ore_sold','core_surveys','extra_ore','ore_gross_GT','ore_cost_GT','setup_GT','ore_margin_GT','other_jobs','other_margin_GT','standby_GT',
  'peak_cash_GT','closure','concession_port','management_days','purchase_GT','sales_GT','operation_GT','concession_net_GT','settlers',
  'first_supply_order','ship_deliveries','units_by_fleet','supply_cost_GT','return_sales_GT','supply_net_GT','repair_visits','visiting_work_GT','wreck_recovered_day',
  ...keys.flatMap(id=>fieldNames.map(f=>id+'_'+f))]];
for(const r of all){
  const {id,milestones:m,end:e,accounts}=r;
  assert.deepEqual(r.flags,[],'Inspect flags in career '+id);
  assert.ok(e.elapsed===r.days||r.reason,'Incomplete career '+id);
  for(const k of keys){
    const a=accounts[k];
    assert.equal(a.cash,INDUSTRIES[k].cash+a.sales-a.spending,k+' treasury in career '+id);
  }
  const save=JSON.parse(fs.readFileSync(root+'/'+id+'-end.save'));
  const d=save.powers.concession,c=d?.town;
  const closure=r.reason==='bankrupt'?(save.wageNotice?.due===save.day?'wages':save.overdraftDays>=7?'overdraft':save.debtRecovery.opened?'default':'other'):null;
  r.closure=closure;
  r.net=c && c.earned-c.spent-d.price;
  assert.equal(save.company.cash,e.cash);
  assert.equal(save.day,e.elapsed+1);
  assert.equal(Object.values(accounts).reduce((n,a)=>n+a.lost-a.takeovers,0),save.powers.awards);
  rows.push([id,r.seed,r.profile,r.variant,e.elapsed,e.elapsed===r.days?'horizon':r.reason,e.cash,e.arrears,e.ships,m.hq,m.ship3,
    m.rival,e.station,m.pact,r.first,r.minimum,count(Object.values(accounts).flatMap(towns),t=>t.people),
    sum(Object.values(accounts),a=>a.failures),r.economy.hired,r.economy.coverFees,Object.keys(r.scouts?.reports??{}).length,r.scouts?.failures??0,
    m.multi,m.triple,m.transfer,r.economy.downturns,r.economy.months,r.economy.lossesInSlump,r.economy.transfersInSlump,r.economy.overstretched,
    m.petition,r.economy.petitions,r.economy.service,r.economy.reviews,r.economy.bids,r.economy.awards,r.economy.retained,
    ...['tons','cores','extra','gross','cost','setup','net','jobs','side','standby'].map(k=>r.economy.mine?.[k]),
    save.stats.peakCash,closure,c?.port,c && save.day-c.transferred,d?.price,c?.earned,c?.spent,r.net,c?.people,
    m.haul,d?.trips,d?.delivered,d?.freight,d?.sales,d && d.sales-d.freight,r.economy.visits,r.economy.visitIncome,m.rescued,
    ...keys.flatMap(k=>fieldNames.map(f=>f==='activeTowns'?count(towns(accounts[k]),t=>t.people):
      accounts[k][f]??sum(towns(accounts[k]),t=>t[f])))]);
}
const full=all.filter(r=>r.end.elapsed===r.days);
const groups=['all',...new Set(all.map(r=>r.profile))];
function outcome(runs){
  return [runs.length,count(runs,r=>r.end.elapsed===r.days),count(runs,r=>r.reason==='bankrupt'),
    count(runs,r=>r.end.arrears),count(runs,r=>r.milestones.hq),count(runs,r=>r.milestones.ship3),
    count(runs,r=>r.milestones.rival),count(runs,r=>r.end.station),count(runs,r=>r.milestones.pact),median(runs.map(r=>r.end.cash))];
}
console.log('policy n full broke arrears HQ third rivals station alliance medianGT');
for(const group of groups) console.log(group,...outcome(all.filter(r=>group==='all'||r.profile===group)));
console.log('id full_active full_median_ships full_at_7_ships full_median_cash first opened closed occupied short_months charters_used peak_2 peak_3 takeovers lost');
for(const k of keys){
  const a=full.map(r=>r.accounts[k]), b=all.map(r=>r.accounts[k]);
  console.log(k,count(a,v=>v.ships),median(a.map(v=>v.ships)),count(a,v=>v.ships===7),median(a.map(v=>v.cash)),
    count(all,r=>r.first===k),sum(b,v=>v.openings),sum(b,v=>v.failures),count(b.flatMap(towns),v=>v.people),sum(b,v=>v.shortMonths),sum(b,v=>v.reliefUsed),
    count(b,v=>v.peak>=2),count(b,v=>v.peak===3),sum(b,v=>v.takeovers),sum(b,v=>v.lost));
}
const powers=all.flatMap(r=>Object.values(r.accounts));
console.log({activeLow:Math.min(...all.map(r=>r.minimum)),opened:sum(powers,a=>a.openings),
  closed:sum(powers,a=>a.failures),hit:count(all,r=>Object.values(r.accounts).some(a=>a.failures)),
  occupied:count(powers.flatMap(towns),c=>c.people),short:sum(powers,a=>a.shortMonths),
  hires:sum(all,r=>r.economy.hired),fees:sum(all,r=>r.economy.coverFees),
  surveys:sum(all,r=>Object.keys(r.scouts?.reports??{}).length),failedSurveys:sum(all,r=>r.scouts?.failures),
  worldsMulti:count(all,r=>r.milestones.multi),worldsThree:count(all,r=>r.milestones.triple),
  transfers:sum(powers,a=>a.takeovers),worldsTransferred:count(all,r=>r.milestones.transfer),
  downturns:sum(all,r=>r.economy.downturns),downMonths:sum(all,r=>r.economy.months),
  totalMonths:sum(all,r=>Math.floor(r.end.elapsed/28)),closuresInSlump:sum(all,r=>r.economy.lossesInSlump),
  transfersInSlump:sum(all,r=>r.economy.transfersInSlump),
  seedCount:new Set(all.map(r=>r.seed)).size});
const mine=all.filter(r=>r.economy.mine).map(r=>r.economy.mine);
console.log({
  lateFailures:count(all,r=>r.reason==='bankrupt' && r.end.elapsed>=3650),
  bankruptCareers:all.filter(r=>r.closure).map(r=>[r.id,r.end.elapsed,r.closure]),
  petitions:sum(all,r=>r.economy.petitions),companiesPetitioned:count(all,r=>r.economy.petitions),
  bills:median(full.map(r=>r.economy.service)),fullArrears:count(full,r=>r.end.arrears),
  reviews:sum(all,r=>r.economy.reviews),bids:sum(all,r=>r.economy.bids),awards:sum(all,r=>r.economy.awards),
  held:sum(all,r=>r.economy.retained),paidOff:count(all,r=>r.net>0),
  medianOre:median(mine.map(m=>m.net)),medianDrilled:median(mine.filter(m=>m.cores).map(m=>m.net)),
  oreProfit:count(mine,m=>m.net>0),sideProfit:count(mine,m=>m.side>m.standby),
  combinedProfit:count(mine,m=>m.net+m.side>m.standby)
});
if(csv){
  assert.equal(files.some(f=>f.endsWith('.error')),false);
  assert.deepEqual(all.map(r=>r.id),Array.from({length:100},(_,i)=>i));
  assert.equal(new Set(all.map(r=>r.seed)).size,100);
  assert.ok(all.every(r=>r.days===7300));
  fs.writeFileSync(csv,rows.map(row=>row.join(',')).join('\n')+'\n');
}
