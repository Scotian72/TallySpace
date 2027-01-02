// The vault is the exposed share of operating cash, never a second balance.
export const SECURITY = {
  vaultCap:12000, share:12, sealPrice:1650, sealDays:28,
  guardChance:80, guardPrice:850, relocatePrice:1200, raidCost:500, watchDays:2,
  chestCap:7000, shipmentDays:5, history:14
};
export function newWatch(port){
  return {port,secureUntil:0,serial:1,lastTry:0,opened:0,
    runs:[],threats:[],lead:null,traffic:[],contacts:[],log:[],
    stats:{copies:0,blocked:0,attacks:0,lostLoads:0,buybacks:0,losses:0,spent:0,stolen:0,goods:0,stops:0}};
}
