// Procedural SVG art: icons, crew portraits, the sector map, and the ship
// schematic. Everything is drawn from game state, so there are no image files
// to ship and every crew member and ship looks consistent between sessions.

const attr = (v) => String(v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// Small deterministic hash so a name always draws the same face.
export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function conditionColor(value) {
  if (value >= 70) return 'var(--good)';
  if (value >= 40) return 'var(--warn)';
  return 'var(--bad)';
}

// ------------------------------------------------------------------ icons
const ICON_PATHS = {
  day: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cash: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.8 0-3 .8-3 2s1.2 1.7 3 2 3 .9 3 2.1-1.3 1.9-3 1.9c-1.5 0-2.6-.6-3-1.6M12 6.5v11"/>',
  loan: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  rep: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  fuel: '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M15 9h2.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V8l-3-3M8 7h4"/>',
  hull: '<path d="M12 3l8 3.5v5.5c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6.5z"/>',
  morale: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.1 2 3.5 2s2.5-.7 3.5-2M9 9.5h.01M15 9.5h.01"/>',
  crew: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3.2-6 6.5-6s6 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.7.3 4.6 2.3 5 5.3"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.5-6.5M14.5 6.5L13 5a4 4 0 0 0-5.5 5.5L3 15l3 3 4.5-4.5"/>',
  warning: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  ship: '<path d="M12 2l4 7v9l-4 4-4-4V9z"/><path d="M8 13l-4 3v3l4-1M16 13l4 3v3l-4-1"/>',
  route: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6"/>',
  yard: '<path d="M3 21V9l6 3V9l6 3V5l6 3v13z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
  injury: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 7v10M7 12h10"/>',
  star: '<path d="M12 4l2.2 4.6 5 .6-3.7 3.4 1 5L12 15.2 7.5 17.6l1-5L4.8 9.2l5-.6z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  forward: '<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/>',
  save: '<path d="M5 3h11l4 4v14H4V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-6h8v6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  module: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M4 9h5M4 15h5M14 9h3M14 13h3"/>'
};

export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] ?? ''}</svg>`;
}

// ---------------------------------------------------------------- portraits
const SKIN = {
  human: [['#f2c9a0', '#d9a477'], ['#c68a5a', '#a86d42'], ['#8d5a3b', '#6f432a'], ['#f5d6b8', '#dfb38d'], ['#5c3a27', '#432819']],
  mammalian: [['#b08560', '#8c6646'], ['#d1b08a', '#aa8b66'], ['#7d6a5a', '#5f4f42'], ['#e2c9a6', '#bba07d']],
  reptilian: [['#6f9b5a', '#547a43'], ['#4f8a7b', '#3a6a5e'], ['#9aa45a', '#7a8343'], ['#5d7d9b', '#465f78']],
  amphibian: [['#7fc7b5', '#5ea594'], ['#9ad07a', '#78ad5b'], ['#73a9d6', '#5689b4'], ['#c3b26b', '#a19050']],
  avian: [['#e8d9b5', '#c9b88f'], ['#c7cfd9', '#a6aebb'], ['#d9b38c', '#b8916b'], ['#a7c4d6', '#86a3b5']],
  rock: [['#8a8f99', '#6b707a'], ['#9c8f80', '#7c7062'], ['#6f7d86', '#55626a'], ['#a3968a', '#837669']]
};
const HAIR = ['#1f1a17', '#4a2f1f', '#8a5a2b', '#c9a35b', '#b9442f', '#d9d4cc', '#2f3d5c', '#6b3f7a'];
const ROLE_COLOR = { command: '#38bdf8', navigation: '#a78bfa', engineering: '#f59e0b', operations: '#34d399', generalist: '#94a3b8' };

export function avatar(crew, size = 56) {
  const seed = hashString(`${crew.name}|${crew.species}`);
  const r = seeded(seed);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const sp = SKIN[crew.species] ? crew.species : 'human';
  const [skin, shade] = pick(SKIN[sp]);
  const hair = pick(HAIR);
  const uniform = ROLE_COLOR[crew.rolePreference] ?? ROLE_COLOR.generalist;
  const bg = `hsl(${seed % 360} 35% 18%)`;
  const eyeY = 41 + r() * 3;
  const eyeGap = 8 + r() * 2;
  const mouthW = 5 + r() * 4;
  const parts = [];
  // shoulders / uniform
  parts.push(`<path d="M14 100 C16 80 30 72 50 72 C70 72 84 80 86 100 Z" fill="${uniform}" opacity="0.9"/>`);
  parts.push(`<path d="M40 73 L50 84 L60 73" fill="none" stroke="#0b1224" stroke-width="3"/>`);
  if (crew.isCaptain) parts.push(`<path d="M24 84h10M24 89h10" stroke="#fde047" stroke-width="2.5"/>`);
  parts.push(`<rect x="43" y="60" width="14" height="16" rx="4" fill="${shade}"/>`);

  switch (sp) {
    case 'mammalian': {
      parts.push(`<path d="M27 30 L22 10 L40 22 Z M73 30 L78 10 L60 22 Z" fill="${shade}"/><path d="M28 27 L25 15 L36 23 Z M72 27 L75 15 L64 23 Z" fill="#f0b7a8" opacity="0.6"/>`);
      parts.push(`<ellipse cx="50" cy="44" rx="23" ry="24" fill="${skin}"/>`);
      parts.push(`<ellipse cx="50" cy="54" rx="11" ry="8" fill="${shade}" opacity="0.55"/><ellipse cx="50" cy="50" rx="3.5" ry="2.5" fill="#2b1d17"/>`);
      parts.push(`<path d="M30 36 q20 -12 40 0" stroke="${shade}" stroke-width="5" fill="none" opacity="0.7"/>`);
      break;
    }
    case 'reptilian': {
      parts.push(`<path d="M50 14 L56 24 L50 22 L44 24 Z" fill="${shade}"/><path d="M50 10 L54 18 M42 16 L46 22 M58 16 L54 22" stroke="${shade}" stroke-width="3"/>`);
      parts.push(`<path d="M28 42 C28 24 72 24 72 42 L70 56 C66 66 34 66 30 56 Z" fill="${skin}"/>`);
      for (let i = 0; i < 6; i += 1) parts.push(`<circle cx="${34 + r() * 32}" cy="${28 + r() * 14}" r="${1.5 + r() * 1.5}" fill="${shade}" opacity="0.7"/>`);
      parts.push(`<path d="M40 58 q10 4 20 0" stroke="${shade}" stroke-width="2" fill="none"/>`);
      break;
    }
    case 'amphibian': {
      parts.push(`<ellipse cx="50" cy="47" rx="27" ry="21" fill="${skin}"/>`);
      parts.push(`<circle cx="${50 - eyeGap - 3}" cy="33" r="9" fill="${skin}"/><circle cx="${50 + eyeGap + 3}" cy="33" r="9" fill="${skin}"/>`);
      for (let i = 0; i < 5; i += 1) parts.push(`<circle cx="${30 + r() * 40}" cy="${44 + r() * 14}" r="${1.4 + r() * 2}" fill="${shade}" opacity="0.6"/>`);
      break;
    }
    case 'avian': {
      parts.push(`<path d="M36 20 Q42 4 48 18 Q52 2 58 18 Q66 6 64 24" fill="${hair}" />`);
      parts.push(`<ellipse cx="50" cy="44" rx="21" ry="24" fill="${skin}"/>`);
      parts.push(`<path d="M44 48 L50 62 L56 48 Z" fill="#e0a43a"/><path d="M44 48 L56 48" stroke="#a8721f" stroke-width="1.5"/>`);
      break;
    }
    case 'rock': {
      parts.push(`<path d="M30 30 L42 18 L62 18 L72 32 L70 58 L58 68 L42 68 L30 58 Z" fill="${skin}"/>`);
      parts.push(`<path d="M42 18 L48 34 L30 30 M62 18 L56 30 L72 32 M30 58 L44 52 L42 68 M70 58 L58 54 L58 68" stroke="${shade}" stroke-width="2" fill="none"/>`);
      break;
    }
    default: {
      const hairStyle = Math.floor(r() * 4);
      if (hairStyle === 3) parts.push(`<path d="M27 48 Q24 72 34 76 L66 76 Q76 72 73 48 Z" fill="${hair}"/>`);
      parts.push(`<ellipse cx="50" cy="45" rx="21" ry="24" fill="${skin}"/>`);
      parts.push(`<ellipse cx="29" cy="47" rx="3.5" ry="5" fill="${shade}"/><ellipse cx="71" cy="47" rx="3.5" ry="5" fill="${shade}"/>`);
      if (hairStyle === 0) parts.push(`<path d="M29 40 Q30 18 50 18 Q70 18 71 40 Q62 28 50 30 Q38 28 29 40 Z" fill="${hair}"/>`);
      if (hairStyle === 1) parts.push(`<path d="M29 38 Q28 16 50 16 Q72 16 71 38 L71 30 Q60 22 40 26 Q32 30 29 38 Z" fill="${hair}"/>`);
      if (hairStyle === 2) parts.push(`<path d="M30 34 Q40 20 50 20 Q60 20 70 34" stroke="${hair}" stroke-width="4" fill="none"/>`);
      if (hairStyle === 3) parts.push(`<path d="M29 42 Q28 16 50 16 Q72 16 71 42 Q64 26 50 26 Q36 26 29 42 Z" fill="${hair}"/>`);
      if (r() < 0.25) parts.push(`<path d="M38 58 q12 9 24 0 q-2 8 -12 9 q-10 -1 -12 -9z" fill="${hair}" opacity="0.85"/>`);
    }
  }
  // Eyes and mouth (shared).
  const slit = sp === 'reptilian';
  const big = sp === 'amphibian';
  const eyeR = big ? 5 : 3;
  const ey = big ? 33 : eyeY;
  const exL = 50 - eyeGap - (big ? 3 : 0);
  const exR = 50 + eyeGap + (big ? 3 : 0);
  parts.push(`<circle cx="${exL}" cy="${ey}" r="${eyeR + 1.2}" fill="#f8fafc"/><circle cx="${exR}" cy="${ey}" r="${eyeR + 1.2}" fill="#f8fafc"/>`);
  if (slit) parts.push(`<ellipse cx="${exL}" cy="${ey}" rx="1.1" ry="${eyeR}" fill="#111"/><ellipse cx="${exR}" cy="${ey}" rx="1.1" ry="${eyeR}" fill="#111"/>`);
  else parts.push(`<circle cx="${exL}" cy="${ey}" r="${eyeR * 0.6}" fill="#111"/><circle cx="${exR}" cy="${ey}" r="${eyeR * 0.6}" fill="#111"/>`);
  if (sp !== 'avian' && sp !== 'reptilian') {
    const mood = (crew.morale ?? 60) >= 60 ? 4 : (crew.morale ?? 60) >= 30 ? 0.5 : -3;
    parts.push(`<path d="M${50 - mouthW} 58 Q50 ${58 + mood} ${50 + mouthW} 58" stroke="#3b1f1a" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  }
  if (crew.injuredDays > 0) parts.push(`<rect x="60" y="20" width="16" height="6" rx="2" fill="#f8fafc" transform="rotate(-30 68 23)"/><path d="M66 20v6" stroke="#ef4444" stroke-width="2" transform="rotate(-30 68 23)"/>`);
  if (crew.isFounder) parts.push(`<circle cx="84" cy="16" r="9" fill="#fde047"/><path d="M84 10l1.8 3.6 4 .5-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.5z" fill="#713f12"/>`);
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${attr(crew.name)}"><rect width="100" height="100" rx="18" fill="${bg}"/>${parts.join('')}</svg>`;
}

// ---------------------------------------------------------------- sector map
function starfield(w, h, count, seed) {
  const r = seeded(seed);
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const size = r() < 0.08 ? 1.6 : r() * 0.9 + 0.3;
    out += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${size.toFixed(2)}" fill="#fff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  return out;
}

export function securityColor(sec) {
  if (sec >= 70) return '#22c55e';
  if (sec >= 45) return '#eab308';
  if (sec >= 30) return '#f97316';
  return '#ef4444';
}

// `canTravelTo` lists systems the player can click to fly to right now.
export function sectorMap({ systems, systemById, ship, progress = 0, canTravelTo = [], highlight = null, destinationHint = null }) {
  const lanes = new Set();
  let laneSvg = '';
  systems.forEach((a) => a.connectedSystems.forEach((id) => {
    const key = [a.id, id].sort().join('|');
    if (lanes.has(key)) return;
    lanes.add(key);
    const b = systemById[id];
    const active = ship.travelPlan && [ship.travelPlan.from, ship.travelPlan.to].sort().join('|') === key;
    laneSvg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="lane ${active ? 'lane--active' : ''}"/>`;
  }));

  let nodes = '';
  systems.forEach((s) => {
    const here = !ship.travelPlan && ship.location === s.id;
    const target = ship.travelPlan?.to === s.id;
    const clickable = canTravelTo.includes(s.id);
    const color = securityColor(s.security);
    const hl = highlight === s.id || destinationHint === s.id;
    nodes += `<g class="node ${clickable ? 'node--click' : ''}" ${clickable ? `data-travel="${s.id}" tabindex="0" role="button" aria-label="Fly to ${attr(s.name)}"` : ''} transform="translate(${s.x} ${s.y})">
      <circle r="26" fill="${color}" opacity="0.07"/>
      ${here || target || hl ? `<circle r="20" fill="none" stroke="${here ? '#38bdf8' : '#fde047'}" stroke-width="2" stroke-dasharray="${here ? '0' : '4 3'}" class="${here ? 'pulse' : ''}"/>` : ''}
      <circle r="11" fill="#0b1224" stroke="${color}" stroke-width="3"/>
      <circle r="4.5" fill="${color}"/>
      ${s.yard ? `<g transform="translate(9 -20)"><rect x="0" y="0" width="16" height="13" rx="3" fill="#0b1224" stroke="#f59e0b"/><path d="M3 10V6l3 1.5V6l3 1.5V4l4 2v4z" fill="#f59e0b"/></g>` : ''}
      <text y="30" class="node-label">${attr(s.short ?? s.name)}</text>
      <text y="42" class="node-sub">SEC ${s.security} · ⛽ $${s.fuelPrice}</text>
    </g>`;
  });

  let shipSvg = '';
  const plan = ship.travelPlan;
  const from = systemById[plan ? plan.from : ship.location];
  const to = plan ? systemById[plan.to] : from;
  const t = plan ? Math.max(0.04, Math.min(0.96, progress)) : 0;
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  const angle = plan ? (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90 : -45;
  const offset = plan ? '' : 'translate(-22 -22)';
  shipSvg = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) ${offset} rotate(${angle.toFixed(1)})" class="map-ship">
    <path d="M0 -10 L6 6 L0 3 L-6 6 Z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.5"/>
    ${plan ? '<path d="M-2 6 L0 13 L2 6" fill="#f97316" class="flame"/>' : ''}
  </g>`;

  return `<svg class="sector-map" viewBox="0 0 600 380" role="img" aria-label="Sector map of the Tally Reach">
    <defs><radialGradient id="neb1" cx="0.7" cy="0.3" r="0.6"><stop offset="0" stop-color="#7c3aed" stop-opacity="0.22"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/></radialGradient>
    <radialGradient id="neb2" cx="0.2" cy="0.8" r="0.5"><stop offset="0" stop-color="#0ea5e9" stop-opacity="0.18"/><stop offset="1" stop-color="#0ea5e9" stop-opacity="0"/></radialGradient></defs>
    <rect width="600" height="380" fill="#030712"/>
    <rect width="600" height="380" fill="url(#neb1)"/><rect width="600" height="380" fill="url(#neb2)"/>
    ${starfield(600, 380, 140, 7)}
    ${laneSvg}${nodes}${shipSvg}
  </svg>`;
}

// ------------------------------------------------------------ ship schematic
// Rooms are laid out on a 0-100 grid inside each hull silhouette.
const LAYOUTS = {
  'old-freighter': {
    hull: 'M8 38 L20 26 L150 26 L160 20 L250 20 L262 30 L262 70 L250 80 L160 80 L150 74 L20 74 L8 62 Z',
    rooms: {
      bridge: [12, 38, 26, 24], sensors: [40, 30, 22, 18], crewQuarters: [40, 52, 22, 18], medicalBay: [64, 30, 20, 18],
      lifeSupport: [64, 52, 20, 18], cargoBay: [86, 30, 70, 40], weaponsBay: [158, 24, 22, 14], engineeringBay: [158, 40, 32, 30],
      reactor: [192, 26, 30, 48], engines: [224, 24, 34, 52]
    }
  },
  'old-corvette': {
    hull: 'M6 50 L40 24 L120 18 L150 8 L200 10 L240 26 L262 34 L262 66 L240 74 L200 90 L150 92 L120 82 L40 76 Z',
    rooms: {
      bridge: [22, 40, 26, 20], sensors: [50, 30, 22, 18], weaponsBay: [50, 52, 22, 18], crewQuarters: [74, 28, 24, 20],
      medicalBay: [74, 52, 24, 20], lifeSupport: [100, 26, 24, 22], cargoBay: [100, 52, 40, 22], engineeringBay: [142, 20, 30, 28],
      reactor: [174, 28, 30, 44], engines: [206, 30, 50, 40]
    }
  },
  'old-cutter': {
    hull: 'M4 50 L50 32 L150 28 L190 14 L230 20 L262 40 L262 60 L230 80 L190 86 L150 72 L50 68 Z',
    rooms: {
      bridge: [14, 42, 30, 16], sensors: [46, 36, 26, 14], weaponsBay: [46, 52, 26, 12], crewQuarters: [74, 34, 22, 16],
      medicalBay: [74, 52, 22, 14], lifeSupport: [98, 34, 22, 16], cargoBay: [98, 52, 34, 14], engineeringBay: [134, 34, 24, 32],
      reactor: [160, 32, 26, 36], engines: [190, 24, 64, 52]
    }
  }
};
const ROOM_LABELS = {
  bridge: 'Bridge', sensors: 'Sensors', crewQuarters: 'Quarters', medicalBay: 'Med', lifeSupport: 'Life Sup.', cargoBay: 'Cargo',
  weaponsBay: 'Weapons', engineeringBay: 'Eng. Bay', reactor: 'Reactor', engines: 'Engines'
};
const ROOM_SHORT = { crewQuarters: 'Qtrs', weaponsBay: 'Wpns', lifeSupport: 'Life', sensors: 'Sens', engineeringBay: 'Eng', medicalBay: 'Med' };
export const COMPARTMENT_LABELS = { ...ROOM_LABELS, lifeSupport: 'Life Support', medicalBay: 'Medical Bay', crewQuarters: 'Crew Quarters', engineeringBay: 'Engineering Bay', hull: 'Hull' };

export function shipSchematic(ship) {
  const layout = LAYOUTS[ship.templateId] ?? LAYOUTS['old-corvette'];
  const hullColor = conditionColor(ship.compartments.hull ?? ship.integrity);
  const rooms = Object.entries(layout.rooms).map(([key, [x, y, w, h]]) => {
    const v = ship.compartments[key] ?? 100;
    const c = conditionColor(v);
    const small = w < 24 || h < 16;
    const label = w < 25 ? ROOM_SHORT[key] ?? ROOM_LABELS[key] : ROOM_LABELS[key];
    return `<g class="room"><title>${attr(COMPARTMENT_LABELS[key] ?? key)}: ${v}%</title>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${(0.12 + (100 - v) / 300).toFixed(2)}" stroke="${c}" stroke-width="1"/>
      <text x="${x + w / 2}" y="${y + h / 2 - (small ? 0 : 2)}" class="room-label">${label}</text>
      ${small ? '' : `<text x="${x + w / 2}" y="${y + h / 2 + 7}" class="room-val">${v}%</text>`}</g>`;
  }).join('');
  const flame = ship.travelPlan ? '<path d="M262 40 L282 50 L262 60" fill="#f97316" opacity="0.8" class="flame"/>' : '';
  return `<svg class="ship-schematic" viewBox="0 0 290 100" role="img" aria-label="Schematic of ${attr(ship.name)}">
    <defs><pattern id="grid" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke="#1e3a5f" stroke-width="0.4"/></pattern></defs>
    <rect width="290" height="100" fill="url(#grid)"/>
    ${flame}
    <path d="${layout.hull}" fill="#0b1224" stroke="${hullColor}" stroke-width="2.5"/>
    ${rooms}
  </svg>`;
}

// Mini contract-type badges.
const TYPE_COLORS = { Freight: '#38bdf8', Passenger: '#a78bfa', Survey: '#34d399', Escort: '#f87171', 'Salvage Lead': '#f59e0b', 'Emergency Delivery': '#f472b6' };
export function typeBadge(type) {
  return `<span class="type-badge" style="--type:${TYPE_COLORS[type] ?? '#94a3b8'}">${attr(type)}</span>`;
}
