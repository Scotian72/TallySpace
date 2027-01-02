// Regional sovereignty sits above port operators and individual colony concessions.
// Keys survive renames. The sequence is also the reading order of Council310.png.
const seats = [
 ['ark','Arlevak','human','reach','Golj Prime','Speaker Imani Vale','Ark assembly','234a91 fff3d2 f4b849','The founding Ark charter guarantees civilian passage. Its assembly wants taxes on the company worlds.','parts','food'],
 ['brador','Brador','human','shoals','Jupitos','Marshal Idris Marr','Naval directorate','932233 fff0ce 181c2c','The first Human split left Jupitos with a navy to feed. Admirals want access to Kelorn yards.','metals','parts'],
 ['kelorn','Kelorn Inc.','human','pilgrim-chain','Lyrit','Chair Lin Venn','Shareholder board','00544d f1f4dd 91d5ad','The youngest Human power founded colonies under corporate charter. Workers born there dispute who owns their homes.','parts','metals'],
 ['exchange','Snphl Exchange','reptilian','glasswake longward','Ssar Veil','Factor Sshaal Vesh','Merchant council','124656 f4c359 75dace','Svryns merchants arrived about forty years before the Human Ark. The Exchange will deal with both sides of a blockade.','water','food'],
 ['xeyvo','Xeyvo Hive','insectoid','quiet-meridian tessaran-roads loam-crown juniper-sound mirror-basin','Xiir','Queen Keth of Xiir','Council of queens','341427 ffc052 d94535','Each colony sends its Queen. The original Hive lost 35% of its colonies in the split that ended the pursuit of the Whalom 317 years ago.','metals','medicine'],
 ['vyxe','Vyxe Hive','insectoid','anchor-fens signal-reach','Tikva','Queen Vott of Tikva','Autonomous queens','05695d ffebca 133c35','The breakaway queens recall the cost of pursuing the Whalom. No queen can promise another colony’s fleet.','food','medicine'],
 ['goha','Goha’ta','avian','vane-chain blue-terminus','Awan','Speaker Orren Vane','Roost assembly','284676 f4f1df 6ab6dc','The original Brai’le government keeps civilian airfields open and opposes forced military service.','water','parts'],
 ['eghawl','Eghawl','avian','breakwater','Oriel','Director Heth Cor','Arsenal council','993f18 ffd493 261e2b','Its foundries supply rival fleets. The directors protect the names on their order books.','parts','metals'],
 ['pratep','Pratep Order','avian','red-verge','Vei','High Talon Kes','Officer order','48182a f7b759 a53241','A supremacist order claims authority over all roosts. Its patrols still need foreign machine parts.','metals','parts'],
 ['mulos','Mulos','rock','basalt-reaches iron-choir','Toruk','Delegate Korr','Workers’ councils','393948 f78a3f ffefc2','The first Tikah councils give each mining shift an equal vote. They oppose permanent foreign claims on the seams.','metals','food'],
 ['lanhk','Lanhk Union','rock','gloam-tract brine-march','Vog','Chartmaster Rhun','Survey union','16465f 7df3e0 e7f6dc','Navigators pool charts and pay for independent fixes. Their open archives offend the Imperial colleges.','ore','parts'],
 ['galan','Galan','proti','winter-span rainvault','Frostcap','Keeper Vela','Garden elders','265634 fbf0b8 d7b54c','The old gardens export vast harvests. Their keepers prefer sealed containers to foreign feet on the soil.','food','parts'],
 ['rha','Rha','proti','silkfen','Morrow','Curator Shi','Living sciences council','573664 ffc7db a890df','The smaller Proti community welcomes outside researchers. A living sample can be worth more than the ship carrying it.','medicine','water'],
 ['imperial','Imperial Tendu','tendu','charter-marches tidelens','Orlo','Canon Irix','Imperial synod','34296c e0d5ff a68efa','Measurement is a sacred duty. Travel and the circulation of unpublished discoveries are jealously guarded.','medicine','water'],
 ['awe','Astral Warrior Empire','mubb','cinder-belt pinion latchkey','Tick','Grand Marshal Pakk','Imperial frame guilds','f5b330 202838 fff2c2','The parades are formidable. Behind the bravado, six-inch inventors build and maintain the frames that let them stand eye to eye with their customers.','parts','metals']
];
export const governments=seats.map(([id,name,species,land,capital,leader,rule,colours,story,output,need],index)=>{
  const [field,ink,trim]=colours.split(' ').map(c=>'#'+c);
  return {id,name,species,regions:land.split(' '),capital,leader,rule,field,ink,trim,story,output,need,index};
});
export const states=Object.fromEntries(governments.map(g=>[g.id,g]));
export const authority=Object.fromEntries(governments.flatMap(g=>g.regions.map(r=>[r,g.id])));
// Scope is deliberately narrow. A merchant pass confers no military or extraction rights.
export const agreements=[
 ['ark','brador','Ark passage','Civilian convoys through the Shoals',20],
 ['ark','awe','Frame exchange','Rescue traffic and repair kits',30],
 ['brador','kelorn','Lyrit yards','Civilian repairs during mobilization',15],
 ['brador','exchange','Bonded stores','Water and food in sealed holds',20],
 ['brador','awe','Dockside protocol','Emergency dock maintenance',25],
 ['kelorn','exchange','Open invoices','Reciprocal trading certificates',20],
 ['kelorn','galan','Clean holds','Quarantine at the garden boundary',15],
 ['exchange','imperial','Sealed transit','No right to copy Imperial research',10],
 ['exchange','xeyvo','Queens’ passage','Merchant passage under inspection',10],
 ['exchange','galan','Grain exchange','Grain shipments under civilian flag',25],
 ['exchange','pratep','Red Verge passage','Carriers stay in marked lanes',10],
 ['xeyvo','vyxe','Queens’ armistice','Medical relief across the split',10],
 ['awe','mulos','Foundry accord','Spare parts in exchange for plate',35],
 ['mulos','goha','Roost compact','Replace airfield machinery',25],
 ['xeyvo','lanhk','Survey corridor','Exchange of civilian fixes',15],
 ['lanhk','galan','Harvest lanes','Access to cold storage',20],
 ['lanhk','eghawl','Ore carriage','Civilian cargo only',20],
 ['goha','eghawl','Flight lanes','Commercial flight decks',25],
 ['galan','goha','Winter lifts','Transport of perishables',25],
 ['galan','rha','Seed exchange','Mutual screening of samples',30],
 ['imperial','vyxe','Laboratory corridor','Protected clinical transit',15],
 ['imperial','awe','Sealed tooling','Robotic instruments in bond',20],
 ['imperial','kelorn','Academy charter','Passage for research staff',15],
 ['imperial','xeyvo','Synod mission','Care for isolated colonies',15],
 ['xeyvo','kelorn','Orchard passage','Commercial orchard service',20],
 ['brador','rha','Hospital passage','Civilian emergency supplies',25],
 ['vyxe','lanhk','Quiet surveys','Independent confirmation of charts',20]
].map(([a,b,name,scope,cut])=>({id:a+'-'+b,a,b,name,scope,cut}));
export const disputes=[
 ['xeyvo','vyxe','Sovereignty of the breakaway queens'],['ark','kelorn','Taxation of Lyrit-born citizens'],
 ['goha','pratep','Who may command the independent roosts'],['imperial','lanhk','Publication of sacred charts'],
 ['brador','pratep','Armed patrols beyond the Verge'],['galan','rha','Access to protected gardens'],
 ['eghawl','goha','Disclosure of arms customers']
];
export const industries=['Freight','Mining','Exploration','Protection','Salvage','Piracy'];
export const cohorts=['Anchor','Major','Regional','Regional','Emerging'];
// Existing businesses use their actual company books. New syndicates operate
// on the public tenders ledger until they acquire a local office.
const rosters=[
 ['marrow','windlass','reed-cartage','blue-escrow-freight','rill-foundry-carriers'],
 ['halvorsen','ember-works','basalt-lease','night-key-prospect','proof-hall-metals'],
 ['gauge-observatory','glasswake-survey','gloam-survey','basin-union','facet-new'],
 ['charter-escorts','red-winch','fens-tow','watch-new','rider-new'],
 ['arclight-refit','choir-salvage','line-three-recovery','bent-keel-refit','terminus-light'],
 ['salt-new','crown-new','shears-new','ghost-new','spur-new']
];
export const newcomers={
 'facet-new':['Little Zenith','lanhk'],'watch-new':['Vigil Nine','brador'],'rider-new':['Latch Riders','awe'],
 'salt-new':['Salt Knife','exchange'],'crown-new':['The Vacant Crown','pratep'],'shears-new':['Shear Pack','eghawl'],
 'ghost-new':['Pale Wake','xeyvo'],'spur-new':['Outer Spur','kelorn']
};
export const majors=rosters.flatMap((group,k)=>group.map((id,i)=>({id,sector:industries[k],cohort:cohorts[i],rank:i,index:5*k+i})));
