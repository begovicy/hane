'use strict';
(function(){
 const root=document.documentElement,button=document.getElementById('theme-toggle');
 let theme='light';
 try{theme=localStorage.getItem('hane-theme')==='dark'?'dark':'light'}catch{}
 function apply(){root.dataset.theme=theme;button.textContent=theme==='dark'?'Görünüm: Koyu':'Görünüm: Açık';button.setAttribute('aria-pressed',String(theme==='dark'))}
 button.onclick=()=>{theme=theme==='dark'?'light':'dark';apply();try{localStorage.setItem('hane-theme',theme)}catch{}};
 apply();
 document.getElementById('data-open').onclick=()=>{
  const tray=document.querySelector('.top-actions');tray.scrollIntoView({block:'center'});tray.classList.add('highlight');tray.querySelector('button').focus({preventScroll:true});setTimeout(()=>tray.classList.remove('highlight'),1200);
 };
})();
