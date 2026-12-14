/* Quiz Night oyun tanımları. Yeni oyun eklemek için buraya bir kayıt eklenir;
   oyuncu, moderatör ve büyük ekran oyunu buradan tanır. */
const OYUN={
 quiz:{ad:'Quiz',renk:'#b48be0',ikon:'quiz',tip:'sik',sure:20,puan:10,mod:'takim',
  kurallar:['Soru büyük ekranda, şıklar telefonunda.','Süre bitmeden {kim} bir şık seç; son seçim geçerli.','Her doğru cevap {hedef} {p} puan.'],
  sutunlar:['No','Soru','A','B','C','D','Doğru'],ornek:[['1','Satrançta hangi taş yalnızca çapraz hareket eder?','Kale','Fil','At','Vezir','B']],
  oku(r){const d=(r[6]||'').trim().toUpperCase();const q={t:(r[1]||'').trim(),A:(r[2]||'').trim(),B:(r[3]||'').trim(),C:(r[4]||'').trim(),D:(r[5]||'').trim(),d};
   return q.t&&/^[A-D]$/.test(d)&&q[d]?q:null},
  acik:q=>({t:q.t,A:q.A,B:q.B,C:q.C,D:q.D}),
  secenek:['A','B','C','D']},
 dy:{ad:'Doğru mu, Yanlış mı?',renk:'#4fb3a9',ikon:'dy',tip:'dy',sure:10,puan:10,mod:'takim',
  kurallar:['Ekranda bir iddia çıkar.','Süre bitmeden {kim} Doğru ya da Yanlış’a basın.','Her doğru tahmin {hedef} {p} puan.'],
  sutunlar:['No','İfade','Doğru/Yanlış','Açıklama'],ornek:[['1','Ahtapotların üç kalbi vardır.','Doğru','İki kalp solungaçlara, biri vücuda kan pompalar.']],
  oku(r){const t=(r[1]||'').trim(),c=(r[2]||'').trim().toLocaleLowerCase('tr');const d=/^(d|doğru|dogru|evet|true|1)$/.test(c)?'D':/^(y|yanlış|yanlis|hayır|hayir|false|0)$/.test(c)?'Y':'';
   return t&&d?{t,d,a:(r[3]||'').trim()}:null},
  acik:q=>({t:q.t}),
  secenek:['D','Y']}
};
const SIK_AD={D:'Doğru',Y:'Yanlış'};

const IK={
 quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.9"/><path d="M12 17h.01"/>',
 dy:'<path d="M4 12.5l4 4 6-8"/><path d="M15 15l5 5M20 15l-5 5"/>',
 anket:'<path d="M5 20V10M10 20V4M15 20v-7M20 20v-11"/>',
 gorsel:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
 sarki:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
 ters:'<path d="M11 19L2 12l9-7v14zM22 19l-9-7 9-7v14z"/>',
 dudak:'<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>',
 tabu:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
 kim:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 tel:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
 tv:'<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>',
 takim:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
 saat:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 ileri:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 geri:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 yukari:'<path d="M12 19V5M6 11l6-6 6 6"/>',
 asagi:'<path d="M12 5v14M6 13l6 6 6-6"/>',
 arti:'<path d="M12 5v14M5 12h14"/>',
 canli:'<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>',
 liste:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
 ayar:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 kilit:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 oyna:'<path d="M7 4l13 8-13 8V4z"/>',
 kupa:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
 cop:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 indir:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
 cikis:'<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/>',
 tam:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
};
function ikon(n,c=''){return'<svg class="i '+c+'" viewBox="0 0 24 24" aria-hidden="true">'+(IK[n]||'')+'</svg>'}
function ikonla(r=document){r.querySelectorAll('svg[data-i]').forEach(s=>{s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.classList.add('i');s.innerHTML=IK[s.dataset.i]||''})}

/* CSV okuma (virgül ya da noktalı virgül, tırnaklı hücreler) */
function csvOku(t){t=String(t).replace(/^﻿/,'');const f=t.split('\n')[0],d=(f.match(/;/g)||[]).length>(f.match(/,/g)||[]).length?';':',',rows=[];let r=[],c='',q=0;
 for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x=='"'){if(t[i+1]=='"'){c+='"';i++}else q=0}else c+=x}else if(x=='"')q=1;else if(x==d){r.push(c);c=''}else if(x=='\n'||x=='\r'){if(x=='\r'&&t[i+1]=='\n')i++;r.push(c);c='';rows.push(r);r=[]}else c+=x}
 if(c||r.length){r.push(c);rows.push(r)}return rows}
function sorulariOku(oyun,metin){return csvOku(metin).map(r=>OYUN[oyun].oku(r)).filter(Boolean)}
function sheetCsv(link){const m=String(link).match(/\/d\/([\w-]+)/),g=String(link).match(/[#&?]gid=(\d+)/);
 if(!m)return Promise.reject(new Error('Geçerli bir Google Sheets linki değil.'));
 return fetch('https://docs.google.com/spreadsheets/d/'+m[1]+'/gviz/tq?tqx=out:csv&headers=1'+(g?'&gid='+g[1]:'')).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{if(/^\s*</.test(t))throw 0;return t})
  .catch(e=>{throw new Error('Sheet okunamadı. Paylaşım "Bağlantıya sahip herkes görüntüleyebilir" olmalı.')})}
function sablonCsv(oyun){const o=OYUN[oyun],q=v=>/[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
 return '﻿'+[o.sutunlar,...o.ornek].map(r=>r.map(q).join(',')).join('\n')}
/* Tur türü: 'takim' (puan takıma, takımdan herhangi bir telefon cevaplar) ya da 'birey' (herkes kendi telefonundan, puan kişiye) */
const MOD_AD={takim:'Takım turu',birey:'Bireysel tur'};
function kuralMetni(oyun,puan,mod){const b=mod==='birey';return OYUN[oyun].kurallar.map(k=>k.replace('{p}',puan).replace('{kim}',b?'herkes kendi telefonundan':'takımca').replace('{hedef}',b?'sana':'takımına'))}
