// Opening bargains. The original friend keeps the familiar starting attributes.
export const ORIGINS = {
  childhood: ['Childhood best friend',31,100,365, 'You grew up sharing one pressure suit. They expect a turn in the chair within a year.', {}],
  brother: ['Brother',30,98,180,'He pulled you out of a dock fight. He expects command before he has earned it.', {tactical:6,command:-8}],
  sister: ['Sister',35,98,180,'She kept the family workshop afloat. Now she wants to run the ship.', {engineering:6,command:-8}],
  parent: ['Parent',57,96,120,'They taught you to fly. They still expect the last word.', {command:9,navigation:-4}],
  cousin: ['Cousin',28,86,270,'A family introduction got you a berth. Your cousin took the fast way through training.', {navigation:7,engineering:-5}],
  aunt: ['Aunt',51,93,210,'She ran a rescue watch and sold her pension for the skiff. She expects a command.', {command:7,tactical:-4}],
  uncle: ['Uncle',54,93,210,'He salvaged the first drive from a wreck. He has little patience for charts.', {engineering:8,navigation:-5}],
  twin: ['Twin',33,100,150,'You trained together and always took turns at the helm. Neither of you learnt to give orders.', {navigation:5,command:-6}],
  longtime: ['Long-time friend',36,90,540,'Years on night watch together bought you time. Neither of you led a crew.', {tactical:5,command:-3}],
  business: ['Business partner',40,74,240,'A former supervisor matched your savings for an equal say. Trust is thin.', {command:10,engineering:-4}],
  venture: ['Mutual business interests',38,64,90,'You met at the auction. Your investor knows the lanes and wants control quickly.', {navigation:9,command:4,tactical:-7}]
};
export const familyOrigin = key => ['brother','sister','parent','cousin','aunt','uncle','twin'].includes(key);
export const originKey = key => typeof key === 'string' && Object.hasOwn(ORIGINS,key) ? key : 'childhood';
export function background(key) {
  const [label,age,loyalty,review,story,stats]=ORIGINS[originKey(key)];
  return {label,age,loyalty,review,story,stats};
}
