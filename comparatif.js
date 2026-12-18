/* comparatif.js — onglet « Comparatif » du Bilan : comparer les résultats de plusieurs établissements, d'un bassin, d'un département, d'une académie.
   Principe (100 % local, RGPD) : chaque établissement exporte une « synthèse » = EFFECTIFS AGRÉGÉS par niveau, épreuve, sexe et niveau de maîtrise
   (aucun nom, aucun prénom, aucune classe). Le coordonnateur (bassin, département, académie) importe les synthèses reçues : l'application
   compare, regroupe (établissements → bassins → départements → académie) et exporte en Excel.
   Charge après analyse.js. */
(function(){
const T0=window.TAPP,{$,$$,esc,toast,isoToday,frDate}=T0;
const TESTS=[['pal','Endurance (Luc Léger)'],['sau','Saut sans élan'],['vit','Vitesse']];
const LVN=['À besoins','Fragile','Satisfaisant','Absent','Non évalué'];
const COL={'À besoins':'#d93025','Fragile':'#f29900','Satisfaisant':'#1e8e3e'};
const DEPTS=['Aisne (02)','Oise (60)','Somme (80)'];
const SXS=['F','M','?'];
const K_DATA='tpa_cmp',K_ETAB='tpa_etab',FMT='TestAptPhys-Synthese';
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const W=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('⚠ Stockage local plein ou indisponible')}};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const pct=(n,t,d=0)=>t?(n/t*100).toFixed(d).replace('.',',')+' %':'–';
const schoolYear=(iso)=>{const d=iso?new Date(iso):new Date(),y=d.getFullYear(),m=d.getMonth()+1;return m>=8?`${y}-${y+1}`:`${y-1}-${y}`};
const etab=()=>Object.assign({nom:'',uai:'',bassin:'',dept:'',acad:'Amiens'},J(K_ETAB,{}));
const dkey=d=>(norm(d.etab.uai)||norm(d.etab.nom))+'|'+d.annee;
const empty=()=>({F:[0,0,0,0,0],M:[0,0,0,0,0],'?':[0,0,0,0,0]});

/* ───────── synthèse de mon établissement (calculée en direct) ───────── */
function mineAll(){
 const E=etab(),rows=window.ANA.data();if(!rows.length)return[];
 const by=new Map();rows.forEach(s=>{const k=s.etab||'';(by.get(k)||by.set(k,[]).get(k)).push(s)});
 const out=[];
 by.forEach((rs,rne)=>{const niv={};
  rs.forEach(s=>{const n=niv[s.niv]||(niv[s.niv]={eff:{F:0,M:0,'?':0},t:{pal:empty(),sau:empty(),vit:empty()}}),sx=s.sx==='F'||s.sx==='M'?s.sx:'?';
   n.eff[sx]++;TESTS.forEach(([t])=>{const i=LVN.indexOf(s.lv[t]);if(i>=0)n.t[t][sx][i]++})});
  const last=rs.map(s=>s.date).filter(Boolean).sort().pop()||'';
  /* élèves sans RNE ou RNE = celui de « mon établissement » : établissement renseigné ci-dessous ; autre RNE : établissement distinct */
  const own=!rne||(E.uai&&norm(E.uai)===norm(rne));
  const et=own?{nom:E.nom,uai:E.uai||rne,bassin:E.bassin,dept:E.dept,acad:E.acad}:(()=>{const g=J('tpa_etabnames',{})[rne]||{};return{nom:g.nom||'Établissement '+rne,uai:rne,bassin:g.bassin||'',dept:g.dept||'',acad:E.acad}})();
  out.push({app:FMT,fmt:1,genere:isoToday(),annee:schoolYear(last),etab:et,niv,mine:own})});
 return out}
const mine=()=>mineAll().find(d=>d.mine)||null;
const stored=()=>J(K_DATA,[]);
function allData(){
 const live=mineAll().filter(d=>d.etab.nom),keys=new Set(live.map(dkey));
 return [...live,...stored().filter(d=>!keys.has(dkey(d)))]}

/* ───────── agrégation ───────── */
const GROUP={etab:d=>d.etab.nom||'(établissement sans nom)',bassin:d=>d.etab.bassin||'(bassin non renseigné)',dept:d=>d.etab.dept||'(département non renseigné)',acad:d=>d.etab.acad?'Académie de '+d.etab.acad:'(académie non renseignée)'};
function aggregate(list,C){
 const g=new Map(),add=(key,d)=>{let o=g.get(key);if(!o){o={key,n:{pal:[0,0,0,0,0],sau:[0,0,0,0,0],vit:[0,0,0,0,0]},etabs:new Set(),mine:false,eff:0};g.set(key,o)}
  const nv=d.niv&&d.niv[C.niv];if(!nv)return;o.etabs.add(dkey(d));if(d.mine)o.mine=true;
  const sxs=C.sx==='all'?SXS:[C.sx];sxs.forEach(sx=>{o.eff+=(nv.eff&&nv.eff[sx])||0;TESTS.forEach(([t])=>{const a=nv.t[t]&&nv.t[t][sx];if(a)a.forEach((v,i)=>o.n[t][i]+=v)})})};
 const tot={key:'Ensemble des données',n:{pal:[0,0,0,0,0],sau:[0,0,0,0,0],vit:[0,0,0,0,0]},etabs:new Set(),mine:false,eff:0,all:true};
 list.filter(d=>(C.an==='all'||d.annee===C.an)).forEach(d=>{add(GROUP[C.ech](d),d);
  const nv=d.niv&&d.niv[C.niv];if(!nv)return;tot.etabs.add(dkey(d));(C.sx==='all'?SXS:[C.sx]).forEach(sx=>{tot.eff+=(nv.eff&&nv.eff[sx])||0;TESTS.forEach(([t])=>{const a=nv.t[t]&&nv.t[t][sx];if(a)a.forEach((v,i)=>tot.n[t][i]+=v)})})});
 return{groups:[...g.values()].filter(o=>o.etabs.size),tot}}
const ev=a=>a[0]+a[1]+a[2];
const pv=a=>ev(a)?a[2]/ev(a)*100:null;
const stack=a=>{const t=ev(a);return `<div class="astack">${[0,1,2].map(i=>a[i]?`<div style="width:${a[i]/t*100}%;background:${COL[LVN[i]]}" title="${LVN[i]} : ${a[i]}">${a[i]/t>=.09?Math.round(a[i]/t*100)+'%':''}</div>`:'').join('')}</div>`};
const ecart=(v,ref)=>v==null||ref==null?'<span class="ec0">–</span>':(()=>{const d=v-ref,c=Math.abs(d)<1?'ec0':d>0?'ecp':'ecm';return `<span class="${c}">${d>0?'▲ +':d<0?'▼ ':'= '}${d.toFixed(1).replace('.',',')} pt</span>`})();
const flag=a=>ev(a)<10?' <span class="low" title="Effectif inférieur à 10 : interpréter avec prudence">⚠ n&lt;10</span>':'';

/* ───────── démonstration (données fictives, clairement signalées) ───────── */
function demo(){
 let seed=20261218;const rnd=()=>(seed=(seed*1664525+1013904223)%4294967296)/4294967296;
 const defs=[['Collège Démo A','Bassin démo Nord','Aisne (02)',.46],['Collège Démo B','Bassin démo Nord','Aisne (02)',.34],['Collège Démo C','Bassin démo Sud','Aisne (02)',.40],
  ['Collège Démo D','Bassin démo Oise Est','Oise (60)',.52],['Collège Démo E','Bassin démo Oise Est','Oise (60)',.43],['Lycée Démo F','Bassin démo Oise Ouest','Oise (60)',.37],
  ['Collège Démo G','Bassin démo Amiens','Somme (80)',.49],['Lycée Démo H','Bassin démo Amiens','Somme (80)',.41],['Collège Démo I','Bassin démo Littoral','Somme (80)',.31]];
 const mk=(base,n,six)=>{const o={eff:{F:0,M:0,'?':0},t:{pal:empty(),sau:empty(),vit:empty()}};
  for(let i=0;i<n;i++){const sx=rnd()<.5?'F':'M';o.eff[sx]++;TESTS.forEach(([t],k)=>{const abs=rnd()<.06,ne=rnd()<.02;if(abs){o.t[t][sx][3]++;return}if(ne){o.t[t][sx][4]++;return}
   const q=base+(sx==='F'?-.06:.04)+(k===1?.03:0)+(rnd()-.5)*.2,r=rnd();const pV=Math.min(.9,Math.max(.1,q)),pR=Math.max(.05,.5-q*.8);
   o.t[t][sx][r<pR?0:r<pR+(1-pR-pV)?1:2]++})}
  return o};
 return defs.map(([nom,bassin,dept,b],i)=>({app:FMT,fmt:1,genere:isoToday(),annee:schoolYear(),demo:true,etab:{nom,uai:'DEMO'+(i+1),bassin,dept,acad:'Amiens'},
  niv:{'2':mk(b,Math.round(90+rnd()*80)),'6':mk(b+.05,Math.round(80+rnd()*70),true)}}))}

/* ───────── vue ───────── */
function build(A){
 const C=A.c||(A.c={niv:'',test:'pal',sx:'all',ech:'etab',an:'all'});
 const list=allData(),niveaux=[...new Set(list.flatMap(d=>Object.keys(d.niv||{})))].sort(),annees=[...new Set(list.map(d=>d.annee))].sort().reverse();
 if(!niveaux.includes(C.niv))C.niv=niveaux.includes('2')?'2':(niveaux[0]||'');
 if(C.an!=='all'&&!annees.includes(C.an))C.an='all';
 const NL={'2':'Seconde','6':'Sixième'};
 const bar=list.length?
  `<label>Niveau <select data-k="cniv">${niveaux.map(n=>`<option value="${n}" ${n===C.niv?'selected':''}>${NL[n]||n}</option>`).join('')}</select></label>
   <label>Épreuve <select data-k="ctest">${TESTS.map(([t,l])=>`<option value="${t}" ${t===C.test?'selected':''}>${l}</option>`).join('')}<option value="all" ${C.test==='all'?'selected':''}>Les trois épreuves (% satisfaisant)</option></select></label>
   <label>Regrouper par <select data-k="cech">${[['etab','Établissement'],['bassin','Bassin'],['dept','Département'],['acad','Académie']].map(([v,l])=>`<option value="${v}" ${v===C.ech?'selected':''}>${l}</option>`).join('')}</select></label>
   <label>Sexe <select data-k="csx">${[['all','Filles et garçons'],['F','Filles'],['M','Garçons']].map(([v,l])=>`<option value="${v}" ${v===C.sx?'selected':''}>${l}</option>`).join('')}</select></label>
   ${annees.length>1?`<label>Année scolaire <select data-k="can"><option value="all">Toutes</option>${annees.map(a=>`<option ${a===C.an?'selected':''}>${a}</option>`).join('')}</select></label>`:''}`:'';
 const E=etab(),mgmt=`<div class="card" id="cmpMgmt"><h3>🏫 Mon établissement</h3>
  <div class="cmpform">
   <label>Nom de l'établissement<input data-e="nom" value="${esc(E.nom)}" placeholder="ex. Collège Jean Moulin"></label>
   <label>Code UAI (facultatif)<input data-e="uai" value="${esc(E.uai)}" placeholder="0801234A"></label>
   <label>Bassin<input data-e="bassin" list="dlBassin" value="${esc(E.bassin)}" placeholder="ex. Bassin d'Amiens"></label>
   <datalist id="dlBassin">${[...new Set(list.map(d=>d.etab.bassin).filter(Boolean))].map(b=>`<option value="${esc(b)}">`).join('')}</datalist>
   <label>Département<select data-e="dept"><option value="">—</option>${DEPTS.map(d=>`<option ${d===E.dept?'selected':''}>${d}</option>`).join('')}</select></label>
   <label>Académie<input data-e="acad" value="${esc(E.acad)}"></label>
  </div>
  <div class="row" style="margin-top:12px"><button class="btn ok" data-c="saveE">✔ Enregistrer</button>
   <button class="btn b" data-c="expMine">⬇ Exporter la synthèse de mon établissement</button></div>
  <p class="hint">La synthèse ne contient que des <b>effectifs par niveau de maîtrise</b> (épreuve, niveau, sexe) : aucun nom, aucun prénom, aucune classe. Envoyez-la à votre coordonnateur (bassin, département, académie).</p></div>
 <div class="card"><h3>📥 Synthèses importées <span class="tag">${stored().length}</span></h3>
  <div class="row"><button class="btn g" data-c="imp">⬆ Importer des synthèses (.json)</button>
   <button class="btn g" data-c="expAll">⬇ Exporter la compilation</button>
   <button class="btn s" data-c="demo">🧪 Données de démonstration</button>
   ${stored().some(d=>d.demo)?'<button class="btn s" data-c="rmDemo">Retirer la démonstration</button>':''}
   ${stored().length?'<button class="btn r s" data-c="clear">🗑 Tout retirer</button>':''}</div>
  <input type="file" id="cmpIn" accept=".json,application/json" multiple hidden>
  ${stored().length?`<div class="awrap"><table class="at"><tr><th>Établissement</th><th>Bassin</th><th>Département</th><th>Année</th><th></th></tr>${stored().map((d,i)=>`<tr><td>${esc(d.etab.nom)}${d.demo?' <span class="low">démo</span>':''}</td><td>${esc(d.etab.bassin)}</td><td>${esc(d.etab.dept)}</td><td>${esc(d.annee)}</td><td><button class="btn s" data-c="rm" data-i="${i}" title="Retirer">✕</button></td></tr>`).join('')}</table></div>`:'<p class="hint">Aucune synthèse importée. Importez les fichiers reçus des établissements, ou essayez la démonstration.</p>'}</div>`;
 if(!list.length)return{bar,res:{html:`<div class="card aempty">Aucune donnée à comparer pour le moment. Renseignez votre établissement ci-dessous (avec des résultats saisis) et/ou importez des synthèses d'autres établissements.</div>`+mgmt,title:'Comparatif',sections:[]}};

 const{groups,tot}=aggregate(list,C),tests=C.test==='all'?TESTS:TESTS.filter(([t])=>t===C.test);
 const lab=NL[C.niv]||C.niv,sxl={all:'filles et garçons',F:'filles',M:'garçons'}[C.sx];
 const sortT=C.test==='all'?'pal':C.test;
 const sc=g=>C.test==='all'?(()=>{const v=TESTS.map(([t])=>pv(g.n[t])).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b)/v.length:-1})():(pv(g.n[sortT])??-1);
 groups.sort((a,b)=>sc(b)-sc(a)||a.key.localeCompare(b.key,'fr'));
 const nE=tot.etabs.size,nome={etab:'Établissement',bassin:'Bassin',dept:'Département',acad:'Académie'}[C.ech];
 const kp=`<div class="akpis"><div class="ak"><b>${nE}</b><span>établissement${nE>1?'s':''}</span></div><div class="ak"><b>${tot.eff}</b><span>élèves de ${lab.toLowerCase()}</span></div>`
  +TESTS.map(([t,l])=>{const v=pv(tot.n[t]);return `<div class="ak"><b style="color:#1e8e3e">${v==null?'–':Math.round(v)+'%'}</b><span>${l.split(' ')[0]} satisfaisant</span></div>`}).join('')+'</div>';
 const mineGroup=groups.find(g=>g.mine);
 let body,sections=[];
 const leg='<div class="aleg">'+['À besoins','Fragile','Satisfaisant'].map(l=>`<span><i style="background:${COL[l]}"></i>${l}</span>`).join('')+'</div>';
 if(C.test!=='all'){const t=C.test,L=TESTS.find(x=>x[0]===t)[1],ref=pv(tot.n[t]);
  const row=(g,i)=>{const a=g.n[t],e=ev(a),v=pv(a);return `<tr class="${g.mine?'mine':''}${g.all?' tot':''}"><td class="n">${g.all?'':i+1}</td><td><b>${esc(g.key)}</b>${g.mine?' <span class="star">★ mon établissement</span>':''}${C.ech!=='etab'&&!g.all?`<br><small>${g.etabs.size} établissement${g.etabs.size>1?'s':''}</small>`:''}${flag(a)}</td>
   <td class="n">${e}</td><td style="min-width:150px">${e?stack(a):''}</td><td class="n">${pct(a[0],e)}</td><td class="n">${pct(a[1],e)}</td><td class="n"><b>${pct(a[2],e)}</b></td><td class="n">${g.all?'':ecart(v,ref)}</td></tr>`};
  const all={...tot,key:'Ensemble des données'};
  body=`<div class="card"><h3>${L} – ${lab} (${sxl})</h3>${leg}<div class="awrap"><table class="at cmp"><tr><th>#</th><th>${nome}</th><th class="n">Évalués</th><th>Répartition</th><th class="n">À besoins</th><th class="n">Fragile</th><th class="n">Satisfaisant</th><th class="n">Écart / ensemble</th></tr>${row(all,0)}${groups.map((g,i)=>row(g,i)).join('')}</table></div>
   <p class="hint">Évalués = élèves présents ayant réalisé l'épreuve (absents et non évalués exclus). Écart = points de % de « Satisfaisant » par rapport à l'ensemble des données importées.</p></div>`;
  sections=[{title:`${L} – ${lab} – ${sxl} – par ${nome.toLowerCase()}`,head:[nome,'Établissements','Évalués','À besoins (n)','Fragile (n)','Satisfaisant (n)','À besoins (%)','Fragile (%)','Satisfaisant (%)','Écart satisfaisant (pt)'],
   rows:[all,...groups].map(g=>{const a=g.n[t],e=ev(a),v=pv(a);return[g.key,g.etabs.size,e,a[0],a[1],a[2],e?+(a[0]/e*100).toFixed(1):'',e?+(a[1]/e*100).toFixed(1):'',e?+(a[2]/e*100).toFixed(1):'',g.all||v==null||ref==null?'':+(v-ref).toFixed(1)]})}]}
 else{const refs=Object.fromEntries(TESTS.map(([t])=>[t,pv(tot.n[t])]));
  const cell=(g,t)=>{const a=g.n[t],e=ev(a),v=pv(a);return `<td class="n"><b>${v==null?'–':Math.round(v)+' %'}</b><br><small>n=${e}</small>${g.all?'':'<br>'+ecart(v,refs[t])}</td>`};
  const row=(g,i)=>`<tr class="${g.mine?'mine':''}${g.all?' tot':''}"><td class="n">${g.all?'':i+1}</td><td><b>${esc(g.key)}</b>${g.mine?' <span class="star">★ mon établissement</span>':''}${C.ech!=='etab'&&!g.all?`<br><small>${g.etabs.size} établissement${g.etabs.size>1?'s':''}</small>`:''}</td>${TESTS.map(([t])=>cell(g,t)).join('')}</tr>`;
  const all={...tot,key:'Ensemble des données'};
  body=`<div class="card"><h3>Part d'élèves « Satisfaisant » – ${lab} (${sxl})</h3><div class="awrap"><table class="at cmp"><tr><th>#</th><th>${nome}</th>${TESTS.map(([,l])=>`<th class="n">${l}</th>`).join('')}</tr>${row(all,0)}${groups.map((g,i)=>row(g,i)).join('')}</table></div>
   <p class="hint">Classement selon la moyenne des trois épreuves. n = élèves évalués ; écart en points par rapport à l'ensemble.</p></div>`;
  sections=[{title:`% satisfaisant – ${lab} – ${sxl} – par ${nome.toLowerCase()}`,head:[nome,'Établissements',...TESTS.flatMap(([,l])=>[l+' – évalués',l+' – % satisfaisant'])],
   rows:[all,...groups].map(g=>[g.key,g.etabs.size,...TESTS.flatMap(([t])=>{const a=g.n[t];return[ev(a),ev(a)?+(a[2]/ev(a)*100).toFixed(1):'']})])}]}
 if(mineGroup&&C.ech==='etab'){}
 return{bar,res:{html:kp+body+mgmt,title:`Comparatif – ${lab} – par ${nome.toLowerCase()}`,sections}}}

/* ───────── actions ───────── */
const slug=s=>norm(s).replace(/ /g,'_')||'etablissement';
function saveJSON(obj,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function readEtab(){const E=etab();$$('#cmpMgmt [data-e]').forEach(i=>E[i.dataset.e]=i.value.trim());return E}
function valid(d){return d&&d.app===FMT&&d.etab&&d.etab.nom&&d.niv&&typeof d.niv==='object'}
function merge(ds){const cur=stored();let add=0,upd=0;ds.forEach(d=>{const k=dkey(d),i=cur.findIndex(x=>dkey(x)===k);if(i>=0){cur[i]=d;upd++}else{cur.push(d);add++}});W(K_DATA,cur);return{add,upd}}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('#v-ana [data-c]');if(!b)return;const c=b.dataset.c,R=()=>window.ANA.render();
 if(c==='saveE'){W(K_ETAB,readEtab());toast('✔ Établissement enregistré');R()}
 else if(c==='expMine'){W(K_ETAB,readEtab());const m=mine();if(!etab().nom){toast("Renseignez d'abord le nom de l'établissement.");return}
  if(!m){toast("Aucun résultat enregistré à synthétiser.");return}delete m.mine;saveJSON(m,`Synthese_TestAptPhys_${slug(m.etab.nom)}_${m.annee}.json`);toast('⬇ Synthèse exportée (effectifs anonymes)');R()}
 else if(c==='expAll'){const l=stored();mineAll().filter(d=>d.etab.nom).forEach(m=>{const x={...m};delete x.mine;l.unshift(x)});if(!l.length){toast('Rien à exporter.');return}
  saveJSON({app:FMT,fmt:1,genere:isoToday(),datasets:l.map(d=>{const x={...d};delete x.mine;return x})},`Compilation_TestAptPhys_${isoToday()}.json`);toast('⬇ Compilation exportée')}
 else if(c==='imp')$('#cmpIn').click();
 else if(c==='demo'){const r=merge(demo());toast(`🧪 ${r.add+r.upd} établissements fictifs chargés`);R()}
 else if(c==='rmDemo'){W(K_DATA,stored().filter(d=>!d.demo));toast('Démonstration retirée');R()}
 else if(c==='rm'){const l=stored();l.splice(+b.dataset.i,1);W(K_DATA,l);R()}
 else if(c==='clear'){if(confirm('Retirer toutes les synthèses importées ?')){W(K_DATA,[]);R()}}});
document.addEventListener('change',async ev=>{
 const i=ev.target;if(i.id!=='cmpIn')return;const files=[...i.files];i.value='';let add=0,upd=0,bad=0;
 for(const f of files){try{const o=JSON.parse(await f.text()),ds=Array.isArray(o.datasets)?o.datasets:[o],ok=ds.filter(valid);bad+=ds.length-ok.length;
  if(o.app!==FMT&&!Array.isArray(o.datasets)){bad++;continue}const r=merge(ok.map(d=>{delete d.mine;return d}));add+=r.add;upd+=r.upd}catch(e){bad++}}
 toast(`⬆ ${add} ajouté(s), ${upd} mis à jour`+(bad?`, ${bad} fichier(s) ignoré(s)`:''),4000);window.ANA.render()});
window.CMP={build};
})();
