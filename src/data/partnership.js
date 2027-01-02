// Founding articles set voting rights, economic rights and the first cash call.
export const ARTICLES = {
  equal: { label:'Equal partners', stake:50, cash:0, salary:0, text:'Share the upside. A deadlock can go to mediation.' },
  managing: { label:'Managing partner', stake:40, cash:-3000, salary:0, text:'Pay 3,000 GT for control. Your partner expects regular accounts.' },
  investor: { label:'Partner finances launch', stake:60, cash:4500, salary:0, text:'Another 4,500 GT to start. Your partner controls distributions during a dispute.' },
  salary: { label:'Salaried co-founder', stake:20, cash:0, salary:85, text:'Keep 80% and guarantee 85 GT a day, payable weekly, even during a downturn.' }
};
export const articleKey=k=>typeof k==='string'&&Object.hasOwn(ARTICLES,k)?k:'equal';
export const TERMS={
  cash:'Cash buyout', bank:'Forge loan', note:'26 weekly instalments', partial:'Buy 10 percentage points',
  silent:'Silent investor', split:'Divide the fleet', walk:'Keep the flagship and leave', force:'Compulsory buyout'
};
export const ISSUES={
  wages:'Unpaid crew', losses:'Failed assignments', leverage:'Excessive secured debt', piracy:'Illegal operations',
  dividend:'No distributions', respect:'Command dispute', control:'Management deadlock'
};
