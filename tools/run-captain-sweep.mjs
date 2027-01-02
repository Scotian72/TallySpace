import {sweep} from './recovery-careers.mjs';
const start=Number(process.argv[2]??50100),count=Number(process.argv[3]??30);
if(!Number.isSafeInteger(start)||start<1||!Number.isSafeInteger(count)||count<1||count>10000)throw Error('Expected positive seed and 1–10000 careers');
sweep(start,count,row=>console.log(JSON.stringify(row)));
