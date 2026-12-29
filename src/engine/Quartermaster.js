export const supportFee=600;
// The Petrel's fixed rack reads container seals from the Withdrawal.
// Track the original registry so a replica or a renamed ship cannot clone it.
export function quartermaster(s){
  const d=s.derelict,h=s.ship;
  if(d?.status!=='rescued' || h.templateId!=='petrel' || d.registry!==h.registry)return null;
  const fault=['bridge','reactor','cargoBay'].find(k=>h.compartments[k]<45);
  return {fault,home:d.returnPort,rate:s.day-d.endedDay<1095?12:6};
}

export function launchSkiff(s){
  return s.ship.templateId==='skiff' && s.ship.registry==='HD-0915' &&
    ['scrapped','lost'].includes(s.derelict?.status);
}

export function supportCost(s) {
  return !s.isFleetView && launchSkiff(s) && !s.comeback?.ashore && !s.ship.laidUp ? supportFee : 0;
}

export function handlingRate(s,contract){
  if(launchSkiff(s))return 35;
  if(!['Freight','Emergency Delivery','Courier'].includes(contract.type))return 100;
  const rack=quartermaster(s);
  return !rack || rack.fault?100:100+rack.rate+(rack.home && rack.home===contract.destination?8:0);
}
