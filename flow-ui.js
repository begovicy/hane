'use strict';
(function(){
 const NS='http://www.w3.org/2000/svg',el=id=>document.getElementById(id);
 let result=null,selected=1,seenMonth=null,opening=0;
 function make(tag,attrs,text){const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);if(text!==undefined)x.textContent=text;return x}
 const fmt=new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:2});
 const compact=new Intl.NumberFormat('tr-TR',{notation:'compact',maximumFractionDigits:1});
 const cash=n=>fmt.format(n/100);
 function draw(){
  if(!result)return;
  const g=el('flow-plot');g.replaceChildren();
  const w=720,h=235,l=76,r=696,t=16,b=203,ds=result.data,n=ds.length;
  const values=[0,result.opening,...ds.flatMap(d=>[d.actual,d.forecast])],min=Math.min(...values),max=Math.max(...values);
  const span=Math.max(100,max-min),lo=min-span*.08,hi=max+span*.08;
  const x=i=>l+(r-l)*i/n,y=v=>b-(v-lo)/(hi-lo)*(b-t);
  for(let i=0;i<=4;i++){
   const v=lo+(hi-lo)*i/4,yy=y(v);
   g.append(make('line',{x1:l,y1:yy,x2:r,y2:yy,class:'flow-grid'}),make('text',{x:l-9,y:yy+4,'text-anchor':'end',class:'flow-axis'},'₺'+compact.format(v/100)));
  }
  g.append(make('line',{x1:l,y1:y(0),x2:r,y2:y(0),class:'flow-zero'}));
  for(const day of [1,7,14,21,28,n].filter((d,i,a)=>d<=n&&a.indexOf(d)===i&&(d!==28||n>=30))){
   g.append(make('text',{x:x(day),y:224,'text-anchor':'middle',class:'flow-axis'},String(day)));
  }
  function path(key){let p='M '+x(0)+' '+y(result.opening);for(let i=0;i<n;i++){const v=ds[i][key];p+=' H '+x(i+1)+' V '+y(v)}return p}
  g.append(make('path',{d:path('forecast')+' L '+x(n)+' '+y(0)+' L '+x(0)+' '+y(0)+' Z',class:'flow-area'}),make('path',{d:path('forecast'),class:'flow-plan'}),make('path',{d:path('actual'),class:'flow-actual'}));
  const d=ds[selected-1];g.append(make('line',{x1:x(selected),y1:t,x2:x(selected),y2:b,class:'flow-cursor'}),make('circle',{cx:x(selected),cy:y(d.actual),r:4,class:'flow-dot'}),make('circle',{cx:x(selected),cy:y(d.forecast),r:4,class:'flow-dot-plan'}));
  el('flow-day').textContent=selected+' / '+n+'. gün';
  el('flow-actual').textContent=cash(d.actual);el('flow-forecast').textContent=cash(d.forecast);
  el('flow-slider').value=String(selected);el('flow-slider').setAttribute('aria-valuetext',selected+'. gün: '+cash(d.forecast));
  el('flow-low').textContent=result.lowDay?result.lowDay+'. gün · '+cash(result.low):'Ay başı · '+cash(result.low);
  el('flow-low').classList.toggle('negative',result.low<0);
 }
 function refresh(){
  if(seenMonth!==null&&seenMonth!==month){opening=0;el('flow-opening').value='';el('flow-scenario-status').textContent='Ay değişti; senaryo sıfırlandı.'}
  result=HaneFlow.daily(db,month,opening);
  if(seenMonth!==month){selected=month===today().slice(0,7)?Number(today().slice(-2)):result.data.length;seenMonth=month}
  selected=Math.min(selected,result.data.length);
  el('flow-slider').max=result.data.length;
  draw();
 }
 el('flow-slider').oninput=()=>{selected=Number(el('flow-slider').value);draw()};
 el('flow-plot').addEventListener('pointerdown',e=>{
  if(!result)return;const r=el('flow-plot').getBoundingClientRect();const x=(e.clientX-r.left)/r.width*720;
  selected=Math.max(1,Math.min(result.data.length,Math.round((x-76)/620*result.data.length)));draw();
 });
 function applyOpening(){
  try{
   const raw=el('flow-opening').value.trim();
   const neg=raw.startsWith('-'),value=neg?raw.slice(1):raw;
   const next=value===''&&!neg||/^0(?:,0{1,2})?$/.test(value)?0:(neg?-1:1)*Hane.money(value);
   opening=next;el('flow-scenario-status').textContent=opening?'Varsayımsal başlangıç: '+cash(opening):'Başlangıç sıfır.';
   refresh();
  }catch(e){el('flow-scenario-status').textContent=e.message}
 }
 el('flow-apply').onclick=applyOpening;
 el('flow-opening').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyOpening()}});
 el('flow-reset').onclick=()=>{el('flow-opening').value='';opening=0;el('flow-scenario-status').textContent='Senaryo sıfırlandı.';refresh()};
 const oldRender=render;
 render=function(){oldRender();refresh()};
 refresh();
})();
