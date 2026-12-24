'use strict';
(function(){
 const d=$('vault-dialog');let mode='seal',busy=false;
 function say(s){$('vault-message').textContent=s}
 function lock(value){busy=value;for(const id of ['vault-submit','vault-close','vault-pass','vault-repeat','vault-file'])$(id).disabled=value}
 function show(next){
  if(busy)return;mode=next;$('vault-title').textContent=mode==='seal'?'Şifreli yedek oluştur':'Şifreli yedeği aç';
  $('vault-file-label').hidden=mode==='seal';$('vault-repeat-label').hidden=mode!=='seal';
  $('vault-submit').textContent=mode==='seal'?'Şifrele ve indir':'Yedeği çöz';
  $('vault-pass').value=$('vault-repeat').value=$('vault-file').value='';
  say('Parolayı güvenli bir yerde sakla. Unutulan parola kurtarılamaz. Tarayıcıdaki çalışma verileri şifrelenmez.');
  d.showModal();
 }
 $('secure-backup').onclick=()=>show('seal');$('secure-restore').onclick=()=>show('open');
 $('vault-close').onclick=()=>{if(!busy)d.close()};
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 d.addEventListener('close',()=>{$('vault-pass').value=$('vault-repeat').value=$('vault-file').value=''});
 $('vault-submit').onclick=async()=>{
  if(busy)return;const pass=$('vault-pass').value,repeat=$('vault-repeat').value,base=db;
  lock(true);
  try{
   if(mode==='seal'){
    if(pass!==repeat)throw Error('Parolalar eşleşmiyor.');
    say('Yedek şifreleniyor…');
    const envelope=await HaneVault.seal(base,pass);
    download(JSON.stringify(envelope),'hane-'+today()+'.hane','application/json');
    d.close();msg('Şifreli yedek indirildi.');
   }else{
    const f=$('vault-file').files[0];if(!f||f.size>12*1024*1024)throw Error('En fazla 12 MiB boyutunda bir .hane dosyası seç.');
    say('Yedek doğrulanıyor…');
    const next=await HaneVault.open(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())),pass);
    if(db!==base)throw Error('Kayıtlar değişti; yeniden dene.');
    if(!confirm(next.entries.length+' kayıt içeren şifreli yedek doğrulandı. Mevcut hareketler değiştirilsin mi?')){say('Geri yükleme iptal edildi.');return}
    save(next);changeMonth(today().slice(0,7));d.close();msg('Şifreli yedek geri yüklendi.');
   }
  }catch(e){say(e.message)}
  finally{lock(false);$('vault-pass').value=$('vault-repeat').value=''}
 };
})();
