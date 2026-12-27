import { CONTRACT_TYPE_NAMES, CONTRACT_TYPES } from './rules.js';
import { canFlyContract } from './smallCraft.js';

export const COMPANY_WORK = {
  freight: { label: 'Freight and urgent delivery', types: ['Freight', 'Emergency Delivery'] },
  security: { label: 'Escorts and bounty hunting', types: ['Escort', 'Bounty Hunt'] },
  salvage: { label: 'Scrapping and salvage', types: ['Scrapping', 'Salvage Lead'] },
  survey: { label: 'Scouting and survey', types: ['Scouting', 'Survey', 'Prospecting'] },
  mining: { label: 'Mining', types: ['Mining'] },
  passenger: { label: 'Passenger service', types: ['Passenger'] },
  shadow: { label: 'Off-book work', types: ['Smuggling', 'Piracy'] }
};

const mixKeys = Object.keys(COMPANY_WORK).filter((key) => COMPANY_WORK[key].types.length > 1 && key !== 'shadow');
export const FOCUS_OPTIONS = ['any', ...mixKeys, ...CONTRACT_TYPE_NAMES.filter((type) => !CONTRACT_TYPES[type].illegal)];

export const focusTypes = (focus) => focus === 'any' ? CONTRACT_TYPE_NAMES.filter((type) => !CONTRACT_TYPES[type].illegal)
  : Object.hasOwn(COMPANY_WORK, focus) ? COMPANY_WORK[focus].types : [focus];
export const focusAccepts = (focus, type) => focus === 'any' || focus === type || focusTypes(focus).includes(type);
export const focusLabel = (focus) => focus === 'any' ? 'Any suitable work'
  : Object.hasOwn(COMPANY_WORK, focus) ? COMPANY_WORK[focus].label : focus + ' only';
export const focusOptionsFor = (ship) => FOCUS_OPTIONS.filter((focus) => focusTypes(focus).some((type) => canFlyContract(ship, type)));
