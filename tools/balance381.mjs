// Summarize a power-careers cohort. Don't silently discard failures or replace
// bankrupt entrants with survivors. All money columns use Galactic Tallies.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [root,output]=process.argv.slice(2);
if(!root)throw Error('Supply the directory of 100 raw career files.');
const read=f=>JSON.parse(fs.readFileSync(root+'/'+f,'utf8'));
const runs=[];
const expense=['station','colony','repairs','supplies','freight','watch'];
for(let id=0;id<100;id++){
  if(!fs.existsSync(root+'/'+id+'.json')){
    if(output)throw Error('Missing career '+id);
    continue;
  }
  const r=read(id+'.json'),s=read(id+'-end.save'),e=r.end,m=r.milestones;
  assert.equal(r.id,id);
  assert.equal(r.days,18250);
  assert.equal(r.seed,3757501+1223*id);
  assert.equal(e.elapsed,s.day-1);
  assert.equal(e.cash,s.company.cash);
  assert.ok(r.delegate);
  if(r.flags.length)console.error(id,r.flags.slice(0,3));
  const sites=r.settlements.filter(p=>p.opened);
  const p=sites[0],a=p?.accounts;
  const rows=p?s.outposts.projects[p.port].accounts.rows.filter(t=>t.day>e.elapsed+1-28):[];
  const periodNet=rows.reduce((n,r)=>n+r.sales-expense.reduce((v,k)=>v+r[k],0),0);
  const costs=a?expense.reduce((n,k)=>n+a[k],0):0;
  const fleet=s.fleet.map(x=>x.totals.income-x.totals.costs);
  const net=fleet.reduce((a,b)=>a+b,0);
  assert.equal(r.report.fleetProfit,net);
  runs.push({
    id,seed:r.seed,policy:r.profile,start:r.origin,companion:r.founding,days:e.elapsed,outcome:r.report.stopReason,
    cash:e.cash,loan:r.loan,arrears:e.arrears,peakShips:r.maxShips,owned:e.ships,additional:fleet.length,
    positiveShips:fleet.filter(n=>n>0).length,fleetNet:fleet.length?net:null,ports:r.ports.length,
    recoveryDay:m.rescued,hqDay:m.hq,stationDay:m.station,colonyDay:m.colony,governorDay:m.governor,
    site:p?.port,residents:p?.population,health:p?.health,approval:p?.approval,handling:p?(p.handlingIncome??0):null,
    siteSales:a?.sales,siteCosts:a?costs:null,siteNet:a?a.sales-costs:null,siteDebt:p?.arrears,last28Net:p?periodNet:null,
    flags:r.flags.length
  });
}
const sum=(list,key)=>list.reduce((n,x)=>n+(x[key]??0),0);
function median(list,key){
  if(!list.length)return null;
  const ordered=list.map(x=>x[key]).sort((a,b)=>a-b);
  return Math.round((ordered[Math.floor(list.length/2)]+ordered[Math.floor((list.length-1)/2)])/2);
}
const groups=Map.groupBy(runs,x=>x.policy);
for(const [k,list] of [...groups,['all',runs]]){
  const done=list.filter(x=>x.days===18250);
  const ships=list.filter(x=>x.additional);
  const sites=list.filter(x=>x.colonyDay);
  console.log(k,list.length,done.length,median(done,'cash'),ships.length,ships.filter(x=>x.fleetNet>0).length,sum(ships,'additional'),sum(ships,'positiveShips'),sites.length,sites.filter(x=>x.health>=60&&x.approval>=50&&x.residents>=16&&!x.siteDebt).length);
}
console.log('flags',sum(runs,'flags'),'years',sum(runs,'days')/365,'stops',Object.fromEntries([...Map.groupBy(runs,x=>x.outcome)].map(([k,a])=>[k,a.length])));
if(output){
  assert.equal(new Set(runs.map(x=>x.seed)).size,100);
  const csv=v=>v==null?'':typeof v==='string'?'"'+v.replaceAll('"','""')+'"':String(v);
  fs.writeFileSync(output,[Object.keys(runs[0]).join(','),...runs.map(x=>Object.values(x).map(csv).join(','))].join('\n')+'\n');
}

if(output && process.argv[4]){
  assert.ok(output.endsWith('-careers.csv'));
  const dir=process.argv[4];
  const table=['id,seed,policy,horizon,days,outcome,endingShips,endingCash,net,profitableAuxiliaries,flags'];
  for(let i=8;i<100;i+=10){
    for(const policy of ['fast','paced','expansion']){
      const base=dir+'/'+policy+'/'+i;
      const r=JSON.parse(fs.readFileSync(base+'.json','utf8'));
      const s=JSON.parse(fs.readFileSync(base+'-end.save','utf8'));
      assert.equal(r.seed,runs[i].seed);
      assert.equal(r.days,policy==='expansion'?18250:1825);
      assert.equal(!!r.paced,policy==='paced');
      assert.ok(r.delegate&&r.fallback);
      assert.deepEqual(r.flags,[]);
      const better=s.fleet.filter(e=>e.totals.income>e.totals.costs).length;
      table.push([i,r.seed,policy,r.days,r.end.elapsed,r.report.stopReason,r.end.ships,r.end.cash,r.report.fleetProfit,better,r.flags.length].join(','));
    }
  }
  fs.writeFileSync(output.replace(/-careers\.csv$/,'-growth.csv'),table.join('\n')+'\n');
}
