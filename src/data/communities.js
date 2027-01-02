// Lifespans describe populations. Individual postings and retirement
// remain separate. Home ports retain their existing customs authority.
export const communities={
  human:{life:175,native:false,retire:63,trade:'Shipping and mixed manufacturing',temper:'Independent, divided over the Ark charter',bonus:{}},
  reptilian:{life:200,native:false,retire:82,trade:'Merchants and exchange houses',temper:'Commercial, adventurous and sociable',bonus:{negotiation:.15}},
  insectoid:{life:400,native:true,retire:165,trade:'Security and military supply',temper:'Organized and wary of strangers',bonus:{tactical:.1,boarding:.08}},
  avian:{life:120,native:true,retire:58,trade:'Pilots and fighter wings',temper:'Strong-willed and outspoken',bonus:{piloting:.16}},
  rock:{life:500,native:true,retire:240,trade:'Mining and heavy industry',temper:'Social, curious and fond of long journeys',bonus:{geology:.35}},
  proti:{life:300,native:true,retire:143,trade:'Farming and medicine',temper:'Protective of shared gardens',bonus:{medicine:.2,surgery:.12}},
  tendu:{life:225,native:false,retire:110,trade:'Independent research and exploration',temper:'Individualistic and wary of blocs',bonus:{research:.2,signals:.1}},
  mubb:{life:100,native:true,retire:54,trade:'Engineering, robotics and repair',temper:'Sociable, with a tradition of public bravado',bonus:{engineering:.35,fabrication:.20}}
};
export const seats={
  reach:['Golj Assembly','Golj Prime','Rosin','North Haven'],
  shoals:['Jupitos Directorate','Jupitos','Founders Rest'],
  'pilgrim-chain':['Lyrit Council','Lyrit','Rookery'],
  glasswake:['Vesh Exchange','Ssar Veil','Hess'],
  longward:['Long Watch','Rhak'],
  'quiet-meridian':['Queen of Xiir','Xiir','Xaak','Vik'],
  'tessaran-roads':['Queen of Ovik','Ovik','Qirr','Tak'],
  'loam-crown':['Queen of Ux','Ux','Keth','Nix'],
  'mirror-basin':['Queen of Veek','Veek','Ixi','Kal'],
  'anchor-fens':['Queen of Tikva','Tikva','Vott','Taka'],
  'signal-reach':['Queen of Vaxi','Vaxi','Ix','Til'],
  'juniper-sound':['Queen of Zeet','Zeet','Urik','Qox'],
  'vane-chain':['Awan Roost','Awan','Kiri','Sail'],
  'blue-terminus':['Eyr Assembly','Eyr','Tiriel','Oru'],
  breakwater:['Oriel Compact','Oriel','Ila','Halla'],
  'red-verge':['Vei Wing','Vei','Kiraa'],
  'basalt-reaches':['Toruk Conclave','Toruk','Grath','Orum','Thrum'],
  'iron-choir':['Choir of Uld','Uld','Shard','Baritone','Flintfall'],
  'gloam-tract':['Vog Circle','Vog','Dolm','Ruun'],
  'brine-march':['Khold Union','Khold','Traak','Uruk'],
  'winter-span':['Rime Gardens','Frostcap','Loom','Wickroot'],
  rainvault:['Canopy Gardens','Veil','Bellroot','Serein'],
  silkfen:['Raft Assembly','Morrow','Spindle'],
  'charter-marches':['Orlo Research Compact','Orlo','Siltglass'],
  tidelens:['Pelagic Compact','Kesu','Caliper'],
  'cinder-belt':['Wick Foundries','Tick','Spool'],
  pinion:['Pinion Frame Guild','Noll','Rivet'],
  latchkey:['Clasp Company Towns','Clasp']
};
export const frames={
  utility:{name:'Utility',price:0,skill:'logistics',gain:.04,tint:'#83c1c8'},
  engineer:{name:'Engineering',price:4800,skill:'engineering',gain:.12,tint:'#f4a54b'},
  mill:{name:'Industrial',price:5600,skill:'fabrication',gain:.16,tint:'#e66547'},
  scout:{name:'Expedition',price:6800,skill:'signals',gain:.15,tint:'#94d078'},
  guard:{name:'Security',price:8700,skill:'boarding',gain:.16,tint:'#e95872'},
  bridge:{name:'Command',price:9800,skill:'command',gain:.12,tint:'#77a4fc'},
  luxury:{name:'Ceremonial',price:14000,skill:'diplomacy',gain:.14,tint:'#d8a3fa'}
};
export function frameOf(c){
  return c.species==='mubb' ? (c.frameCharge>0 && Object.hasOwn(frames,c.frame)?frames[c.frame]:frames.utility) : null;
}
