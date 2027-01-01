// Culture and recruitment are distinct from political control. The six
// unmarked regions have no assigned population. Keys survive older saves.
export const peoples = {
  human: {
    name:'Human', form:'Earth diaspora', example:'Mira Okafor',
    history:'The Muskough Ark left Earth with 2.7 million people in cryostasis. After 3,500 years in flight it arrived here 163 years ago. Most settlers chose Golj Prime. The Jupitos and Lyrit colonies broke away.',
    work:'Generalists. No strain or duty modifiers. Compare the actual skills of each applicant.',
    regions:['reach','shoals','pilgrim-chain','cinder-belt']
  },
  reptilian: {
    name:'Svryns', form:'Reptilian', example:'Ssar Vesh',
    history:'Their colony ship reached the cluster within the last 200 years. Many families still use the name of the watch that tended their ship.',
    work:'Stable morale and more consistent performance under strain.',
    first:'Ssar Khes Vris Tesh Isska Ssil Rhass Zhek Ossir Thren Skaal Riss Assek Zhiss Kess Shai',
    last:'Vesh Korr Syth Zarr Rhak Sketh Draz Ossh Varr Hess Thass Sevr',
    regions:['glasswake','longward','red-verge','winter-span']
  },
  insectoid: {
    name:'Xeyvox', form:'Insectoid', example:'Ktik Xiir',
    history:'Native to the cluster. Many owe their first loyalty to a particular hive planet under its Queen. A second name often identifies the hive. Whalom war records use the spelling Xeyrox.',
    work:'Rapid fatigue recovery and coordinated work off post. Hull damage makes morale harder to sustain.',
    first:'Ktik Xit Tekk Vrix Ikt Tekki Qix Zzik Vett Ixka Xev Qeti Zek Xika Tiv Kiri',
    last:'Xiir Ovik Ux Veek Tikva Vaxi Zeet Akar Ekri Kix Orik Vesk',
    regions:['quiet-meridian','tessaran-roads','loam-crown','mirror-basin','anchor-fens','signal-reach','juniper-sound']
  },
  avian: {
    name:'Baylek', form:'Avian', example:'Iri Awan',
    history:'Recent entrants to spaceflight. A short call name and a longer roost name still carry well across a crowded flight deck.',
    work:'Strong navigators. Long watches cause more fatigue and erode morale faster.',
    first:'Iri Eyo Vaia Kei Liri Yae Aro Aila Eri Ori Tavi Rai Sia Oru Enna Koa',
    last:'Awan Tiriel Eyr Oriel Kiraa Oren Aire Halla Vei Uru Leio Kaia',
    regions:['vane-chain','blue-terminus','breakwater']
  },
  rock: {
    name:'Uytika', form:'Mineral life', example:'Drom Toruk',
    history:'Rock-based people established across five regions. Many names pair a personal resonance with the formation where it was first heard.',
    work:'Durable damage-control specialists. Less fatigue on duty and less morale loss from exhaustion.',
    first:'Drom Ukka Olt Grum Tuur Druun Tor Vokk Brek Uro Akk Dorr Uul Rukk Igga Krum',
    last:'Toruk Uld Grath Okka Orum Uruk Khold Ruun Dolm Traak Vog Durn',
    regions:['basalt-reaches','iron-choir','gloam-tract','brine-march','charter-marches']
  },
  robot: {
    name:'Robots & androids', form:'Synthetic', example:'Nacre Sen',
    history:'Workshop serials identify task units. Independent androids can choose names. Sable Renn offers security work at New Canaan. Nacre Sen petitions for freedom at Arclight.',
    work:'Task units use model ratings. Androids recover stamina efficiently and keep steadier morale. They do not retire from age.',
    regions:[]
  },
  whalom: {
    name:'Whalom', form:'Historical record', example:'Kittiwake · hull record',
    history:'Defeated by the Xeyvox 317 years ago, the Whalom fled the cluster. Nobody has seen them since. The Free Fleet later refitted one of their hulls as the Kittiwake before the Meridian War ended 200 years ago.',
    work:'No living recruits or verified accounts of their abilities. The ship carries a later Free Fleet name.',
    regions:[]
  }
};
const population=Object.fromEntries(Object.entries(peoples).flatMap(([key,p])=>{
  if(p.first){p.first=p.first.split(' ');p.last=p.last.split(' ');}
  return p.regions.map(id=>[id,key]);
}));
export const localPeople=region=>population[region];
export function localName(key,seed,fallback) {
  const group=peoples[key];
  return group?.first ? group.first[seed%group.first.length]+' '+group.last[(seed>>>8)%group.last.length] : fallback;
}
export function givenNames(key,fallback){return peoples[key]?.first??fallback;}
