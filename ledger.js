(function(root){
'use strict';
const LIMIT=10000,MAX_AMOUNT=100000000000,CATEGORIES=['Maaş','Diğer gelir','Market','Kira','Faturalar','Ulaşım','Sağlık','Eğitim','Yeme içme','Alışveriş','Borç / taksit','Diğer'];
function money(s){
 if(typeof s!=='string')throw Error('Tutar metin olmalı.');
 s=s.trim();
 if(!/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(s))throw Error('Tutarı 1.250,50 biçiminde girin.');
 const [a,b='']=s.replaceAll('.','').split(',');
 const n=Number(a)*100+Number(b.padEnd(2,'0'));
 if(!Number.isSafeInteger(n)||n<1||n>MAX_AMOUNT)throw Error('Tutar izin verilen aralıkta değil.');
 return n;
}
function days(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}
function dateParts(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Geçerli tarih seçin.');
 const [y,m,d]=s.split('-').map(Number);
 if(y<1900||y>2199||m<1||m>12||d<1||d>days(y,m))throw Error('Geçerli tarih seçin.');
 return [y,m,d];
}
function addMonths(s,n){
 const [y,m,d]=dateParts(s);
 if(!Number.isSafeInteger(n)||n<0||n>119)throw Error('Geçersiz ay sayısı.');
 const v=y*12+m-1+n,year=Math.floor(v/12),month=v%12+1;
 const date=String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0')+'-'+String(Math.min(d,days(year,month))).padStart(2,'0');
 dateParts(date);return date;
}
function blank(){return {schema:1,nextId:1,entries:[]}}
function validEntry(e){
 if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).sort().join(',')!=='amount,category,date,id,kind,note,status')throw Error('Geçersiz kayıt.');
 if(!Number.isSafeInteger(e.id)||e.id<1||e.id>=Number.MAX_SAFE_INTEGER)throw Error('Geçersiz kayıt numarası.');
 if(!Number.isSafeInteger(e.amount)||e.amount<1||e.amount>MAX_AMOUNT)throw Error('Geçersiz kuruş tutarı.');
 dateParts(e.date);
 if(!['income','expense'].includes(e.kind)||!['paid','planned'].includes(e.status)||!CATEGORIES.includes(e.category))throw Error('Geçersiz kayıt türü.');
 if(typeof e.note!=='string'||e.note.length>160||/[\u0000-\u001f\u007f]/.test(e.note))throw Error('Açıklama en fazla 160 karakter olabilir; satır sonu içeremez.');
 return e;
}
function validate(db){
 if(!db||typeof db!=='object'||Array.isArray(db)||Object.keys(db).sort().join(',')!=='entries,nextId,schema'||db.schema!==1||!Array.isArray(db.entries)||db.entries.length>LIMIT||!Number.isSafeInteger(db.nextId)||db.nextId<1)throw Error('Geçersiz yedek dosyası.');
 const ids=new Set();
 for(const e of db.entries){validEntry(e);if(ids.has(e.id)||e.id>=db.nextId)throw Error('Çakışan kayıt numarası.');ids.add(e.id)}
 return db;
}
function append(db,entry,count=1,mode='split'){
 validate(db);
 if(!Number.isSafeInteger(count)||count<1||count>36||db.entries.length+count>LIMIT||db.nextId+count>Number.MAX_SAFE_INTEGER)throw Error('Kayıt veya taksit sınırı aşıldı.');
 if(!['split','repeat'].includes(mode))throw Error('Geçersiz plan türü.');
 if(!Number.isSafeInteger(entry.amount)||entry.amount<(mode==='split'?count:1)||entry.amount>MAX_AMOUNT)throw Error('Tutar taksitlere ayrılamıyor.');
 if(count>1&&(entry.kind!=='expense'||entry.status!=='planned'))throw Error('Taksitler planlanan gider olarak eklenir.');
 const base=mode==='repeat'?entry.amount:Math.floor(entry.amount/count),extra=mode==='repeat'?0:entry.amount%count;
 const entries=Array.from({length:count},(_,i)=>validEntry({...entry,id:db.nextId+i,date:addMonths(entry.date,i),amount:base+(i<extra?1:0),note:count===1?entry.note:entry.note.slice(0,146)+' ('+(i+1)+'/'+count+')'}));
 return validate({schema:1,nextId:db.nextId+count,entries:[...db.entries,...entries]});
}
function update(db,id,changes){
 validate(db);
 if(!db.entries.some(e=>e.id===id))throw Error('Kayıt bulunamadı.');
 return validate({...db,entries:db.entries.map(e=>e.id===id?validEntry({...e,...changes,id}):e)});
}
function remove(db,id){validate(db);return {...db,entries:db.entries.filter(e=>e.id!==id)}}
function summary(db,month){
 validate(db);dateParts(month+'-01');
 const entries=db.entries.filter(e=>e.date.startsWith(month+'-')).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
 let income=0,expense=0,plannedIncome=0,plannedExpense=0;
 const categories=new Map();
 for(const e of entries){
  if(e.kind==='income'){if(e.status==='paid')income+=e.amount;else plannedIncome+=e.amount}
  else{if(e.status==='paid')expense+=e.amount;else plannedExpense+=e.amount;const c=categories.get(e.category)||{category:e.category,paid:0,planned:0};c[e.status]+=e.amount;categories.set(e.category,c)}
 }
 return {entries,income,expense,plannedIncome,plannedExpense,net:income-expense,forecast:income+plannedIncome-expense-plannedExpense,categories:[...categories.values()].sort((a,b)=>(b.paid+b.planned)-(a.paid+a.planned)||a.category.localeCompare(b.category,'tr'))};
}
function upcoming(db,asOf,windowDays=30){
 validate(db);dateParts(asOf);
 if(!Number.isInteger(windowDays)||windowDays<0||windowDays>366)throw Error('Geçersiz vade aralığı.');
 const end=new Date(Date.parse(asOf+'T00:00:00Z')+windowDays*86400000).toISOString().slice(0,10);
 const pending=db.entries.filter(e=>e.kind==='expense'&&e.status==='planned'&&e.date<=end).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
 return {overdue:pending.filter(e=>e.date<asOf),due:pending.filter(e=>e.date>=asOf)};
}
function outlook(db,month){
 validate(db);dateParts(month+'-01');const data=[];
 for(let i=0;i<12;i++){
  let m;try{m=addMonths(month+'-01',i).slice(0,7)}catch{break}
  const s=summary(db,m);data.push({month:m,paid:s.expense,planned:s.plannedExpense});
 }
 return data;
}
function csv(db){
 validate(db);
 const q=x=>{x=String(x);if(/^[\s]*[=+\-@]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'};
 return '\uFEFFTarih;Tür;Kategori;Tutar (TL);Durum;Açıklama\r\n'+db.entries.map(e=>[e.date,e.kind==='income'?'Gelir':'Gider',e.category,(e.amount/100).toFixed(2).replace('.',','),e.status==='paid'?'Gerçekleşti':'Planlandı',e.note].map(q).join(';')).join('\r\n')+'\r\n';
}
function budget(db,month,category,limit){
 if(!CATEGORIES.includes(category)||!Number.isSafeInteger(limit)||limit<0||limit>MAX_AMOUNT)throw Error('Geçersiz bütçe hedefi.');
 const c=summary(db,month).categories.find(c=>c.category===category)||{paid:0,planned:0};
 const remaining=limit-c.paid,forecastRemaining=remaining-c.planned;
 return {limit,paid:c.paid,planned:c.planned,remaining,forecastRemaining,over:forecastRemaining<0};
}
function runway(db,month,count=6){
 validate(db);dateParts(month+'-01');
 if(![3,6,12].includes(count))throw Error('Gecersiz donem uzunlugu.');
 const months=[];let cumulative=0;
 for(let i=0;i<count;i++){
  let m;try{m=addMonths(month+'-01',i).slice(0,7)}catch{break}
  const s=summary(db,m);cumulative+=s.forecast;
  months.push({month:m,actual:s.net,forecast:s.forecast,cumulative,records:s.entries.length});
 }
 return months;
}
const api={money,dateParts,addMonths,blank,validate,append,update,remove,summary,upcoming,outlook,csv,CATEGORIES,LIMIT,MAX_AMOUNT,budget,runway};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Hane=api;
})(globalThis);
