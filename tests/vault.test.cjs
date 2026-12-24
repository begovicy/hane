const test=require('node:test'),assert=require('node:assert/strict'),H=require('../ledger.js'),V=require('../vault.js');
const pass='test-only-unique-password';
const db=H.append(H.blank(),{amount:123456,date:'2027-01-31',category:'Market',note:'Gizli örnek: İstanbul',kind:'expense',status:'paid'});
test('authenticated encrypted roundtrip with randomized salt and nonce',async()=>{
 const a=await V.seal(db,pass),b=await V.seal(db,pass);
 assert.notEqual(a.salt,b.salt);assert.notEqual(a.iv,b.iv);assert.notEqual(a.data,b.data);
 assert.ok(!JSON.stringify(a).includes('Gizli'));
 assert.deepEqual(await V.open(JSON.parse(JSON.stringify(a)),pass),db);
});
test('wrong password and altered ciphertext are rejected',async()=>{
 const a=await V.seal(db,pass);
 await assert.rejects(V.open(a,'wrong-password-123'));
 const data=Buffer.from(a.data,'base64');data[0]^=1;
 await assert.rejects(V.open({...a,data:data.toString('base64')},pass));
});
test('rejects unknown versions, KDF parameters, malformed envelope and short password',async()=>{
 const a=await V.seal(db,pass);
 for(const change of [{version:2},{iterations:999999999},{salt:'AAAA'},{iv:'!'},{extra:1}])await assert.rejects(V.open({...a,...change},pass));
 await assert.rejects(V.seal(db,'short'));
});
