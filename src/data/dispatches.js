// Orbital addresses are deliberately separate from the atlas' pixel positions.
// A pair of ports share a star only when the chart below says so.
const pairs=[
  ['new-canaan','arclight-yard',12],['kejik-gate','hollow-drift',31],
  ['vesta-ring','blackline-expanse',47],['lantern-gate','halvorsen-deep',16],
  ['saltmarsh','copperhead',24],['pale-reef','wrens-edge',65],
  ['ember-wells','tern-kilns',21]
];
export const orbital=Object.fromEntries(pairs.flatMap(([a,b,minutes])=>[[a,{star:a,minutes:0}],[b,{star:a,minutes}]]));
export const RADIO={day:1440,expiry:21,letterMaxDays:90,forwardDays:7,dronePrice:6800,droneLimit:8,history:24};
export const newDispatches=(enabled=false)=>({enabled,minute:0,next:1,packets:[],inbox:[],heard:{},
  drones:0,emergency:false,mail:null,lastMail:0,delivered:0,late:0,fees:0,launched:0,
  letter:0,lastIntercept:0,cache:null,witness:null});
