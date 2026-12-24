'use strict';
(function(){
 const I=HaneImport,dialog=$('import-dialog');let raw=null,table=null,rows=[],chosen=new Set(),cursor=0,base=null,loadToken=0;
 const error=(s)=>{$('import-message').textContent=s};
 function clear(){rows=[];chosen.clear();base=null;cursor=0;$('import-confirm').disabled=true;$('import-rows').replaceChildren();$('import-totals').textContent='';$('import-page').textContent='';$('import-prev').disabled=$('import-next').disabled=true}
 function options(id,optional=false){const sel=$(id);sel.replaceChildren();if(optional){const o=element('option','Açıklama yok');o.value=-1;sel.append(o)}table.headers.forEach((h,i)=>{const o=element('option',h);o.value=i;sel.append(o)})}
 function decode(){
  clear();table=null;if(!raw)return;
  try{
   table=I.parse(new TextDecoder($('import-encoding').value,{fatal:true}).decode(raw),$('import-delimiter').value==='tab'?'\t':$('import-delimiter').value);
   options('import-date');options('import-amount');options('import-note',true);
   const find=patterns=>table.headers.findIndex(h=>patterns.some(p=>h.toLocaleLowerCase('tr').includes(p)));
   const d=find(['tarih','date']),a=find(['tutar','amount']),n=find(['açıklama','description','işlem']);
   $('import-date').value=d>=0?d:0;$('import-amount').value=a>=0?a:1;$('import-note').value=n>=0&&n!==d&&n!==a?n:-1;
   $('import-preview').disabled=false;error(table.rows.length+' satır okundu. Sütunları ve tutar işaretini doğrulayın.');
  }catch(e){$('import-preview').disabled=true;error(e.message)}
 }
 function summary(){
  let inc=0,exp=0;for(const i of chosen){const e=rows[i].entry;if(e.kind==='income')inc+=e.amount;else exp+=e.amount}
  const invalid=rows.filter(r=>r.error).length,dup=rows.filter(r=>r.duplicate).length;
  $('import-totals').textContent=chosen.size+' seçili · Gelir '+money(inc)+' · Gider '+money(exp)+' · '+dup+' olası tekrar · '+invalid+' hatalı satır';
  $('import-confirm').disabled=!chosen.size;
 }
 function draw(){
  $('import-rows').replaceChildren();cursor=Math.max(0,Math.min(cursor,Math.ceil(rows.length/50)-1));
  rows.slice(cursor*50,cursor*50+50).forEach((r,j)=>{
   const i=cursor*50+j,tr=element('tr'),td=element('td'),check=element('input');
   check.type='checkbox';check.checked=chosen.has(i);check.disabled=!!r.error;check.setAttribute('aria-label','Satır '+r.row+' seç');
   check.onchange=()=>{if(check.checked)chosen.add(i);else chosen.delete(i);summary()};td.append(check);tr.append(td,element('td',String(r.row)));
   if(r.error){const t=element('td',r.error,'error');t.colSpan=4;tr.append(t)}
   else{
    tr.append(element('td',r.entry.date),element('td',r.entry.note||'—','import-desc'),element('td',(r.entry.kind==='income'?'+':'−')+money(r.entry.amount)),element('td',r.duplicate?'Olası tekrar':'Yeni',r.duplicate?'negative':''));
   }$('import-rows').append(tr);
  });
  $('import-page').textContent=rows.length?(cursor*50+1)+'–'+Math.min(rows.length,(cursor+1)*50)+' / '+rows.length:'';
  $('import-prev').disabled=cursor===0;$('import-next').disabled=(cursor+1)*50>=rows.length;summary();
 }
 $('statement').onclick=()=>{loadToken++;raw=null;table=null;clear();$('statement-file').value='';$('import-preview').disabled=true;error('Bir TL hesap hareketi CSV dosyası seçin.');dialog.showModal()};
 $('import-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{loadToken++;raw=null;table=null;clear();$('statement-file').value=''});
 $('statement-file').onchange=async()=>{
  const id=++loadToken;raw=null;table=null;clear();$('import-preview').disabled=true;
  try{const f=$('statement-file').files[0];if(!f)return;if(f.size>4*1024*1024)throw Error('CSV en fazla 4 MiB olabilir.');const bytes=await f.arrayBuffer();if(id!==loadToken)return;raw=bytes;decode()}
  catch(e){if(id===loadToken)error(e.message)}
 };
 for(const id of ['import-delimiter','import-encoding'])$(id).onchange=decode;
 for(const id of ['import-date','import-amount','import-note','import-format','import-sign'])$(id).onchange=()=>{clear();error('Ayarlar değişti. Önizlemeyi yeniden oluşturun.')};
 $('import-preview').onclick=()=>{
  clear();try{
   if(!table)throw Error('Önce CSV seçin.');
   base=db;rows=I.preview(base,table,{dateColumn:Number($('import-date').value),amountColumn:Number($('import-amount').value),noteColumn:Number($('import-note').value),format:$('import-format').value,negativeExpense:$('import-sign').value==='negative'});
   chosen=new Set(rows.map((r,i)=>!r.error&&!r.duplicate?i:-1).filter(i=>i>=0));
   draw();error('Olası tekrarlar ve hatalı satırlar seçilmedi. İşaretleri ve tutarları inceleyin. Aktarım yalnızca seçtiğiniz satırları ekler.');
  }catch(e){error(e.message)}
 };
 $('import-select').onclick=()=>{chosen=new Set(rows.map((r,i)=>!r.error&&!r.duplicate?i:-1).filter(i=>i>=0));draw()};
 $('import-none').onclick=()=>{chosen.clear();draw()};
 $('import-prev').onclick=()=>{cursor--;draw()};$('import-next').onclick=()=>{cursor++;draw()};
 $('import-confirm').onclick=()=>{
  try{if(db!==base)throw Error('Bütçe değişti. Önizlemeyi yenileyin.');
   const next=I.commit(db,rows,chosen),count=chosen.size,first=rows.find((r,i)=>chosen.has(i)).entry.date;
   if(!confirm(count+' gerçekleşen hareket eklenecek. Devam edilsin mi?'))return;
   save(next);dialog.close();changeMonth(first.slice(0,7));msg(count+' hareket CSV dosyasından aktarıldı.');
  }catch(e){error(e.message)}
 };
})();