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

test('runway keeps exact monthly and cumulative differences, including empty months',()=>{
 let db=H.append(H.blank(),{...e,kind:'income',amount:50000});
 db=H.append(db,e);db=H.append(db,{...e,status:'planned',date:'2027-03-03',amount:20000});
 assert.deepEqual(H.runway(db,'2027-02',3),[
  {month:'2027-02',actual:37999,forecast:37999,cumulative:37999,records:2},
  {month:'2027-03',actual:0,forecast:-20000,cumulative:17999,records:1},
  {month:'2027-04',actual:0,forecast:0,cumulative:17999,records:0}
 ]);
 assert.equal(H.runway(db,'2199-12',12).length,1);
 assert.throws(()=>H.runway(db,'2027-02',0));
 assert.equal(db.entries.length,3);
});
