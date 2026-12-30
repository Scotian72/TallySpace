export const bosses={
  splice:{name:'Anja Quill',role:'signals',motive:'Buys access to inspection logs.',job:'Inspection roster',rival:'kiln',fee:3100,
    hulls:[['Blue Hour','picket',56],['Sideband','sprat',39],['Quiet Wire','light',44]]},
  kiln:{name:'Rafi Serrat',role:'security',motive:'Uses armoured cutters to hold the docks.',job:'Foundry payroll keys',rival:'tide',fee:3460,
    hulls:[['Red Anvil','leeguard',67],['Slag Rain','picket',51],['Rivet','medium',45]]},
  tide:{name:'Mara Venn',role:'navigator',motive:'Pays for schedules and fast couriers.',job:'Convoy departure slate',rival:'splice',fee:3270,
    hulls:[['Salt Widow','medium',60],['Tidepool','sprat',41],['Low Lantern','packet',46]]}
};
export function news(s,text,log=true){
  const r=s.rackets;
  r.news.unshift('Day '+s.day+' · '+text);
  r.news.length=Math.min(r.news.length,8);
  if(log)s.log(text);
  return text;
}
export function guards(s,p){
  const rows=[];
  function stationed(ship){
    return ship.location===p&&!ship.travelPlan&&!ship.activeContract&&!ship.laidUp&&!ship.yardWork&&ship.integrity>=35;
  }
  if(stationed(s.ship)&&s.activeCrew().length&&!s.getImpoundBlocker('flagship',s.ship))
    rows.push({name:s.ship.name,score:s.getCombatRating(),ship:s.ship});
  for(const e of s.fleet){
    if(!stationed(e.ship)||!e.ship.captain||s.getImpoundBlocker(e.id,e.ship))continue;
    const v=s.fleetView(e);
    if(v.activeCrew().length<e.ship.minCrew)continue;
    rows.push({entry:e,name:e.ship.name,score:v.getCombatRating(),ship:e.ship});
  }
  return rows.sort((a,b)=>b.score-a.score).slice(0,3);
}
