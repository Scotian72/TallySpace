import {districts} from './cluster.js';
export const COMPANY_OFFICES = {
  ...Object.fromEntries(districts.map((d,i)=>[d.route,{port:d.id+'-c',contact:['Veni Spire','Ula Raft','Rin Tal','Beni Bell','Miru Peg'][i],
    species:d.key,minimumRep:36+i*2,minimumStanding:60+i} ])),
  vesta: { port: 'arclight-yard', contact: 'Leena Saye', minimumRep: 35, minimumStanding: 60 },
  pilgrim: { port: 'penny-ferry', contact: 'Nurse Kit Anwar', minimumRep: 35, minimumStanding: 60 },
  longward: { port: 'ninefold-signal', contact: 'Dispatcher Mica Hsu', minimumRep: 40, minimumStanding: 65 },
  tessara: { port: 'reed-chambers', contact: 'Buyer Senn Orat', minimumRep: 55, minimumStanding: 70 },
  loam: { port: 'loam-crown-graft', contact: 'Darin Nwosu', minimumRep: 35, minimumStanding: 60 },
  basalt: { port: 'basalt-reaches-spine', contact: 'Nell Osei', minimumRep: 40, minimumStanding: 60 },
  mirror: { port: 'mirror-basin-lip', contact: 'Veli Park', minimumRep: 42, minimumStanding: 65 },
  fens: { port: 'anchor-fens-rush', contact: 'Ellis Kato', minimumRep: 35, minimumStanding: 60 },
  signal: { port: 'signal-reach-dial', contact: 'Owen Lin', minimumRep: 40, minimumStanding: 63 },
  winter: { port: 'winter-span-blanket', contact: 'Sora Fairbairn', minimumRep: 44, minimumStanding: 65 },
  juniper: { port: 'juniper-sound-post', contact: 'Rae Nnadi', minimumRep: 38, minimumStanding: 60 },
  choir: { port: 'iron-choir-keel', contact: 'Masa Greene', minimumRep: 45, minimumStanding: 65 },
  gloam: { port: 'gloam-tract-lee', contact: 'Lira Dax', minimumRep: 46, minimumStanding: 68 },
  terminus: { port: 'blue-terminus-bridge', contact: 'Kayla Breen', minimumRep: 50, minimumStanding: 70 },
  brine: { port: 'brine-march-listen', contact: 'Tova Marek', minimumRep: 40, minimumStanding: 62 },
  vane: { port: 'vane-chain-keel', contact: 'Quinn Belo', minimumRep: 45, minimumStanding: 66 },
  breakwater: { port: 'breakwater-truce', contact: 'Ria Nawaz', minimumRep: 36, minimumStanding: 60 }
};

export const COUNTER_RATE = 1.08;
