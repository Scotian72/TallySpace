// node tools/balance383.mjs ../Balance383/baseline ../Balance383/round1 ../Balance383/round2 ../Balance383/verified
// Supply individual directory names in order. Add --csv=path for the complete panel.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
const output=args.find(x=>x.startsWith('--csv='))?.slice(6);
// --economics appends the v3.8.4 fields without changing v3.8.3 exports.
const economics=args.includes('--economics');
const cluster=args.includes('--cluster');
function clusterAccounts(s,p) {
  const book=p?.station?.machining;
  const desks=Object.entries(s.specialistWork.accounts).filter(([key])=>key.endsWith('/salvager')).map(([,a])=>a);
  const staff=[...s.company.crew,...s.fleet.flatMap(e=>e.crew)];
  const departures=s.crewDepartures.cases;
  return {
    site:p?.port,pumps:book?.lots??0,pumpSales:book?.gross??0,pumpPay:book?.wages??0,
    salvageJobs:total(desks.map(a=>a.completed)),salvageRivals:total(desks.map(a=>a.rivalWins??0)),
    salvageRivalFees:total(desks.map(a=>a.rivalPaid??0)),
    quits:s.stats.crewQuit,hires:s.stats.hires,
    filedRetirements:count(departures,c=>c.reason==='retired'),
    filedWalkouts:count(departures,c=>c.reason==='arrears'),
    filedRivalMoves:count(departures,c=>c.reason==='rival'),
    ...Object.fromEntries(['human','insectoid','reptilian','avian','rock'].map(key=>
      [key,count(staff,c=>c.species===key&&!c.specialistId)]))
  };
}
const roots=args.filter(x=>!x.startsWith('--'));
assert.ok(roots.length,'Supply one or more power-careers directories');
const horizon=18250;
const median=a=>a.length?Math.round((a.sort((x,y)=>x-y)[(a.length-1)>>1]+a[a.length>>1])/2):null;
const costs=['station','colony','repairs','supplies','freight','watch'];
const net=a=>a.sales-costs.reduce((sum,k)=>sum+a[k],0);
const total=a=>a.reduce((x,y)=>x+y,0);
const count=(a,f)=>a.filter(f).length;
function accounts(s,p,r){
  const work=Object.values(s.specialistWork.accounts);
  const q=p?.station?.canning, book=p?.accounts;
  const annual=book?.historyFrom && s.day-book.historyFrom>=364 ?
    book.rows.filter(t=>t.day>s.day-365) : null;
  const mine=r.economy.mine;
  const term=s.frontierFreight.lease;
  return {
    licenceDay:s.gateLicence?.day,desks:work.length,
    repairSpend:s.stats.lifetime.repair,wages:s.stats.lifetime.wages,
    hullsLost:r.report.flagshipsLost,overhaulsOnFile:[...s.ships,...s.fleet.map(e=>e.ship)].filter(e=>e.overhauledDay).length,
    specialistPaid:total(work.map(a=>a.paid)),rivalOrders:total(work.map(a=>a.rivalWins??0)),
    rivalFees:total(work.map(a=>a.rivalPaid??0)),lostAgreements:r.report.agreementsLost,
    miningTons:mine?.tons,standby:mine?.standby,
    combined:mine?mine.net+mine.side-mine.standby:null,
    localOre:s.mining.kilns['tern-kilns']?.line?.localOre,
    lots:q?.lots??0,packRevenue:q?.gross??0,packWages:q?.wages??0,withheld:q?.tax??0,
    annualNet:annual?total(annual.map(net)):null,annualSales:annual?total(annual.map(t=>t.sales)):null,
    annualGuard:annual?total(annual.map(t=>t.watch)):null,annualFreight:annual?total(annual.map(t=>t.freight)):null,
    charterLoads:term?.loads??0
  };
}
function load(root,id){
  const prefix=path.join(root,String(id));
  if(!fs.existsSync(prefix+'.json'))return;
  const read=s=>JSON.parse(fs.readFileSync(prefix+s,'utf8'));
  const r=read('.json'),s=read('-end.save'),m=r.milestones;
  assert.equal(r.id,id);
  assert.equal(s.day-1,r.end.elapsed);
  assert.equal(r.days,horizon);
  assert.equal(r.seed,3757501+1223*id);
  assert.ok(r.delegate && r.builders && r.fallback && !r.paced);
  assert.equal(r.end.cash,s.company.cash);
  const ships=s.fleet, aux=ships.map(e=>e.totals.income-e.totals.costs);
  assert.equal(total(aux),r.report.fleetProfit);
  const finished=s.day-1===horizon && s.status!=='lost';
  const p=Object.values(s.outposts.projects)[0],c=p?.colony;
  const residential=!!c?.opened;
  const independent=ships.filter(e=>!p?.orders[e.id]);
  const viable=residential && finished && c.population>=16 && c.health>=60 &&
    c.approval>=50 && !p.arrears && !r.end.arrears;
  return {
    round:path.basename(root),id,seed:r.seed,policy:r.profile,variant:r.variant,origin:r.founding,
    days:r.end.elapsed,finished:+finished,reason:r.report.stopReason,cash:r.end.cash,
    loan:r.loan,arrears:r.end.arrears,daysInDebt:s.stats.daysInDebt,peak:r.maxShips,owned:r.end.ships,
    recovered:m.rescued,hq:m.hq,third:m.hulls3,fifth:m.hulls5,tenth:m.hulls10,
    auxiliary:aux.length,positive:count(aux,n=>n>0),fleetNet:total(aux),
    independent:independent.length,earning:count(independent,e=>e.totals.income>e.totals.costs),
    shortCrew:count(ships,e=>e.crew.length<e.ship.minCrew),empty:count(ships,e=>!e.crew.length),
    station:p?.station?.opened,staff:p?.station?.staff,started:c?.started,work:c?.built?1008:c?.construction?.days,
    colony:c?.opened,site:p?.port,people:c?.population,health:c?.health,approval:c?.approval,viable:+viable,
    siteNet:p?net(p.accounts.totals):null,capital:p?.accounts.totals.capital,
    shortageDays:c?.shortageDays,settledDays:residential?s.day-c.opened:0,
    receipts:p?.accounts.totals.sales,freight:p?.accounts.totals.freight,guard:p?.accounts.totals.watch,
    soldPairs:p?.station?.provisionLots??0,soldParts:p?.station?.dockSales??0,
    last56:p?total(p.accounts.rows.filter(t=>t.day>s.day-56).map(net)):null,
    last28:p?total(p.accounts.rows.filter(t=>t.day>s.day-28).map(net)):null,
    ports:r.ports.length,missions:r.report.missionsSucceeded,visits:r.economy.visits,
    mining:r.economy.mine?.net,side:r.economy.mine?.side,flags:r.flags.length,...(economics?accounts(s,p,r):{}),...(cluster?clusterAccounts(s,p):{})
  };
}
function summarize(rows){
  const surviving=rows.filter(x=>x.finished);
  const metrics={n:rows.length,alive:surviving.length,medianGT:median(surviving.map(r=>r.cash)),
    year1:count(rows,r=>r.days>=365),year5:count(rows,r=>r.days>=1825),
    year20:count(rows,r=>r.days>=7300),third:count(rows,r=>r.peak>=3),
    five:count(rows,r=>r.peak>=5),ten:count(rows,r=>r.peak>=10),
    fleets:count(rows,r=>r.auxiliary),profitable:count(rows,r=>r.fleetNet>0),
    stations:count(rows,r=>r.station),starts:count(rows,r=>r.started),colonies:count(rows,r=>r.colony),
    viable:count(rows,r=>r.viable),surplus:count(rows,r=>r.viable && r.last28>0),
    empty:total(rows.map(r=>r.empty)),short:total(rows.map(r=>r.shortCrew)),
    profitableShips:total(rows.map(r=>r.positive)),ships:total(rows.map(r=>r.auxiliary)),
    earners:total(rows.map(r=>r.earning)),offSite:total(rows.map(r=>r.independent)),
    flags:total(rows.map(r=>r.flags)),
    ...(economics?{annualBooks:count(rows,r=>r.viable && r.annualNet!=null),annualProfit:count(rows,r=>r.viable && r.annualNet>0),lifetimeProfit:count(rows,r=>r.viable && r.siteNet>0),
      packs:total(rows.map(r=>r.lots)),challenged:count(rows,r=>r.rivalOrders),rivalWins:total(rows.map(r=>r.rivalOrders)),
      oreMedian:median(rows.filter(r=>r.miningTons).map(r=>r.mining)),
      sideMedian:median(rows.filter(r=>r.miningTons).map(r=>r.side-r.standby))}:{})};
  return metrics;
}
const panel=roots.map(root=>{
  const ids=args.includes('--survey-pair')?Array.from({length:10},(_,i)=>i*10+2):Array.from({length:100},(_,i)=>i);
  const rows=ids.map(i=>load(root,i)).filter(Boolean);
  if(output)assert.equal(rows.length,ids.length);
  if(args.includes('--detail'))for(const [name,a] of Map.groupBy(rows,r=>r.policy))
    console.log(name,JSON.stringify(summarize(a)));
  console.log(root,JSON.stringify(summarize(rows)));
  return rows;
});
for(const rows of panel.slice(1)){
  const base=new Map(panel[0].map(r=>[r.id,r]));
  let gained=[],lost=[],delta=[];
  for(const x of rows){
    const b=base.get(x.id);
    if(!b)continue;
    assert.equal(b.seed,x.seed);
    assert.equal(b.policy,x.policy);
    if(x.finished>b.finished)gained.push(x.id);
    if(x.finished<b.finished)lost.push(x.id);
    if(x.finished && b.finished)delta.push(x.cash-b.cash);
  }
  console.log(rows[0]?.round,{gained,lost,paired:delta.length,medianChange:median(delta),richer:count(delta,n=>n>0),poorer:count(delta,n=>n<0)});
}
if(output){
  const all=panel.flat(),csv=x=>x==null?'':typeof x==='string'?'"'+x.replaceAll('"','""')+'"':String(x);
  fs.writeFileSync(output,[Object.keys(all[0]).join(','),...all.map(x=>Object.values(x).map(csv).join(','))].join('\n')+'\n');
}
