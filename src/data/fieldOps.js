// Rates in Galactic Tallies. Reconnaissance uses ordinary fleet legs and payroll.
export const FIELD={scan:240,raid:650,days:12,cap:1800,period:14,history:12};
export const ORE_RUNS=[
  {from:'hollow-drift',to:'arclight-yard',owner:'arclight-refit'},
  {from:'pale-reef',to:'halvorsen-deep',owner:'halvorsen'},
  {from:'ember-wells',to:'tern-kilns',owner:'ember-works'}
];
export const PURSUIT={drive:65,stop:35,driveBonus:10,threat:32,escorted:68};
export const newOps=()=>({cycle:0,recruit:0,next:1,runs:[],station:null,prizes:[],known:[],spent:[],log:[],
  stats:{surveys:0,led:0,delegated:0,wins:0,spent:0,oreLost:0,supplyLost:0,units:0}});
