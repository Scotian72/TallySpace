// A port keeps its own jurisdiction even when its home culture trades
// with another government. Port IDs and the order of the old chart are stable.
export const districts=[
  {id:'rainvault',name:'Rainvault',key:'proti',atlas:[28,8],colors:['#156351','#e3bd70'],layout:'fan',
   stop:['Cistern Gate','Lichen Rows','Veil Apothecary','Canopy Yard'],names:['Oro Moss','Sive Veil','Neri Reed','Vela Rain'],
   owner:'freeholds',route:'glassrain',source:'basalt',input:'water',good:'food',output:'medicine',
   industry:'spore-grown protein',use:'Spine water feeds the terraced beds under the canopy.',
   phrase:'A living roof covers the settlement. Growers tie bells to its roots to hear the first signs of rot.',
   roles:['farm','clinic'],companies:['Cistern Cartage','Veil Relief','Orchard Span'],goods:['root stock','copper bell sets','fever cultures','dew collectors']},
  {id:'silkfen',name:'Silkfen',key:'proti',atlas:[16,21],colors:['#555087','#bfec93'],layout:'arc',
   stop:['Filter Gate','Morrow Infirmary','Spindle Port','Softwood Yard'],names:['Aru Dawn','Pell Shade','Thiri Silk','Lumi Spire'],
   owner:'union',route:'silk',source:'glassrain',input:'medicine',good:'food',output:'water',
   industry:'sterile meal cultures',use:'Veil cultures keep the food beds clear of blight.',
   phrase:'Floating islands move through a sea of spores. The port master tracks each one by its evening light.',
   roles:['farm','refinery'],companies:['Lantern Parcel','Pool Skippers','Silken Horizon'],goods:['air filters','fungal cakes','sterile brine','pollen screens']},
  {id:'tidelens',name:'Tidelens',key:'tendu',atlas:[13,74],colors:['#244e81','#50d7de'],layout:'fork',
   stop:['Pelagic Gate','Caliper Lab','Sounding Basin','Carapace Yard'],names:['Irik Tal','Tekk Orlo','Ket Kesu','Rilu Akk'],
   owner:'freeholds',route:'tidal',source:'signal',input:'salvage',good:'parts',output:'water',
   industry:'pressure sensors',use:'Discarded relays from the Dial supply Caliper with rare conductors.',
   phrase:'Independent laboratories anchor beside the vents. Each discovery has a price until a rival publishes it.',
   roles:['survey','refinery'],companies:['Caliper Post','Tide Charter','Far Plumb'],goods:['sample flasks','echo probes','salt batteries','hardened optics']},
  {id:'pinion',name:'Pinion Run',key:'mubb',atlas:[15,91],colors:['#a04c29','#f8be56'],layout:'fan',
   stop:['Scale Gate','Coil Exchange','Torque Works','Visor Yard'],names:['Bip Noll','Pimi Rook','Tupp Rivet','Bo Pim'],
   owner:'freeholds',route:'pinion',source:'choir',input:'salvage',good:'metals',output:'parts',
   industry:'ceramic drive sleeves',use:'Choir scrap is sorted by alloy at Coil Exchange.',
   phrase:'Two sets of doors open on every concourse. The little brass ones lead behind the walls and under the flight deck.',
   roles:['refinery','port'],companies:['Coil and Son','Torque Messengers','Twin Ratchet'],goods:['servo pins','tungsten bearings','frame seals','closed visors']},
  {id:'latchkey',name:'Latchkey Reach',key:'mubb',atlas:[6,63],colors:['#5a4777','#eb8859'],layout:'arc',
   stop:['Latch Gate','Thimble Foundry','Mantle Wharf','Piston Yard'],names:['Nim Tick','Rulo Wick','Tilli Clasp','Mek Spool'],
   owner:'union',route:'mantle',source:'pinion',input:'parts',good:'salvage',output:'metals',
   industry:'reclaimed suit actuators',use:'Torque servos power the foundry sorting claws.',
   phrase:'A pilot may wear a dozen different frames in a lifetime. The first is traditionally hung above the family door.',
   roles:['port','refinery'],companies:['Thimble Relay','Mainspring Couriers','Pocket Armada'],goods:['power cells','claw magnets','hull plates','rescue winches']}
];
const service=['gate',null,null,'yard'];
const occupations=['pilot','tech','medic','fitter'];
const duties=['Fly the approach once with the radios off.','Let me mark the valves by touch.','Keep the last bunk free for a survivor.','Test every new seal under load.'];
export function clusterSectors(){
  return districts.map(d=>({
    id:d.id,name:d.name,short:d.name,atlas:d.atlas,layout:d.layout,nebula:d.colors,
    blurb:d.industry+' · '+d.companies[0],description:d.phrase,
    work:{types:['Freight',d.key==='mubb'?'Salvage Lead':d.key==='proti'?'Emergency Delivery':'Survey'],rate:1.14,broker:d.stop[2]},
    stations:d.stop.map((name,i)=>['abcd'[i],name,name.split(' ')[0],service[i]??d.roles[i-1],d.owner,
      [['water'],[d.good],[d.output],['parts']][i],[['food'],[d.input],[d.good],['metals']][i],
      [d.phrase,d.use,d.companies[0]+' buys '+d.industry+' here. The night shift holds an open freight auction.',
        'Fitters service '+d.goods[3]+' in the old dry dock. Captains wait for a berth in the public gallery.'][i]]),
    lanes:[[0,1,'Lantern','traffic'],[0,2,'Shallows','ice'],[1,2,'Transfer','traffic'],[1,3,'Long way','deep'],[2,3,'Scrap run','wrecks']]
      .map(([a,b,t,k])=>[a,b,d.name+' '+t,k])
  }));
}
export function clusterGates(gate){
  return [
    ['seed-crossing','mercy-relay','rainvault-a','Rainvault','Pilgrim'],
    ['dew-crossing','rainvault-d','silkfen-a','Silkfen','Rainvault'],
    ['pool-crossing','silkfen-d','lantern-gate','Shoals','Silkfen'],
    ['sound-crossing','glass-gate','tidelens-a','Tidelens','Glasswake'],
    ['servo-crossing','tidelens-d','pinion-a','Pinion','Tidelens'],
    ['case-crossing','pinion-d','latchkey-a','Latchkey','Pinion'],
    ['key-crossing','latchkey-d','arclight-yard','Arclight','Latchkey']
  ].map(([id,a,b,x,y],i)=>gate(id,a,b,[i===0||i===3?90:550,i===0?225:170,x],[32,76,y],2));
}
export const corridors=districts.map(d=>({
  id:d.route,region:d.id,from:d.id+'-b',to:d.id+'-c',good:d.good,qty:32,starts:21,broker:d.stop[2]+' Exchange',
  reserve:26000,base:7100,draw:4,produce:5,incomePerUnit:360,
  input:{source:d.source,good:d.input,use:d.use},
  firms:d.companies.map((name,i)=>[d.id+'-haul-'+i,name,['regional','local','interregional'][i],d.industry,d.id+'-'+'bca'[i]])
}));
export const districtCrew=districts.flatMap(d=>d.names.map((name,i)=>[
  d.id+'-'+'abcd'[i],name,['she','they','he','they'][i],occupations[i],['Cautious','Disciplined','Idealist','Loyal'][i],
  69+i*4,75+i*3,'legal','My last job was at '+d.stop[i]+'. I still have contacts in '+d.industry+'. '+duties[i],
  name.split(' ')[0]+' points to the handover notes. “'+duties[i]+'”',d.key
]));
export const districtWork=Object.fromEntries(districts.map(d=>[d.id,Object.fromEntries(d.stop.map((name,i)=>{
  const [a,b]=['bc','ac','bd','bc'][i],item=d.goods[i];
  return ['abcd'[i],[[a,'Freight',item+' for '+d.companies[0]],[b,'Passenger','a relief shift from '+name],
    [a,'Survey','a cold return off the '+name+' approach'],[b,'Salvage Lead','a drifting pallet of '+item],
    [a,'Emergency Delivery','a trauma team on call from '+name],[b,'Escort',d.companies[1]+' carrying '+d.industry]]];
}))]));
