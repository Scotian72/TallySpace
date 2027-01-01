import { peoples } from './peoples.js';
export const species = {
  proti:{key:'proti',name:peoples.proti.name,code:'P',modifiers:{fatigueRate:.1}},
  tendu:{key:'tendu',name:peoples.tendu.name,code:'T',modifiers:{durability:.15,fatigueRecovery:-.1}},
  mubb:{key:'mubb',name:peoples.mubb.name,code:'B',modifiers:{}},
  insectoid: { key:'insectoid',name:peoples.insectoid.name,code:'X',
    modifiers:{fatigueRecovery:.2,flexibleRoles:.35,environmentSensitivity:.2} },
  human: {
    key: 'human',
    name: 'Human',
    code: 'H',
    modifiers: {}
  },
  mammalian: {
    key: 'mammalian',
    name: 'Mammalian',
    code: 'M',
    modifiers: { moraleRecovery: 0.2, conflictChance: 0.1, fatigueRecovery: 0.15 }
  },
  reptilian: {
    key: 'reptilian',
    name: peoples.reptilian.name,
    code: 'R',
    modifiers: { moraleStability: 0.25, performanceConsistency: 0.2, conflictChance: 0.05 }
  },
  amphibian: {
    key: 'amphibian',
    name: 'Amphibian',
    code: 'A',
    modifiers: { adaptability: 0.25, environmentSensitivity: 0.2, flexibleRoles: 0.2 }
  },
  avian: {
    key: 'avian',
    name: peoples.avian.name,
    code: 'V',
    modifiers: { navigationBonus: 0.2, fatigueRate: 0.2, fatigueMoraleImpact: 0.2 }
  },
  rock: {
    key: 'rock',
    name: peoples.rock.name,
    code: 'K',
    modifiers: { durability: 0.35, fatigueRate: -0.25, damageControl: 0.25, fatigueMoraleImpact: -0.2 }
  }
};

export const speciesKeys = Object.keys(peoples).filter(k=>species[k]);
export const speciesLegend = speciesKeys.map((key) => `${species[key].code} = ${species[key].name}`);
