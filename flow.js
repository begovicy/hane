(function(root){
'use strict';
const H=typeof module==='object'&&module.exports?require('./ledger.js'):root.Hane;
function daily(db,month,opening=0){
 if(!Number.isSafeInteger(opening)||Math.abs(opening)>H.MAX_AMOUNT)throw Error('Invalid opening amount.');
 const s=H.summary(db,month),[year,m]=H.dateParts(month+'-01');
 const n=new Date(Date.UTC(year,m,0)).getUTCDate();
 const data=Array.from({length:n},(_,i)=>({day:i+1,paidIncome:0,paidExpense:0,plannedIncome:0,plannedExpense:0,actual:0,forecast:0}));
 for(const e of s.entries){
  const d=data[Number(e.date.slice(-2))-1];
  const key=e.status+(e.kind==='income'?'Income':'Expense');
  d[key]+=e.amount;
 }
 let actual=opening,forecast=opening,low=opening,lowDay=0;
 for(const d of data){
  actual+=d.paidIncome-d.paidExpense;
  forecast+=d.paidIncome+d.plannedIncome-d.paidExpense-d.plannedExpense;
  d.actual=actual;d.forecast=forecast;
  if(forecast<low){low=forecast;lowDay=d.day}
 }
 return {data,low,lowDay,actual,forecast,opening};
}
const api={daily};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HaneFlow=api;
})(globalThis);
