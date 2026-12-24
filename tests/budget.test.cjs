const test=require('node:test'),assert=require('node:assert/strict'),H=require('../ledger.js');
const e={kind:'expense',category:'Market',date:'2027-02-03',amount:12001,status:'paid',note:'Food'};
test('category budget distinguishes actual and committed spending',()=>{
 let db=H.append(H.blank(),e);db=H.append(db,{...e,amount:7999,status:'planned'});db=H.append(db,{...e,kind:'income',amount:50000});db=H.append(db,{...e,date:'2027-03-01'});
 const r=H.budget(db,'2027-02','Market',25000);
 assert.deepEqual(r,{limit:25000,paid:12001,planned:7999,remaining:12999,forecastRemaining:5000,over:false});
 assert.equal(db.entries.length,4);
});
test('over budget and exact zero category budget',()=>{
 const db=H.append(H.blank(),e);
 assert.equal(H.budget(db,'2027-02','Market',10000).forecastRemaining,-2001);
 assert.equal(H.budget(db,'2027-02','Market',10000).over,true);
 assert.equal(H.budget(db,'2027-03','Market',0).over,false);
});
test('reject invalid budget assumptions',()=>{
 for(const a of [-1,1.1,Infinity,H.MAX_AMOUNT+1])assert.throws(()=>H.budget(H.blank(),'2027-02','Market',a));
 assert.throws(()=>H.budget(H.blank(),'2027-02','unknown',100));
 assert.throws(()=>H.budget(H.blank(),'2027-13','Market',100));
});
