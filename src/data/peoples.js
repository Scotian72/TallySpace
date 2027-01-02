// Culture and recruitment are distinct from political control. The seven
// unmarked regions have no assigned population. Keys survive older saves.
export const peoples = {
  human: {
    name:'Human', form:'Earth diaspora', example:'Mira Okafor',
    history:'The Muskough Ark left Earth with 2.7 million people in cryostasis. After 3,500 years in flight it arrived here 163 years ago. Most settlers chose Golj Prime. The Jupitos and Lyrit colonies broke away.',
    work:'Generalists. Faster study outside their talent. No inherent duty penalties.',
    regions:['reach','shoals','pilgrim-chain']
  },
  reptilian: {
    name:'Svryns', form:'Amphibious reptile', example:'Ssar Vesh',
    history:'Their colony ship reached the cluster within the last 200 years. Many families still use the name of the watch that tended their ship.',
    work:'Steady morale, reliable under strain and skilled at negotiating deals.',
    first:'Ssar Khes Vris Tesh Isska Ssil Rhass Zhek Ossir Thren Skaal Riss Assek Zhiss Kess Shai',
    last:'Vesh Korr Syth Zarr Rhak Sketh Draz Ossh Varr Hess Thass Sevr',
    regions:['glasswake','longward']
  },
  insectoid: {
    name:'Xeyvox', form:'Insectoid', example:'Ktik Xiir',
    history:'Native to the cluster. Many owe their first loyalty to a particular hive planet under its Queen. A second name often identifies the hive. Whalom war records use the spelling Xeyrox.',
    work:'Strong security teams, rapid fatigue recovery and coordinated work off post. Hull damage makes morale harder to sustain.',
    first:'Ktik Xit Tekk Vrix Ikt Tekki Qix Zzik Vett Ixka Xev Qeti Zek Xika Tiv Kiri',
    last:'Xiir Ovik Ux Veek Tikva Vaxi Zeet Akar Ekri Kix Orik Vesk',
    regions:['quiet-meridian','tessaran-roads','loam-crown','mirror-basin','anchor-fens','signal-reach','juniper-sound']
  },
  avian: {
    name:"Brai'le", form:'Owl-like avian', example:'Iri Awan',
    history:'Recent entrants to spaceflight. A short call name and a longer roost name still carry well across a crowded flight deck.',
    work:'Strong navigators. Long watches cause more fatigue and erode morale faster.',
    first:'Iri Eyo Vaia Kei Liri Yae Aro Aila Eri Ori Tavi Rai Sia Oru Enna Koa',
    last:'Awan Tiriel Eyr Oriel Kiraa Oren Aire Halla Vei Uru Leio Kaia',
    regions:['vane-chain','blue-terminus','breakwater','red-verge']
  },
  rock: {
    name:'Tikah', form:'Mineral life', example:'Drom Toruk',
    history:'Rock-based people established across four regions. Many names pair a personal resonance with the formation where it was first heard.',
    work:'Geologists and miners. They read seams through vibration and tire slowly on long shifts.',
    first:'Drom Ukka Olt Grum Tuur Druun Tor Vokk Brek Uro Akk Dorr Uul Rukk Igga Krum',
    last:'Toruk Uld Grath Okka Orum Uruk Khold Ruun Dolm Traak Vog Durn',
    regions:['basalt-reaches','iron-choir','gloam-tract','brine-march']
  },
  proti: {
    name:'Proti',form:'Fungal life',example:'Oro Moss',
    history:'Living threads connect the cap to the root mass. Many villages preserve an unbroken strand from their first garden. A burned grove can cost a family its living archive.',
    work:'Strong in medicine and surgery. Dry watches are tiring. Dew packs help.',
    first:'Oro Sive Neri Vela Aru Pell Thiri Lumi Sori Ula Veni Heshu Sola Rill Iru Vell',
    last:'Moss Veil Reed Rain Dawn Shade Silk Spire Loom Hypha Gill Dew',
    regions:['winter-span','rainvault','silkfen']
  },
  tendu: {
    name:'Tendu',form:'Crustacean',example:'Irik Tal',
    history:'These newcomers carry their laboratories from one deep-water berth to the next. A finding belongs to the scientist until independently repeated. Rival labs regularly hire the same surveyor.',
    work:'Research and signals specialists. Hard shells protect them, but fatigue clears more slowly.',
    first:'Irik Tekk Ket Rilu Vek Kelek Otik Kerk Ulak Ir Avak Tiksa Kor Rin Zulo Lar',
    last:'Tal Orlo Kesu Akk Vok Om Urri Drak Thul Korr Orka Selo',
    regions:['charter-marches','tidelens']
  },
  mubb: {
    name:'Mubb',form:'Six-inch bipedal turtles',example:'Pimi Rook',
    history:'Mubb learn to build and maintain their own mechanical frames so they can work at the height of other crews. Many keep the faceplate shut until they trust a shipmate. Asking a new hire to climb out for a better look is very poor manners.',
    work:'Engineering and fabrication specialists. Service their frames to keep specialist systems online.',
    first:'Pimi Nim Tupp Rulo Mek Bo Tilli Bip Nib Rumi Lolo Nop Miru Fib Beni Tip',
    last:'Rook Noll Rivet Pim Tick Wick Clasp Spool Bell Peg Bit Pip',
    regions:['cinder-belt','pinion','latchkey']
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
