import { watchChoices } from '../engine/WatchPolicy.js';

export function watchControls(o) {
  const choose=(key,title,labels)=>`<div class="policy-line"><strong>${title}</strong><div class="controls">
    ${watchChoices[key].map((choice,i)=>`<button class="btn-ghost" data-action="watch-order" data-arg="${key}|${choice}" aria-pressed="${choice===o[key]}">${labels[i]}</button>`).join('')}
    </div></div>`;
  return `<div class="policy-box">
    ${choose('mode','Captain’s discretion',['Ask me','Handle routine','Find other work'])}
    <p>${o.mode==='ask'?'Stop for decisions and offers.': 'Exchange news, leave wrecks, allow clean inspections and wait out hazards with spare fuel. File routine reports.'}
    ${o.mode==='independent'?'If work dries up, take eligible civilian loads or wait up to three days between jobs.':''}</p>
    ${choose('days','Watch length',['7 days','30 days','90 days'])}
    ${choose('odds','Minimum odds',['70%','80%','90%'])}
    ${choose('cap','Per departure or repair · GT',['0','2,500','7,500','15,000','40,000'])}
    ${o.mode==='ask'?'':choose('opportunities','Optional offers',['Pause','Pass them up'])}
    <p class="subtext">Local legal work · minimum 250 GT expected margin per day. Keep the larger of the HQ reserve and seven days of payroll. Service critical gear below 60%. Wages continue. Emergencies stop the watch. Ships finish voyages already underway.</p>
    </div>`;
}
