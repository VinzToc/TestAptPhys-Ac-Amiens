/* outils.js — installation de l'application (appareils compatibles) et enregistrement automatique dans un dossier de l'appareil.
   Enregistrement automatique : API « File System Access » (Chrome / Edge sur ordinateur, certains Android) ; le dossier choisi est mémorisé
   (poignée stockée dans le navigateur). Le fichier .xlsx écrit est la sauvegarde complète, restaurable avec « Importer ». Aucune donnée ne quitte l'appareil. */
(function(){
const {$,toast,isoToday}=window.TAPP;
const LSg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},LSs=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};

/* ───────── proposition d'installation ───────── */
let ip=null;const card=$('#installCard');
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const later=()=>Date.now()-(+LSg('tpa_inst_later')||0)<7*864e5;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;if(!standalone()&&!later())card.hidden=false});
window.addEventListener('appinstalled',()=>{card.hidden=true;toast('✅ Application installée')});
if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!standalone()&&!later()){
 card.hidden=false;$('#installBtn').hidden=true;$('#installTxt').innerHTML="Sur iPhone / iPad : touchez <b>Partager</b> (le carré avec la flèche) puis <b>« Sur l'écran d'accueil »</b> pour installer TestAptPhys."}
$('#installBtn').onclick=async()=>{if(!ip)return;ip.prompt();try{await ip.userChoice}catch(e){}ip=null;card.hidden=true};
$('#installLater').onclick=()=>{LSs('tpa_inst_later',String(Date.now()));card.hidden=true};

/* ───────── enregistrement automatique ───────── */
const FILE='TestAptPhys_sauvegarde_auto.xlsx',SUP='showDirectoryPicker' in window;
let dir=null,timer=null,busy=false,perm='none'; // perm : none | ok | ask
const cfg=()=>new Promise((ok,ko)=>{const r=indexedDB.open('TestAptPhysAmiensCfg',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const hget=async()=>{const d=await cfg();return new Promise(ok=>{const q=d.transaction('h').objectStore('h').get('dir');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})};
const hset=async v=>{const d=await cfg();return new Promise(ok=>{const t=d.transaction('h','readwrite'),s=t.objectStore('h');v?s.put(v,'dir'):s.delete('dir');t.oncomplete=ok})};
const hhmm=t=>new Date(t).toLocaleTimeString('fr-FR');
function ui(msg,ok){
 const on=!!dir;
 $('#autoTxt').innerHTML=SUP?(on?`Dossier choisi : <b>« ${dir.name} »</b>. Une sauvegarde complète (<code>${FILE}</code>) y est réécrite automatiquement après chaque saisie, avec une copie datée chaque jour.`
   :"Choisissez un dossier de cet ordinateur (Documents, OneDrive…) : l'application y enregistre <b>automatiquement</b> une sauvegarde complète après chaque saisie. Pour restaurer : « Importer un fichier de la plateforme nationale ou une sauvegarde ».")
  :"Non disponible sur ce navigateur. Utilisez <b>Chrome</b> ou <b>Edge</b> sur ordinateur pour l'enregistrement automatique dans un dossier ; sinon, faites régulièrement une « Sauvegarde complète ».";
 $('#autoPick').hidden=!SUP;$('#autoPick').textContent=!on?'📁 Choisir un dossier':perm==='ask'?'🔓 Autoriser à nouveau l\'accès au dossier':'📁 Changer de dossier';
 $('#autoNow').hidden=!on||perm!=='ok';$('#autoOff').hidden=!on;
 const s=$('#autoSt');s.className='msg '+(ok===false?'ko':'ok');
 s.textContent=msg||(on?(perm==='ask'?"⚠ Le navigateur demande de réautoriser l'accès au dossier (un clic suffit).":(LSg('tpa_auto_last')?`✅ Dernier enregistrement : ${hhmm(+LSg('tpa_auto_last'))}`:'Prêt : le premier enregistrement aura lieu à la prochaine saisie.')):'')}
async function checkPerm(ask){
 if(!dir)return perm='none';
 try{let p=await dir.queryPermission({mode:'readwrite'});if(p!=='granted'&&ask)p=await dir.requestPermission({mode:'readwrite'});perm=p==='granted'?'ok':'ask'}catch(e){perm='ask'}
 return perm}
async function write(name,bytes){const fh=await dir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(bytes);await w.close()}
async function save(manual){
 if(!dir||busy)return;busy=true;
 try{if(await checkPerm(false)!=='ok'){ui();return}
  if(!(await EPS.all()).length){ui();return}
  const b=await EPS.exportXLSX({apps:['testaptphys']});
  await write(FILE,b);const day=`TestAptPhys_sauvegarde_${isoToday()}.xlsx`;if(LSg('tpa_auto_day')!==isoToday()){await write(day,b);LSs('tpa_auto_day',isoToday())}
  LSs('tpa_auto_last',String(Date.now()));ui();if(manual)toast('💾 Sauvegarde enregistrée dans le dossier')}
 catch(e){ui('❌ Enregistrement impossible : '+(e.message||e),false)}
 finally{busy=false}}
const plan=()=>{if(!dir)return;clearTimeout(timer);timer=setTimeout(()=>save(false),4000)};
['setExt','putEleve','delExt','supprimerEleves'].forEach(n=>{const f=EPS[n];if(typeof f!=='function')return;EPS[n]=async function(){const r=await f.apply(this,arguments);plan();return r}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){clearTimeout(timer);timer=null;save(false)}});
$('#autoPick').onclick=async()=>{
 try{if(dir&&perm==='ask'){await checkPerm(true);ui();if(perm==='ok')save(true);return}
  const d=await showDirectoryPicker({mode:'readwrite',id:'tpa-sauvegardes',startIn:'documents'});dir=d;await hset(d);await checkPerm(true);ui();await save(true)}
 catch(e){if(e&&e.name!=='AbortError')ui('❌ '+e.message,false)}};
$('#autoNow').onclick=()=>save(true);
$('#autoOff').onclick=async()=>{dir=null;perm='none';await hset(null);LSs('tpa_auto_last',null);ui();toast('Enregistrement automatique désactivé')};
/* après un rechargement : permission souvent à renouveler → un premier clic n'importe où la rétablit */
(async()=>{if(SUP){try{dir=await hget();await checkPerm(false)}catch(e){dir=null}}ui();
 if(dir&&perm==='ask')document.addEventListener('click',async function f(){document.removeEventListener('click',f,true);if(await checkPerm(true)==='ok'){ui();plan()}},true)})();
})();
