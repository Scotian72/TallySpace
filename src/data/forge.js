// The Forge keeps the original bank's internal company id for old saves.
export const FORGE = {
  savingsPercent:25, minPayDays:180, notice:28, review:91, maxOperators:12,
  apr:0.08, downPercent:10, investorPercent:25, reserve:11000, wage:110, loanFund:1200000,
  shipClasses:['kestrel','mule'], cargo:['metals','parts','food','water','ore'],
  history:12, misses:3, acceptingDays:3
};
export const newForge=()=>({firms:[],events:[]});

const amount=n=>Number.isSafeInteger(n)&&n>=0;
export function restoreAccount(c){
  const a=c.forgeAccount;
  if(!a||!['paid','saved','used','days','last'].every(k=>amount(a[k]))||
    !amount(a.draws??0)||a.days>a.last||a.saved+a.used!==Math.floor(a.paid*FORGE.savingsPercent/100)+(a.draws??0))delete c.forgeAccount;
}

// Keep fractional savings across instalments. Unpaid wages never earn savings.
export function deposit(c,amountPaid,day){
  if(!c||c.isFounder||c.isPartner||c.robot||!Number.isSafeInteger(amountPaid)||amountPaid<=0)return;
  const a=c.forgeAccount??={paid:0,saved:0,used:0,days:0,last:0};
  a.paid+=amountPaid;
  a.saved=Math.floor(a.paid*FORGE.savingsPercent/100)+(a.draws??0)-a.used;
  if(day>a.last){a.last=day;a.days++;}
}
