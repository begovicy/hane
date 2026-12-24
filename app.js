'use strict';
const $=id=>document.getElementById(id),H=Hane,KEY='hane-ledger-v1',PAGE=35;
const cash=new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'});
const number=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const monthFormat=new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'});
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
let db=H.blank(),month=today().slice(0,7),page=0,editing=null,storage=true;
function msg(s,error=false){$('message').textContent=s;$('message').classList.toggle('error',error)}
function safe(fn){try{fn()}catch(e){msg(e.message,true)}}
function save(next){
 H.validate(next);db=next;
 if(storage){try{localStorage.setItem(KEY,JSON.stringify(db));$('save-status').textContent='Tarayıcıya kaydedildi';return}catch{storage=false}}
 $('save-status').textContent='Oturumda saklanıyor · Yedek al';
}
function init(){
 try{const raw=localStorage.getItem(KEY);if(raw!==null)db=H.validate(JSON.parse(raw));$('save-status').textContent='Tarayıcıda yerel kayıt'}
 catch{storage=false;$('save-status').textContent='Yerel kayıt okunamadı · Yedek al';msg('Tarayıcı kaydı kullanılamıyor. Mevcut kayıt üzerine yazılmayacak.',true)}
}
function element(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function svg(tag,attrs){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n}
function money(n){return cash.format(n/100)}
function formReset(){
 editing=null;$('form-title').textContent='Yeni hareket';$('submit').textContent='Hareket ekle';$('cancel-edit').hidden=true;$('entry-form').reset();$('date').value=month===today().slice(0,7)?today():month+'-01';$('category').value='Market';syncForm();
}
function syncForm(){const available=editing===null&&$('kind').value==='expense'&&$('status-field').value==='planned';$('installments').disabled=!available;$('schedule').disabled=!available;if(!available){$('installments').value=1;$('schedule').value='split'}$('installment-note').textContent=$('schedule').value==='repeat'?'Tutar her ay aynı kalır; kira, abonelik veya fatura gibi.':'Tutar toplam borçtur; kuruş farkı dağıtılır, faiz eklenmez.'}
function edit(e){editing=e.id;$('form-title').textContent='Hareketi düzenle';$('submit').textContent='Kaydet';$('cancel-edit').hidden=false;$('kind').value=e.kind;$('amount').value=number.format(e.amount/100);$('date').value=e.date;$('category').value=e.category;$('note').value=e.note;$('status-field').value=e.status;syncForm();$('amount').focus()}
let budgetScenario=null;
function renderBudget(){
 const target=$('budget-result');
 if(!budgetScenario||budgetScenario.month!==month){budgetScenario=null;target.hidden=true;$('budget-limit').value='';$('budget-status').textContent='Kategori ve hedef seç.';return}
 const r=H.budget(db,month,budgetScenario.category,budgetScenario.limit);target.hidden=false;
 for(const [id,value] of [['budget-paid',r.paid],['budget-planned',r.planned],['budget-remaining',r.remaining],['budget-forecast',r.forecastRemaining]]){
  $(id).textContent=money(value);$(id).classList.toggle('negative',value<0);
 }
 const plot=$('budget-plot'),scale=Math.max(1,r.limit,r.paid+r.planned);
 plot.replaceChildren(svg('rect',{x:0,y:0,width:1000,height:16,class:'budget-track'}),svg('rect',{x:0,y:0,width:r.paid/scale*1000,height:16,class:'actual'}),svg('rect',{x:r.paid/scale*1000,y:0,width:r.planned/scale*1000,height:16,class:'planned'}),svg('line',{x1:Math.min(998,r.limit/scale*1000),x2:Math.min(998,r.limit/scale*1000),y1:0,y2:16,class:'budget-marker'}));
 plot.setAttribute('aria-label',budgetScenario.category+': hedef '+money(r.limit)+', gerçekleşen '+money(r.paid)+', planlanan '+money(r.planned));
 $('budget-status').textContent=budgetScenario.category+' · Hedef '+money(r.limit)+' · '+(r.over?'Plan dahil hedef aşılıyor.':'Plan dahil hedef içinde.');
}
for(const c of H.CATEGORIES){const o=element('option',c);o.value=c;$('budget-category').append(o)}
$('budget-category').value='Market';
$('budget-form').onsubmit=e=>{e.preventDefault();safe(()=>{
 const raw=$('budget-limit').value.trim(),limit=/^0(?:,0{1,2})?$/.test(raw)?0:H.money(raw);
 budgetScenario={month,category:$('budget-category').value,limit};renderBudget();
})};
$('budget-clear').onclick=()=>{budgetScenario=null;renderBudget()};
$('budget-category').onchange=()=>{budgetScenario=null;renderBudget()};
function renderRunway(){
 const months=H.runway(db,month,Number($('runway-range').value));
 const max=Math.max(1,...months.flatMap(m=>[Math.abs(m.actual),Math.abs(m.forecast)]));
 const body=$('runway-rows');body.replaceChildren();
 const total=months.at(-1)?.cumulative??0;
 $('runway-total').textContent=money(total);$('runway-total').classList.toggle('negative',total<0);
 $('runway-negative').textContent=String(months.filter(m=>m.forecast<0).length);
 for(const m of months){
  const tr=element('tr'),name=element('td'),button=element('button',monthFormat.format(new Date(m.month+'-01T00:00:00Z')),'runway-month');
  button.type='button';button.onclick=()=>safe(()=>changeMonth(m.month));name.append(button);
  if(!m.records)name.append(element('small','Kayit yok','sub'));
  const plot=element('td'),g=svg('svg',{viewBox:'0 0 200 26',role:'img','aria-label':'Net: '+money(m.actual)+' | Plan: '+money(m.forecast)});
  g.append(svg('line',{x1:100,y1:0,x2:100,y2:26,class:'runway-axis'}));
  for(const [value,y,cls] of [[m.actual,3,'runway-actual'],[m.forecast,15,'runway-plan']]){
   const w=Math.abs(value)/max*96;
   g.append(svg('rect',{x:value<0?100-w:100,y,width:w,height:8,rx:2,class:cls+(value<0?' deficit':'')}));
  }
  plot.append(g);tr.append(name,plot);
  for(const value of [m.actual,m.forecast,m.cumulative])tr.append(element('td',money(value),value<0?'negative':''));
  body.append(tr);
 }
}
$('runway-range').onchange=renderRunway;
function render(){
 const s=H.summary(db,month);$('month-name').textContent=monthFormat.format(new Date(month+'-01T00:00:00Z'));
 $('prev').disabled=month==='1900-01';$('next').disabled=month==='2199-12';
 for(const k of ['income','expense','net','forecast']){$(k).textContent=money(s[k]);$(k).classList.toggle('negative',s[k]<0)}
 $('plan-income').textContent='Beklenen: '+money(s.plannedIncome);$('plan-expense').textContent='Bekleyen: '+money(s.plannedExpense);
 const filter=$('filter').value,search=$('search').value.trim().toLocaleLowerCase('tr');
 const entries=s.entries.slice().reverse().filter(e=>(filter==='all'||e.status===filter)&&(!search||(e.note+' '+e.category).toLocaleLowerCase('tr').includes(search)));
 page=Math.max(0,Math.min(page,Math.ceil(entries.length/PAGE)-1));$('count').textContent=entries.length+' / '+s.entries.length+' kayıt';$('empty').hidden=entries.length>0;$('rows').replaceChildren();
 for(const e of entries.slice(page*PAGE,(page+1)*PAGE)){
  const tr=element('tr'),description=element('td');
  description.append(element('span',e.note||e.category,'desc'),element('span',e.date.split('-').reverse().join('.'),'date'));tr.append(description,element('td',e.category),element('td',(e.kind==='income'?'+':'−')+money(e.amount),e.kind==='income'?'in':'out'));
  const status=element('td');status.append(element('span',e.status==='paid'?'Gerçekleşti':'Planlandı','pill'+(e.status==='planned'?' plan':'')));tr.append(status);
  const actions=element('td');
  for(const [label,action] of [[e.status==='planned'?'Tamamla':'Planla',()=>{save(H.update(db,e.id,{status:e.status==='paid'?'planned':'paid'}));if(editing===e.id)formReset();render();msg('Durum güncellendi.')}],['Düzenle',()=>edit(e)],['Sil',()=>{if(confirm('Bu kayıt silinsin mi?')){save(H.remove(db,e.id));if(editing===e.id)formReset();render();msg('Kayıt silindi.')}}]]){
   const b=element('button',label,'rowbtn');b.type='button';b.setAttribute('aria-label',label+': '+(e.note||e.category));b.onclick=()=>safe(action);actions.append(b);
  }tr.append(actions);$('rows').append(tr);
 }
 $('page').textContent=entries.length?(page*PAGE+1)+'–'+Math.min(entries.length,(page+1)*PAGE)+' / '+entries.length:'0 kayıt';
 $('earlier').disabled=page===0;$('later').disabled=(page+1)*PAGE>=entries.length;
 const chart=$('chart');chart.replaceChildren();const max=Math.max(1,...s.categories.map(c=>c.paid+c.planned));
 for(const c of s.categories){
  const row=element('div',undefined,'barrow'),label=element('div',undefined,'barlabel');label.append(element('span',c.category),element('span',money(c.paid+c.planned)));row.append(label);
  const track=element('div',undefined,'bartrack'),g=svg('svg',{viewBox:'0 0 1000 9',preserveAspectRatio:'none',role:'img','aria-label':c.category+': gerçekleşen '+money(c.paid)+', planlanan '+money(c.planned)});
  g.append(svg('rect',{x:0,y:0,width:c.paid/max*1000,height:9,class:'actual'}),svg('rect',{x:c.paid/max*1000,y:0,width:c.planned/max*1000,height:9,class:'planned'}));track.append(g);row.append(track);chart.append(row);
 }
 if(!s.categories.length)chart.append(element('p','Bu ay gider kaydı yok.','sub'));renderPlanning();renderBudget();renderRunway();
}
function renderPlanning(){
 const {overdue,due}=H.upcoming(db,today()),summary=$('due-summary'),list=$('due-list');summary.replaceChildren();list.replaceChildren();
 for(const [label,items] of [['Vadesi geçmiş',overdue],['Önümüzdeki 30 gün',due]]){
  const cell=element('div');cell.append(element('span',label),element('strong',money(items.reduce((a,e)=>a+e.amount,0))));summary.append(cell);
 }
 const pending=[...overdue,...due];
 for(const e of pending.slice(0,20)){
  const row=element('div',undefined,'due-row'),left=element('div'),right=element('div');
  left.append(element('strong',e.note||e.category),element('small',e.date.split('-').reverse().join('.')+(e.date<today()?' · Vadesi geçti':''),e.date<today()?'late':''));
  const b=element('button','Tamamla');b.type='button';b.setAttribute('aria-label','Ödemeyi tamamla: '+(e.note||e.category));b.onclick=()=>safe(()=>{save(H.update(db,e.id,{status:'paid'}));if(editing===e.id)formReset();render();msg('Ödeme gerçekleşti olarak işaretlendi.')});
  right.append(element('strong',money(e.amount)),element('small',''),b);row.append(left,right);list.append(row);
 }
 if(!pending.length)list.append(element('p','Bekleyen ödeme yok.','empty'));
 else if(pending.length>20)list.append(element('p','İlk 20 ödeme gösteriliyor; toplam tüm bekleyen ödemeleri içerir.','sub'));
 const data=H.outlook(db,month),out=$('outlook');out.replaceChildren();const max=Math.max(1,...data.map(c=>c.paid+c.planned));
 for(const c of data){
  const row=element('div',undefined,'barrow'),label=element('div',undefined,'barlabel');label.append(element('span',monthFormat.format(new Date(c.month+'-01T00:00:00Z'))),element('span',money(c.paid+c.planned)));row.append(label);
  const track=element('div',undefined,'bartrack'),g=svg('svg',{viewBox:'0 0 1000 9',preserveAspectRatio:'none',role:'img','aria-label':c.month+': gerçekleşen '+money(c.paid)+', planlanan '+money(c.planned)});
  g.append(svg('rect',{x:0,y:0,width:c.paid/max*1000,height:9,class:'actual'}),svg('rect',{x:c.paid/max*1000,y:0,width:c.planned/max*1000,height:9,class:'planned'}));track.append(g);row.append(track);out.append(row);
 }
}
function changeMonth(m){H.dateParts(m+'-01');month=m;page=0;formReset();render()}
function move(delta){const [y,m]=month.split('-').map(Number),n=y*12+m-1+delta;changeMonth(String(Math.floor(n/12))+'-'+String(n%12+1).padStart(2,'0'))}
$('prev').onclick=()=>safe(()=>move(-1));$('next').onclick=()=>safe(()=>move(1));$('today').onclick=()=>changeMonth(today().slice(0,7));
for(const c of H.CATEGORIES){const o=element('option',c);o.value=c;$('category').append(o)}
$('kind').onchange=()=>{if($('kind').value==='income')$('category').value='Maaş';else if(['Maaş','Diğer gelir'].includes($('category').value))$('category').value='Market';syncForm()};
$('status-field').onchange=syncForm;$('schedule').onchange=syncForm;$('cancel-edit').onclick=formReset;
$('entry-form').onsubmit=e=>{e.preventDefault();safe(()=>{
 const record={kind:$('kind').value,amount:H.money($('amount').value),date:$('date').value,category:$('category').value,note:$('note').value.trim(),status:$('status-field').value};
 const count=Number($('installments').value);
 const next=editing===null?H.append(db,record,count,$('schedule').value):H.update(db,editing,record);
 const repeat=$('schedule').value==='repeat';save(next);changeMonth(record.date.slice(0,7));msg(count>1?count+(repeat?' aylık düzenli ödeme planı oluşturuldu.':' aylık taksit planı oluşturuldu.'):'Hareket kaydedildi.');
})};
for(const id of ['filter','search'])$(id).oninput=()=>{page=0;render()};
$('earlier').onclick=()=>{page--;render()};$('later').onclick=()=>{page++;render()};
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type})),a=element('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
$('backup').onclick=()=>safe(()=>{download(JSON.stringify(db,null,2),'hane-yedek-'+today()+'.json','application/json');msg('Yedek indirildi. Kişisel veriler içerebilir.')});
$('csv').onclick=()=>safe(()=>{download(H.csv(db),'hane-hareketler.csv','text/csv;charset=utf-8');msg('Tüm hareketler CSV olarak indirildi.')});
$('restore').onclick=()=>$('file').click();
$('file').onchange=async()=>{try{
 const f=$('file').files[0];if(!f)return;if(f.size>8*1024*1024)throw Error('Yedek dosyası 8 MiB sınırını aşıyor.');
 const next=H.validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())));
 if(confirm(next.entries.length+' kayıt içeren yedek açılacak. Mevcut veriler değiştirilsin mi?')){save(next);changeMonth(today().slice(0,7));msg('Yedek geri yüklendi.')}
 }catch(e){msg(e.message,true)}finally{$('file').value=''}};
$('demo').onclick=()=>safe(()=>{
 if(db.entries.length&&!confirm('Mevcut hareketlerin yerine örnek veriler yüklensin mi? Önce yedek alabilirsin.'))return;
 const m=today().slice(0,7);let next=H.blank();
 for(const [day,kind,category,amount,note,status,count] of [
 [1,'income','Maaş',4200000,'Aylık maaş','paid',1],
 [2,'expense','Kira',1450000,'Ev kirası','paid',1],
 [4,'expense','Market',185075,'Haftalık alışveriş','paid',1],
 [6,'expense','Ulaşım',120000,'Ulaşım kartı','paid',1],
 [8,'expense','Faturalar',64500,'Elektrik','paid',1],
 [12,'expense','Yeme içme',38000,'Öğle yemeği','paid',1],
 [15,'expense','Faturalar',58000,'İnternet','planned',1],
 [17,'expense','Sağlık',90000,'Sağlık gideri','planned',1],
 [20,'expense','Borç / taksit',900000,'Bilgisayar taksidi','planned',6],
 [25,'income','Diğer gelir',250000,'Ek gelir','planned',1],
 [27,'expense','Market',240000,'Haftalık alışveriş','planned',1]
 ])next=H.append(next,{date:m+'-'+String(day).padStart(2,'0'),kind,category,amount,note,status},count);
 save(next);changeMonth(m);msg('Tamamen kurgusal örnek veriler açıldı; kişisel harcama veya fiyat verisi değildir.');
});
init();formReset();render();
