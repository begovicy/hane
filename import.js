(function(root){
'use strict';
const H=typeof module==='object'&&module.exports?require('./ledger.js'):root.Hane;
const MAX_ROWS=5000,MAX_CHARS=4*1024*1024;
function parse(text,separator=';'){
 if(typeof text!=='string'||text.length>MAX_CHARS||![';',',','\t'].includes(separator))throw Error('CSV boyutu veya ayırıcı geçersiz.');
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const rows=[];let row=[],field='',state=0;
 function push(){if(field.length>8192||row.length>=80)throw Error('CSV hücre veya sütun sınırı aşıldı.');row.push(field);field='';state=0}
 function finish(){push();if(row.some(v=>v.trim()))rows.push(row);row=[];if(rows.length>MAX_ROWS+1)throw Error('En fazla 5.000 hareket içe aktarılabilir.')}
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(state===1){
   if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else state=2}else field+=c;
  }else if(c===separator)push();
  else if(c==='\n')finish();
  else if(state===2)throw Error('Kapanış tırnağından sonra ayırıcı bekleniyor.');
  else if(c==='"'){if(field)throw Error('CSV içinde hatalı tırnak.');state=1}
  else field+=c;
  if(field.length>8192)throw Error('CSV hücresi çok uzun.');
 }
 if(state===1)throw Error('Kapanmamış CSV tırnağı.');
 if(row.length||field||state===2)finish();
 if(rows.length<2)throw Error('Başlık ve en az bir hareket gerekli.');
 const width=rows[0].length;
 if(width<2||rows.some(r=>r.length!==width))throw Error('Tüm satırlar aynı sütun sayısına sahip olmalı.');
 const headers=rows.shift().map(s=>s.trim());
 if(headers.some(s=>!s)||new Set(headers).size!==headers.length)throw Error('Sütun başlıkları boş veya tekrarlı olamaz.');
 return {headers,rows};
}
function date(value){
 let s=value.trim(),m=/^(\d{2})([.\/])(\d{2})\2(\d{4})$/.exec(s);
 if(m)s=m[4]+'-'+m[3]+'-'+m[1];
 H.dateParts(s);return s;
}
function amount(value,format){
 let s=value.trim();
 const negative=s.startsWith('-')||(/^\(.+\)$/.test(s));
 if(!/^(?:[+-]?[0-9][0-9.,]*|\([0-9][0-9.,]*\))$/.test(s))throw Error('Tutar işareti veya biçimi geçersiz.');
 s=s.replace(/^[+-]/,'').replace(/^\((.*)\)$/,'$1').trim();
 if(format==='decimal-dot'){
  if(!/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s))throw Error('Noktalı ondalık tutar geçersiz.');
  s=s.replaceAll(',','').replace('.',',');
 }else if(format!=='decimal-comma')throw Error('Tutar biçimi geçersiz.');
 const n=H.money(s);return negative?-n:n;
}
function key(e){return JSON.stringify([e.date,e.kind,e.amount,e.note.trim().normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('tr')])}
function preview(db,table,options){
 H.validate(db);const {dateColumn,amountColumn,noteColumn,format,negativeExpense}=options;
 const width=table.headers.length;
 if(![dateColumn,amountColumn].every(i=>Number.isInteger(i)&&i>=0&&i<width)||dateColumn===amountColumn||!Number.isInteger(noteColumn)||noteColumn<-1||noteColumn>=width||noteColumn===dateColumn||noteColumn===amountColumn||typeof negativeExpense!=='boolean')throw Error('Tarih, tutar ve açıklama sütunlarını kontrol edin.');
 const existing=new Map();
 for(const e of db.entries)if(e.status==='paid'){const k=key(e);existing.set(k,(existing.get(k)||0)+1)}
 const result=[];
 for(let i=0;i<table.rows.length;i++){
  try{
   const row=table.rows[i],v=amount(row[amountColumn],format),kind=(v<0)===negativeExpense?'expense':'income';
   const note=noteColumn===-1?'':row[noteColumn].trim().replace(/\s+/g,' ');
   if(note.length>160||/[\u0000-\u001f\u007f]/.test(note))throw Error('Açıklama çok uzun veya geçersiz karakter içeriyor.');
   const entry={date:date(row[dateColumn]),amount:Math.abs(v),note,kind,category:kind==='income'?'Diğer gelir':'Diğer',status:'paid'};
   const k=key(entry),left=existing.get(k)||0;
   if(left)existing.set(k,left-1);
   result.push({row:i+2,entry,duplicate:left>0});
  }catch(e){result.push({row:i+2,error:e.message})}
 }
 return result;
}
function commit(db,previewRows,selected){
 H.validate(db);
 const chosen=previewRows.filter((r,i)=>selected.has(i)&&!r.error);
 if(!chosen.length)throw Error('Aktarılacak kayıt seçin.');
 if(db.entries.length+chosen.length>H.LIMIT||db.nextId+chosen.length>Number.MAX_SAFE_INTEGER)throw Error('Kayıt sınırı aşılıyor.');
 return H.validate({schema:1,nextId:db.nextId+chosen.length,entries:[...db.entries,...chosen.map((r,i)=>({...r.entry,id:db.nextId+i}))]});
}
const api={parse,date,amount,preview,commit};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HaneImport=api;
})(globalThis);