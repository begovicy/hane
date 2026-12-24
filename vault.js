/* Versioned authenticated backup envelope. Only standard Web Crypto primitives. */
(function(root){
'use strict';
const H=typeof module==='object'&&module.exports?require('./ledger.js'):root.Hane;
const ITERATIONS=600000, LIMIT=8*1024*1024;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const aad=enc.encode('hane-backup/v1/PBKDF2-SHA256/600000/AES-256-GCM');
function engine(){if(!root.crypto?.subtle)throw Error('Bu tarayıcıda güvenli şifreleme kullanılamıyor.');return root.crypto}
function password(s){if(typeof s!=='string'||s.length<12||s.length>256)throw Error('Parola 12–256 karakter olmalı.');return enc.encode(s)}
function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function unb64(s,max){
 if(typeof s!=='string'||s.length>Math.ceil(max/3)*4||s.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Şifreli yedek biçimi geçersiz.');
 const result=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(result.length>max||b64(result)!==s)throw Error('Şifreli yedek biçimi geçersiz.');return result;
}
async function derive(pass,salt){
 const c=engine(),base=await c.subtle.importKey('raw',password(pass),'PBKDF2',false,['deriveKey']);
 return c.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(db,pass){
 H.validate(db);const data=enc.encode(JSON.stringify(db));if(data.length>LIMIT)throw Error('Yedek boyutu sınırı aşıldı.');
 const c=engine(),salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12));
 const key=await derive(pass,salt),cipher=await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,data);
 return {format:'hane-encrypted',version:1,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(cipher))};
}
async function open(envelope,pass){
 if(!envelope||Array.isArray(envelope)||Object.keys(envelope).sort().join(',')!=='cipher,data,format,iterations,iv,kdf,salt,version'||envelope.format!=='hane-encrypted'||envelope.version!==1||envelope.kdf!=='PBKDF2-SHA256'||envelope.iterations!==ITERATIONS||envelope.cipher!=='AES-256-GCM')throw Error('Desteklenmeyen şifreli yedek biçimi.');
 const salt=unb64(envelope.salt,16),iv=unb64(envelope.iv,12),data=unb64(envelope.data,LIMIT+16);
 if(salt.length!==16||iv.length!==12||data.length<16)throw Error('Şifreli yedek eksik.');
 const key=await derive(pass,salt);
 let plaintext;try{plaintext=await engine().subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,data)}
 catch{throw Error('Parola yanlış veya yedek değiştirilmiş.')}
 return H.validate(JSON.parse(dec.decode(plaintext)));
}
const api={seal,open};if(typeof module==='object'&&module.exports)module.exports=api;else root.HaneVault=api;
})(globalThis);
