import {specialistOf} from './robotics.js';
export const provisions={
  human:{council:'Golj civil assembly',ally:'avian',food:'Grain and protein',kit:'Watch timer',role:'command'},
  reptilian:{council:'Convoy watch councils',ally:'rock',food:'Warm protein broth',kit:'Thermal mantle',role:'tactical'},
  insectoid:{council:'Planetary hive Queens',ally:'reptilian',food:'Fermented nectar',kit:'Pulse link',role:'medicine'},
  avian:{council:'Roost delegates',ally:'human',food:'Seed cakes',kit:'Horizon lens',role:'navigation'},
  rock:{council:'Formation conclaves',ally:'insectoid',food:'Mineral slurry',kit:'Resonance glove',role:'engineering'},
  proti:{council:'Garden assemblies',ally:'insectoid',food:'Dew packs',kit:'Culture sling',role:'medicine'},
  tendu:{council:'Independent laboratory compact',ally:'avian',food:'Brine gel',kit:'Abyss lens',role:'research'},
  mubb:{council:'Frame guilds',ally:'robot',food:'Moss crumbs',kit:'Microspanner',role:'engineering'},
  robot:{council:'Independent service guilds',ally:'rock',food:'Coolant cartridges',kit:'Diagnostic bus',role:'engineering'}
};
export function originOf(c){
  return c.robot || specialistOf(c)?.identity==='Android'?'robot':c.species;
}
export function homeKit(c){
  return c.outfit && c.outfit===originOf(c)?provisions[c.outfit]:null;
}
