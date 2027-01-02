// Rates in Galactic Tallies. Reconnaissance uses ordinary fleet legs and payroll.
export const FIELD={scan:240,raid:650,days:12,cap:1800,period:14,history:12};
export const ORE_RUNS=[
  {from:'hollow-drift',to:'arclight-yard',owner:'arclight-refit'},
  {from:'pale-reef',to:'halvorsen-deep',owner:'halvorsen'},
  {from:'ember-wells',to:'tern-kilns',owner:'ember-works'}
];
export const PRIZE={minHull:18,flightHull:35,patchDrive:20,pilot:35,engineer:45,towBase:1800,towDay:425,flightDay:160,patch:900};
export const SCREEN={hire:1200,hull:64,drive:68,guns:22,stop:35,shots:2};
export const PURSUIT={drive:65,stop:35,driveBonus:10,threat:32,escorted:68};
export const newOps=()=>({cycle:0,recruit:0,next:1,runs:[],station:null,capture:null,prizes:[],known:[],spent:[],log:[],
  stats:{surveys:0,led:0,delegated:0,wins:0,spent:0,oreLost:0,supplyLost:0,units:0}});
