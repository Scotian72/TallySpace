// Eight crews that have no older industrial office or regular freight lane.
// Their own tenders, stolen goods, operating costs and boats fund expansion.
// The other 22 use CompanyEconomy or their existing lane accounts.
const berths=[3,2,1,1,1],capital=[7800,5700,3700,3000,2050];
const buy=2400,resale=1050;
const amount=(v,limit=1e10)=>Number.isSafeInteger(v)&&v>=0&&v<=limit?v:0;
export function initial(m){
 return {cash:capital[m.rank],boats:berths[m.rank],fees:0,receipts:0,expenses:0,
   added:0,sold:0,yard:0,slots:0,booked:0};
}
export function balances(m,x){
 return x.cash===capital[m.rank]+x.receipts-x.expenses-x.fees-x.added*buy+x.sold*resale&&
   x.boats+Number(!!x.yard)===berths[m.rank]+x.added-x.sold;
}
export function loadOperator(m,raw,day){
 const x=initial(m);
 if(!raw)return x;
 const r=Object.fromEntries(Object.keys(x).map(k=>[k,amount(raw[k])]));
 if(!balances(m,r)||r.boats>4||r.slots>r.boats||r.yard>day+56||
    r.yard&&r.yard<=day-28||r.booked>day||r.yard&&r.boats===4)return x;
 return r;
}
export function checkCapacity(x,day,cost){
 return x.boats>0&&x.cash>=cost&&(x.booked!==day||x.slots<x.boats);
}
export function post(x,day,price,cost){
 x.receipts+=price;x.expenses+=cost;x.cash+=price-cost;
 x.slots=x.booked===day?x.slots+1:1;x.booked=day;
}
export function review(x,day,cut){
 if(x.yard&&x.yard<=day){x.yard=0;x.boats++;}
 x.slots=0;
 if(!x.boats)return;
 // Crew retainers and dock charges still fall due between awards.
 const invoice=x.boats*(18+Math.ceil(cut/4)+((day-1)%336===0?96:0));
 if(x.cash<invoice+350&&(x.boats>1||x.cash<invoice)){
   x.boats--;x.sold++;x.cash+=resale;
 }
 const paid=Math.min(x.cash,invoice);
 x.fees+=paid;x.cash-=paid;
 if(!x.boats||x.yard||cut||x.boats>=4||x.cash<buy+4100||x.booked<day-28)return;
 x.cash-=buy;x.added++;x.yard=day+56;
}
