const test=require('node:test'),assert=require('node:assert/strict'),H=require('../ledger.js'),F=require('../flow.js');
const entry=(date,amount,kind,status='paid')=>({date,amount,kind,status,note:'Test',category:kind==='income'?'Maaş':'Market'});
test('daily actual and forecast reconcile to month totals',()=>{let d=H.blank();for(const e of [entry('2028-02-01',20000,'expense'),entry('2028-02-05',90000,'income'),entry('2028-02-14',40000,'expense','planned'),entry('2028-02-29',1000,'income','planned')])d=H.append(d,e);const r=F.daily(d,'2028-02'),s=H.summary(d,'2028-02');assert.equal(r.data.length,29);assert.equal(r.data[0].forecast,-20000);assert.equal(r.low,-20000);assert.equal(r.lowDay,1);assert.equal(r.actual,s.net);assert.equal(r.forecast,s.forecast);assert.equal(r.forecast,31000)});
test('same-day income and expense use closing balance, not row order',()=>{let d=H.append(H.blank(),entry('2027-02-01',30000,'expense','planned'));d=H.append(d,entry('2027-02-01',40000,'income','planned'));const r=F.daily(d,'2027-02');assert.equal(r.data.length,28);assert.equal(r.low,0);assert.equal(r.lowDay,0);assert.equal(r.forecast,10000);assert.equal(r.actual,0)});
test('empty months and adjacent months isolated',()=>{const d=H.append(H.blank(),entry('2028-04-01',10000,'income'));const r=F.daily(d,'2028-03');assert.equal(r.data.length,31);assert.ok(r.data.every(v=>v.actual===0&&v.forecast===0))});

test('opening scenario offsets all balances without mutating ledger',()=>{
 const d=H.append(H.blank(),entry('2027-02-01',30000,'expense','planned'));
 const before=JSON.stringify(d),r=F.daily(d,'2027-02',20000);
 assert.equal(r.forecast,-10000);assert.equal(r.actual,20000);assert.equal(r.low,-10000);assert.equal(r.lowDay,1);
 assert.equal(JSON.stringify(d),before);assert.equal(F.daily(d,'2027-02').forecast,-30000);
 const negative=F.daily(H.blank(),'2027-02',-5000);
 assert.equal(negative.low,-5000);assert.equal(negative.lowDay,0);
 assert.throws(()=>F.daily(d,'2027-02',1.5));assert.throws(()=>F.daily(d,'2027-02',H.MAX_AMOUNT+1));
});
