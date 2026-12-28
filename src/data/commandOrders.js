// The same keys drive the selectors, save migration and validation.
export const CONTROL = { manual: 'Manual', assist: 'Advise me', watch: 'Watch captain', instant: 'Resolve instantly' };
export const ORDERS = {
  combat: ['Ship combat', CONTROL],
  objective: ['Ship objective', { protect: 'Suppress enemy guns', disable: 'Seek surrender', engage: 'Press attack', avoid: 'Disengage' }],
  retreat: ['Try to escape at hull', { 30: '30%', 45: '45%', 60: '60%', 75: '75%' }],
  air: ['Flight clearance', { hold: 'Keep aboard', screen: 'Screen', intercept: 'Flint intercept' }],
  boarding: ['Cutter boarding', CONTROL],
  approach: ['Boarding gear', { stun: 'Stun only', surge: 'Surge if useful' }],
  minimum: ['Minimum rescue chance', { 0: 'Any odds', 40: '40%', 60: '60%', 80: '80%', 90: '90%' }]
};
export const DEFAULT_ORDERS = { combat: 'manual', objective: 'protect', retreat: '45', air: 'hold', boarding: 'manual', approach: 'stun', minimum: '60' };
export const validOrder = (key, value) => Object.hasOwn(ORDERS, key) && typeof value === 'string' && Object.hasOwn(ORDERS[key][1], value);
export function loadOrders(raw) {
  const result = { ...DEFAULT_ORDERS };
  for (const key of Object.keys(result)) if (validOrder(key, raw?.[key])) result[key] = raw[key];
  return result;
}
export function loadControl(raw) {
  return validOrder('combat', raw?.control) ? { control: raw.control } : {};
}
