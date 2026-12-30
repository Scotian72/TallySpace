import {stamp} from './PixelStamps.js';
import {cargoTicket,protectedLot} from '../engine/CargoTicket.js';
import {formatTallies as gt} from '../currency.js';
import {systemById} from '../data/systems.js';
import {GOODS} from '../data/trade.js';

const filters={all:'All goods',held:'In my hold',ready:'Available to buy',bid:'Can sell here',profit:'Profitable sales',makes:'Local exports',needs:'Local demand',law:'Licensed goods'};
function match(s,v,g,key){
  switch(key){
    case 'held':return g.held>0;
    case 'ready':return g.maxBuy>0;
    case 'bid':return g.maxSell>0;
    case 'profit':return g.maxSell>0&&cargoTicket(s,v,g.id,'sell',g.maxSell).profit>0;
    case 'makes':case 'needs':return g.tag===key;
    case 'law':return !g.illegal;
    default:return true;
  }
}
const field=(label,value,kind='')=>'<span>'+label+'<b class="'+kind+'">'+value+'</b></span>';
function price(ui,s,v,esc){
  const {id,side,qty,days}=ui.ticket;
  const g=v.goods.find(row=>row.id===id),buy=side==='buy';
  const limit=s.getMetrics().dailyBurn;
  const result=cargoTicket(s,v,id,side,qty);
  const keep=Math.ceil(limit*days);
  const {total,avg,after,profit,free,impact,basis,held,blended}=result;
  const below=buy&&after<keep;
  const risk=g.illegal?'<p class="bad">Unlicensed freight. Inspectors may seize it.</p>':'';
  const best=g.known;
  const known=best?'<small>Best remembered bid · '+esc(systemById[best.id].short)+' · '+gt(best.price)+' each · '+(best.age?best.age+' days ago':'today')+'. Check access and freight costs.</small>':'';
  if(result.issue)return risk+'<p class="warning">'+esc(result.issue)+'</p>'+known;
  return risk+'<div class="lot-math">'+
    field(buy?'Total cost':'Proceeds',gt(total))+field('Average unit',gt(avg))+
    (buy?field('New average cost',gt(blended)):field('Cost of units sold',gt(basis)))+
    (buy?'':field('Trade profit',gt(profit),profit>=0?'good':'bad'))+
    field('Cash left',gt(after),below?'bad':'')+field('Free hold',free)+
    field('Aboard after',held)+field('Fixed costs covered',limit>0?Math.max(0,Math.floor(after/limit))+' days':'—')+
    '</div><small>Price impact · '+gt(impact)+' on this lot. '+(buy?'':"Profit excludes travel costs.")+'</small>'+
    (buy&&days?'<small class="'+(below?'bad':'')+'">Keep '+gt(keep)+' for '+days+' days of fixed costs. '+(below?'Reduce the lot or change this ticket’s reserve.':'')+'</small>':'')+
    '<button class="btn-primary" type="button" data-action="trade-'+side+'" data-arg="'+id+'|'+qty+'" '+(below?'disabled':'')+'>'+(buy?'Buy ':'Sell ')+qty+' '+g.short+' · '+gt(total)+'</button>'+known;
}

export function counter(ui,s,v,esc){
  if(!v.open)return '';
  const items=v.goods.filter(row=>!v.spotGood||row.id===v.spotGood);
  if(!items.length)return '';
  if(!ui.ticket||ui.ticket.port!==v.station||!items.some(g=>g.id===ui.ticket.id)){
    const start=items.find(g=>g.maxSell)||items.find(g=>g.maxBuy)||items[0];
    ui.ticket={port:v.station,id:start.id,side:start.maxSell||v.spotGood?'sell':'buy',qty:Math.max(1,Math.min(10,start.maxSell||start.maxBuy)),days:0,filter:'all'};
  }
  const t=ui.ticket,g=items.find(row=>row.id===t.id);
  const shown=items.filter(row=>match(s,v,row,t.filter));
  const sizes=[['one','1'],['ten','10'],['half','Half'],['max','Max']];
  const button=(k,x,on=false)=>'<button type="button" class="btn-secondary" data-action="lot-select" data-arg="'+k+'" aria-pressed="'+on+'">'+x+'</button>';
  return `<section class="panel cargo-counter" id="cargo-counter">
    <div class="panel-head"><h2>${stamp('Freight')} Cargo exchange</h2>
    <span>${v.free} free of ${v.capacity} · ${gt(s.company.cash)}</span></div>
    <div class="lot-controls"><label>Show <select data-action="lot-filter">${Object.entries(filters).map(([key,label])=>'<option value="'+key+'" '+(t.filter===key?'selected':'')+'>'+label+'</option>').join('')}</select></label>
    <small>Choose a lot to price it. Immediate orders remain in the full board below.</small></div>
    <div class="lot-rack">${shown.map(row=>button(row.id,stamp(row.id)+'<span>'+row.short+'</span><small>'+(row.held?row.held+' held':row.buy?gt(row.buy):'—')+'</small>',row===g)).join('')||'<small>No goods match.</small>'}</div>
    ${shown.includes(g)?`<div class="lot-ticket"><div><b>${stamp(g.id)}${g.name}</b>
      <small>${g.offered} offered · ${g.held} held${g.held?` · buyer takes ${g.maxSell}`:""}</small>
      ${g.factoryOrder!=null?'<small>Factory room '+g.factoryOrder+'</small>':''}
      ${g.buyerFunds!=null?'<small>Buyer cash '+gt(g.buyerFunds)+'</small>':''}
      <div class="lot-controls">${!v.spotGood?button('buy','Buy '+(g.buy?gt(g.buy):'—'),t.side==='buy'):''}${button('sell','Sell '+(g.sell?gt(g.sell):'—'),t.side==='sell')}</div>
      <label>Units <input id="lot-units" type="number" inputmode="numeric" min="1" step="1" value="${Number.isSafeInteger(t.qty)?t.qty:''}"></label>
      <div class="lot-controls">${sizes.map(([id,label])=>button(id,label)).join('')}</div>
      ${t.side==='buy'?'<label>Keep cash on this ticket<select data-action="lot-days">'+[0,3,7,14,28].map(n=>'<option value="'+n+'" '+(n===t.days?'selected':'')+'>'+(n?n+' days of fixed costs':'No reserve')+'</option>').join('')+'</select></label>':''}
      </div><div class="lot-cost" id="lot-cost" aria-live="polite">${price(ui,s,v,esc)}</div></div>
      <div class="lot-controls"><button type="button" data-action="lot-find" data-arg="supply">Find sources</button>
      <button type="button" data-action="lot-find" data-arg="buyer">Find buyers</button></div>`:button('all','Clear filter')}
  </section>`;
}
export function refreshLot(ui,s,qty,esc){
  ui.ticket.qty=qty;
  ui.el('lot-cost').innerHTML=price(ui,s,s.getMarketView(),esc);
}
export function lotControl(ui,s,action,arg,esc){
  const t=ui.ticket,v=s.getMarketView();
  if(!v.open||!t||t.port!==v.station)return;
  if(action==='lot-find'){
    ui.chartScope='';ui.chartPage=0;ui.chartCategory=arg;ui.chartQuery=GOODS[t.id].short;
    ui.mapOverview=false;ui.chartLookup=null;ui.showTab('bridge');
    const query=ui.el('chart-query');
    query?.focus();query?.scrollIntoView({block:'center'});return;
  }
  if(action==='lot-filter'||arg==='all'){
    t.filter=arg;
    const first=v.goods.find(g=>(!v.spotGood||v.spotGood===g.id)&&match(s,v,g,arg));
    if(first){t.id=first.id;t.side=first.maxSell||v.spotGood?'sell':'buy';}
  }else if(action==='lot-days')t.days=Number(arg);
  else if(Object.hasOwn(GOODS,arg)){t.id=arg;t.side=v.spotGood||v.goods.find(g=>g.id===arg).maxSell?'sell':'buy';}
  else if(['buy','sell'].includes(arg))t.side=arg;
  const g=v.goods.find(row=>row.id===t.id);
  const max=t.side==='buy'?protectedLot(s,v,g.id,Math.ceil(s.getMetrics().dailyBurn*t.days)):g.maxSell;
  if(arg==='one'||arg==='ten')t.qty=arg==='one'?1:10;
  else if(arg==='max'||arg==='half')t.qty=Math.max(1,arg==='max'?max:Math.floor(max/2));
  else if(action!=='lot-days')t.qty=Math.max(1,Math.min(max,10));
  const focus=document.activeElement?.dataset;
  ui.el('cargo-counter').outerHTML=counter(ui,s,v,esc);
  const controls=ui.el('cargo-counter')?.querySelectorAll('[data-action]');
  [...(controls??[])].find(c=>c.dataset.action===focus?.action&&c.dataset.arg===focus?.arg)?.focus({preventScroll:true});
}
