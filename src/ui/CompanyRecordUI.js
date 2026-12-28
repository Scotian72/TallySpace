import { companyRecord } from '../engine/CompanyRecord.js';

const badges = {
  freight: ['#f3bb6b', 'M7 12l13-7 13 7v15l-13 8-13-8zM7 12l13 8 13-8M20 20v15M14 9l13 7v6'],
  security: ['#83b9ff', 'M20 5Q26 10 33 10V19Q33 29 20 36Q7 29 7 19V10Q14 10 20 5ZM13 20l5 5 10-11'],
  salvage: ['#ff9b78', 'M16 6h8v6h-8zM20 12v10Q30 22 30 29Q29 36 20 35Q11 35 9 25L15 28M10 6v12M30 6v12'],
  survey: ['#64e3dd', 'M20 4V9M20 31V36M4 20h5M31 20h5M20 7A13 13 0 1 1 19.9 7ZM26 14l-4 8-8 4 4-8z'],
  mining: ['#e6d16a', 'M6 28l7-12 14-4 7 13-8 8H12zM13 16l5 10 9-14M18 26l8 7M9 9l10-3 3 3'],
  passenger: ['#d1a3ff', 'M14 9a5 5 0 1 1-.1 0M27 12a4 4 0 1 1-.1 0M4 31Q5 22 14 22T24 31ZM24 23Q34 21 36 31H28'],
  shadow: ['#ff889c', 'M5 19Q20 6 35 19Q20 32 5 19ZM20 14a5 5 0 1 1-.1 0M8 33L32 6'],
  frontier: ['#91df97', 'M4 29Q20 22 36 29M7 34Q20 29 33 34M9 26a11 11 0 0 1 22 0M20 15V5h11l-3 3 3 3H20M17 24v-4h6v4']
};

function badge(id) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${badges[id][1]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
export function recordPanel(s, compact = false) {
  const rows = companyRecord(s);
  const earned = rows.filter(r => r.level).map(r => r.name + ' · ' + r.title);
  const summary = earned.length ? earned.slice(0,2).join('  /  ') + (earned.length > 2 ? '  +' + (earned.length-2) : '') : 'Eight paths open';
  const card = r => {
    const goal = r.next?.count ?? 36;
    const remaining = Math.max(0,goal-r.count);
    const unlock = r.day && r.day>s.day ? 'from day '+r.day : '';
    return `<article style="--ink:${badges[r.id][0]}">
      <header>${badge(r.id)}<div><strong>${r.name}</strong><small>${r.title ? r.title+' · day '+r.dates.at(-1) : 'Open'}</small></div></header>
      <p>${r.how}</p>
      <div class="record-meter"><i style="width:${Math.min(100,r.count/goal*100)}%"></i></div>
      <b>${r.count} point${r.count===1?'':'s'}${r.balance ? ' + '+r.balance+'/'+r.units : ''}</b>
      <small>${r.next ? r.next.title+' · '+(remaining ? remaining+' more' : 'next point')+(unlock ? ' · eligible '+unlock : '') : r.story}</small>
    </article>`;
  };
  return `<details class="panel company-record" id="record-${compact?'bridge':'finance'}"><summary>Company record · ${summary}</summary>
    <p>Each successful job earns a point. Earn First calls at 3 points, Established at 12 over 90 days and Legacy at 36 over a year. Keep working in that field to qualify once the time has passed.</p>
    <div class="record-grid">${rows.map(card).join('')}</div>
    <small>Records begin with work completed in v3.7.5. Opening the record never commits you to a career.</small>
  </details>`;
}
