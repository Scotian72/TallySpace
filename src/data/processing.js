// Dock contractors use customer materials. Fees include tooling and labour.
export const RECIPES = {
  ore:    {name:'Forged repair kits',input:20,output:9, good:'parts',days:3,fee:1250,unit:925},
  metals: {name:'Precision repair kits',input:10,output:9,good:'parts',days:2,fee:790,unit:925},
  food:   {name:'Vacuum-packed provisions',input:20,output:14,good:'food',days:2,fee:620,unit:510}
};

export const MESS_PACKS = {
  fresh:{name:'Fresh trays',days:7,fee:4,effect:'Local runs · morale +1'},
  dry:{name:'Dry bricks',days:180,fee:9,effect:'Long storage · no morale bonus'},
  galley:{name:'Galley packs',days:45,fee:35,effect:'Morale +1 · fatigue −2'}
};
