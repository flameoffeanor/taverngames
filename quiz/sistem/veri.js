/* Quiz Night veri katmanı.
   Canlı sitede Firebase Realtime Database (tavern-quiz), bütün veri "qn/" altında.
   Yerel önizlemede (localhost / 127.0.0.1) Firebase bağlanamadığı için tarayıcı içi sahte sunucu kullanılır:
   veri localStorage'da durur, sekmeler arasında anında eşlenir; her sekme ayrı bir takım gibi davranır.
   Firebase'i yerelde zorlamak için adrese ?firebase ekle. */
const V=(()=>{
const YEREL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!/[?&]firebase\b/.test(location.search);
const KOK='qn';

if(!YEREL){
 /* Oyuncu sayfası (<script data-rol="oyuncu">) ayrı adlı bir Firebase uygulaması kullanır: oturumu moderatör girişinden bağımsızdır,
    aynı tarayıcıda moderatör girişi açıkken de oyuncu olarak katılınabilir. */
 const ROL=(document.currentScript&&document.currentScript.dataset.rol)||'';
 const app=firebase.initializeApp({apiKey:"AIzaSyDtHAhzYNDf7PHrj-48EelC6OQtp3pkv4E",authDomain:"tavern-quiz.firebaseapp.com",databaseURL:"https://tavern-quiz-default-rtdb.europe-west1.firebasedatabase.app",projectId:"tavern-quiz",appId:"1:280835700622:web:043d61c02d689de87056df"},ROL==='oyuncu'?'oyuncu':undefined);
 const db=app.database(),auth=app.auth();let off=0;
 db.ref('.info/serverTimeOffset').on('value',s=>off=s.val()||0);
 const r=p=>db.ref(KOK+(p?'/'+p:''));
 return{yerel:false,
  now:()=>Date.now()+off,
  on(p,cb){const ref=r(p),f=s=>cb(s.val());ref.on('value',f,()=>cb(null));return()=>ref.off('value',f)},
  get:p=>r(p).once('value').then(s=>s.val()),
  set:(p,v)=>r(p).set(v),
  update:m=>r('').update(m),
  tx:(p,fn)=>r(p).transaction(fn).then(t=>t.committed),
  inc:n=>firebase.database.ServerValue.increment(n),
  /* Oyuncu: anonim giriş. cb(uid) ya da cb(null,'mesaj') */
  oyuncu(cb){auth.onAuthStateChanged(u=>{
   if(!u)return auth.signInAnonymously().catch(()=>cb(null,'Bağlantı kurulamadı, sayfayı yenileyin.'));
   if(!u.isAnonymous)return cb(null,'Bu tarayıcıda moderatör girişi açık. Oyuncu ekranını gizli pencerede açın.');
   cb(u.uid)})},
  /* Moderatör: e-posta girişi. cb(true/false) her değişimde */
  moderator(cb){auth.onAuthStateChanged(u=>cb(!!u&&!u.isAnonymous))},
  giris:(e,p)=>auth.signInWithEmailAndPassword(e,p),
  cikis:()=>auth.signOut()
 };
}

/* ---- Yerel sahte sunucu ---- */
const K='qn_yerel',bc='BroadcastChannel'in window?new BroadcastChannel('qn_yerel'):null;
let T={};try{T=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
const LS=new Set();
const parca=p=>String(p||'').split('/').filter(Boolean);
const oku=p=>parca(p).reduce((o,k)=>o==null?undefined:o[k],T);
const kopya=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
function yaz(p,v){const ks=parca(p);if(v&&typeof v=='object'&&'.inc'in v)v=(Number(oku(p))||0)+v['.inc'];
 if(!ks.length){T=v&&typeof v=='object'?kopya(v):{};return}
 let o=T;const yol=[];for(let i=0;i<ks.length-1;i++){if(o[ks[i]]==null||typeof o[ks[i]]!='object')o[ks[i]]={};yol.push([o,ks[i]]);o=o[ks[i]]}
 const son=ks[ks.length-1];if(v==null)delete o[son];else o[son]=kopya(v);
 for(let i=yol.length-1;i>=0;i--){const[ust,k]=yol[i];const c=ust[k];if(c&&typeof c=='object'&&!Object.keys(c).length)delete ust[k];else break}}
function yay(){LS.forEach(l=>{const s=JSON.stringify(oku(l.p)??null);if(s!==l.son){l.son=s;l.cb(JSON.parse(s))}})}
function kaydet(){try{localStorage.setItem(K,JSON.stringify(T))}catch(e){}bc&&bc.postMessage(1);yay()}
const yenile=()=>{try{T=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}yay()};
if(bc)bc.onmessage=yenile;addEventListener('storage',e=>{if(e.key==K)yenile()});
const taze=()=>{try{T=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}};
/* Canlıdaki Firebase kurallarının yerel taklidi: hatalı kod ve süresi geçmiş cevap reddedilir */
function kural(p,v){const k=parca(p),red=()=>{const e=new Error('PERMISSION_DENIED');e.code='PERMISSION_DENIED';throw e};
 if(k[0]=='joins'&&v!=null&&String(v)!==String(oku('priv/kod')))red();
 if(k[0]=='players'&&v!=null&&String(oku('joins/'+k[1]))!==String(oku('priv/kod')))red();
 if((k[0]=='answers'||k[0]=='answered')&&k.length==3){const s=oku('state')||{};if(s.qKey!==k[1]||s.faz!=='soru'||!(s.endsAt>0)||Date.now()>s.endsAt+1500)red();
  if(s.mod==='birey'?!oku('players/'+k[2]):!oku('teams/'+k[2]))red()}}
let uid=sessionStorage.getItem('qn_uid');if(!uid){uid='y'+Math.random().toString(36).slice(2,10);sessionStorage.setItem('qn_uid',uid)}
const rozet=()=>{if(document.body){const d=document.createElement('div');d.className='yerel';d.textContent='Yerel deneme modu';document.body.append(d)}};
document.readyState=='loading'?addEventListener('DOMContentLoaded',rozet):rozet();
return{yerel:true,
 now:()=>Date.now(),
 on(p,cb){const l={p,cb,son:undefined};LS.add(l);setTimeout(()=>{l.son=JSON.stringify(oku(p)??null);cb(JSON.parse(l.son))});return()=>LS.delete(l)},
 get:p=>Promise.resolve(kopya(oku(p))),
 set(p,v){taze();try{kural(p,v)}catch(e){return Promise.reject(e)}yaz(p,v);kaydet();return Promise.resolve()},
 update(m){taze();try{for(const k in m)kural(k,m[k])}catch(e){return Promise.reject(e)}for(const k in m)yaz(k,m[k]);kaydet();return Promise.resolve()},
 tx(p,fn){taze();const r=fn(kopya(oku(p)));if(r===undefined)return Promise.resolve(false);yaz(p,r);kaydet();return Promise.resolve(true)},
 inc:n=>({'.inc':n}),
 oyuncu(cb){setTimeout(()=>cb(uid))},
 moderator(cb){setTimeout(()=>cb(true))},
 giris:()=>Promise.resolve(),
 cikis:()=>Promise.resolve()
};
})();

/* Küçük yardımcılar */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function kalan(s){return s&&s.endsAt>0?Math.max(0,Math.ceil((s.endsAt-V.now())/1000)):null}
/* teams ya da players: {id:{name|ad}} */
const adi=x=>x?(x.name||x.ad||''):'';
function sirala(teams,sc){return Object.keys(teams||{}).sort((a,b)=>((sc||{})[b]||0)-((sc||{})[a]||0)||String(adi(teams[a])).localeCompare(adi(teams[b]),'tr'))}
/* Takımı olan oyuncular */
function oyuncular(players,teams){const r={};Object.entries(players||{}).forEach(([u,p])=>{if(p&&p.tid&&teams&&teams[p.tid])r[u]=p});return r}
function uyeler(players,tid){return Object.entries(players||{}).filter(([,p])=>p&&p.tid===tid).map(([u,p])=>({u,ad:p.ad}))}
/* Eşit puan aynı sıra */
function siralar(teams,sc){const ids=sirala(teams,sc),r={};let son=null,s=0;ids.forEach((u,i)=>{const p=(sc||{})[u]||0;if(p!==son){s=i+1;son=p}r[u]=s});return r}
function onay(baslik,metin,evet='Evet',tehlike=false){return new Promise(ok=>{const d=el('div','dlg'),k=el('div');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
 const b=el('div','b'),h=el('button','btn','Vazgeç'),e=el('button','btn '+(tehlike?'danger':'p'),evet);
 const kapa=v=>{d.remove();ok(v)};h.onclick=()=>kapa(false);e.onclick=()=>kapa(true);d.onclick=x=>{if(x.target===d)kapa(false)};
 b.append(h,e);k.append(el('h3','',baslik),el('p','',metin),b);d.append(k);document.body.append(d);e.focus()})}
function bildir(m,ms=2200){const t=el('div','toast',m);t.setAttribute('role','status');document.body.append(t);setTimeout(()=>t.remove(),ms)}
// Büyük harfe çevrilen (text-transform:uppercase) yazılarda İngilizce kelimeler Türkçe kuralla "QUİZ" olmasın
(function(){const R=/\b(quiz|night)\b/gi,duz=n=>{const p=n.parentElement;if(!p||!R.test(n.data))return;R.lastIndex=0;if(getComputedStyle(p).textTransform==='uppercase'){const y=n.data.replace(R,w=>w.toUpperCase());if(y!==n.data)n.data=y}};
 const tara=k=>{if(k.nodeType===3)return duz(k);if(k.nodeType!==1)return;const w=document.createTreeWalker(k,4);let n;while(n=w.nextNode())duz(n)};
 const bas=()=>{tara(document.body);new MutationObserver(m=>m.forEach(x=>{x.addedNodes.forEach(tara);if(x.type==='characterData')duz(x.target)})).observe(document.body,{childList:true,subtree:true,characterData:true})};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',bas):bas()})();
