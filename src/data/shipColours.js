// These are ship insignia, not political or company affiliations.
export const COLOURS={amber:'#ffbe56',ember:'#ff805e',ice:'#73d9ff',mint:'#78e9ae',lilac:'#d3acff',chalk:'#edf4f2'};
export const BADGES={petrel:'Petrel',sun:'Dawn',wrench:'Repair',shield:'Guard',star:'Wayfinder',pike:'Pike',ore:'Miner',anchor:'Anchor',rescue:'Rescue',harvest:'Harvest',sail:'Sail',crown:'Crown'};
export const validColours=(mark,colour)=>typeof mark==='string'&&typeof colour==='string'&&Object.hasOwn(BADGES,mark)&&Object.hasOwn(COLOURS,colour);
