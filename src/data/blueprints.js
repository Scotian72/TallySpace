// Company drawings are portable values. No session writes to the shared catalogue.
export const PROJECTS = {
  loft: { label: 'Hull architecture', days: 24, cash: 32000, metals: 4, parts: 3, unlock: 'Custom T2–3 classes and six structural points' },
  power: { label: 'Power and propulsion', needs: 'loft', days: 18, cash: 26000, metals: 3, parts: 4, unlock: 'Reactors and drives' },
  plate: { label: 'Composite structures', needs: 'loft', days: 18, cash: 23000, metals: 6, parts: 2, unlock: 'Holds and armour' },
  capital: { label: 'Capital construction', needs: 'plate', days: 42, cash: 68000, metals: 9, parts: 5, unlock: 'T4–6 classes, subject to faction clearance' },
  test: { label: 'High-load certification', needs: 'power', days: 30, cash: 49000, metals: 5, parts: 5, unlock: 'Rating 3 for researched systems' }
};

export const SITES = {
  orbital: { label: 'Orbital slipway', days: 36, cash: 88000, metals: 24, parts: 10 },
  surface: { label: 'Surface yard', days: 48, cash: 59000, metals: 12, parts: 8 }
};
export const FORMS = ['light','medium','heavy','bulk','flight','cruiser','charter','line','carrier'];
export const SECTIONS = {
  cargo: 'Hold frames · +15 cargo, −1% speed',
  tanks: 'Tankage · +12 fuel',
  grid: 'Power trunks · +2 output',
  mounts: 'Mounts · +1 fitting point'
};
export const VARIANTS = {
  overdrive: { slot: 'drive', tech: 'power', label: 'Fast drive', effect: '+5% speed, +4% burn, +1 draw' },
  cruise: { slot: 'drive', tech: 'power', label: 'Cruise drive', effect: '−5% burn, −2% speed' },
  turbine: { slot: 'reactor', tech: 'power', label: 'Boosted plant', effect: '+3 output, −5 cargo' },
  compact: { slot: 'reactor', tech: 'power', label: 'Compact plant', effect: '+9 cargo, −2 output' },
  truss: { slot: 'hold', tech: 'plate', label: 'Deep hold', effect: '+22 cargo, +4% burn' },
  bunker: { slot: 'hold', tech: 'plate', label: 'Auxiliary bunker', effect: '+20 fuel, −6 cargo' },
  belt: { slot: 'armor', tech: 'plate', label: 'Reinforced belt', effect: '−5% incoming damage, −3% speed' },
  brace: { slot: 'armor', tech: 'plate', label: 'Braced plating', effect: '−9% wear risk, −4 cargo' }
};
export const CUSTOM_SLOTS = ['drive', 'reactor', 'hold', 'armor'];
const safe = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
export function drawing(raw) {
  if (typeof raw?.name !== 'string' || !/^[\p{L}\p{N} '.-]{1,28}$/u.test(raw.name) || !raw.name.trim()) return null;
  const name = raw.name.trim();
  if (raw.kind === 'hull' && FORMS.includes(raw.frame)) {
    const allocation = Object.fromEntries(Object.keys(SECTIONS).map(k => [k, raw.allocation?.[k]]));
    const values = Object.values(allocation);
    if (values.some(n => !Number.isInteger(n) || n < 0 || n > 4) || values.reduce((a,b) => a+b,0) !== 6) return null;
    return { name, kind: 'hull', frame: raw.frame, allocation };
  }
  if (safe(VARIANTS, raw.kind) && [1,2,3].includes(raw.rating)) return { name, kind: raw.kind, rating: raw.rating };
  return null;
}

export function readPattern(d) {
  if (!d?.pattern) return null;
  const hull = drawing(d.pattern.hull);
  if (!hull || hull.kind !== 'hull' || hull.frame !== d.frame) return null;
  const pattern = { hull };
  for (const slot of CUSTOM_SLOTS) {
    const part = drawing(d.pattern[slot]);
    if (part && VARIANTS[part.kind]?.slot === slot && d[slot] === 'standard') pattern[slot] = part;
  }
  return pattern;
}

// Recompute every number from validated drawings, including after loading a save.
export function engineering(d) {
  const pattern = readPattern(d);
  if (!pattern) return null;
  const a = pattern.hull.allocation;
  const r = kind => {
    const p = pattern[VARIANTS[kind].slot];
    return p?.kind === kind ? p.rating : 0;
  };
  const points = CUSTOM_SLOTS.reduce((n,k) => n + (pattern[k]?.rating ?? 0), 0);
  return {
    cargo: 15*a.cargo + 9*r('compact') - 5*r('turbine') + 22*r('truss') - 6*r('bunker') - 4*r('brace'),
    fuel: 12*a.tanks + 20*r('bunker'), capacity: a.mounts, points,
    output: 2*a.grid + 3*r('turbine') - 2*r('compact'), draw: r('overdrive'),
    cost: 18000 + 9500*points, days: 4 + points,
    effects: {
      speedMult: 1 - .01*a.cargo + .05*r('overdrive') - .02*r('cruise') - .03*r('belt'),
      fuelUseMult: 1 + .04*r('overdrive') - .05*r('cruise') + .04*r('truss'),
      damageMult: 1 - .05*r('belt'), wearMult: 1 - .09*r('brace')
    }
  };
}
