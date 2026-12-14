/* Önizleme animasyon yardımcıları */
const A={
 R:Math.random,
 /* Döngülü demo: adımlar [ms, fn]; her turda reset çağrılır */
 demo(root,period,reset,steps){let timers=[];const run=()=>{timers.forEach(clearTimeout);timers=[];reset(root);steps.forEach(([t,f])=>timers.push(setTimeout(()=>f(root),t)))};
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting&&!root._on){root._on=1;run();root._iv=setInterval(run,period)}else if(!e.isIntersecting&&root._on){root._on=0;clearInterval(root._iv);timers.forEach(clearTimeout)}})},{threshold:.25});io.observe(root)},
 /* Parçacık patlaması: el'in merkezinden, kapsayıcı içinde */
 burst(el,box,n=26,colors=['#3fbf7f','#e0b25a','#f6e7d2','#7fe0ad'],spread=120){box=box||el.offsetParent;const b=box.getBoundingClientRect(),r=el.getBoundingClientRect(),x=r.left-b.left+r.width/2,y=r.top-b.top+r.height/2,sc=b.width/box.offsetWidth||1;
  for(let i=0;i<n;i++){const p=document.createElement('i'),a=A.R()*6.283,d=spread*(.4+A.R()*.8);p.className='pt';p.style.cssText=`--x:${x/sc}px;--y:${y/sc}px;--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-20}px;--pc:${colors[i%colors.length]};--s:${4+A.R()*7}px;--r:${A.R()<.5?'50%':'2px'};--rot:${A.R()*720}deg;--d:${700+A.R()*600}ms`;box.append(p);setTimeout(()=>p.remove(),1500)}},
 /* Basma dalgası */
 ripple(el){const r=document.createElement('span'),s=Math.max(el.offsetWidth,el.offsetHeight)*2.2;r.className='rip';r.style.cssText=`width:${s}px;height:${s}px;left:50%;top:50%`;if(getComputedStyle(el).position=='static')el.style.position='relative';el.style.overflow='hidden';el.append(r);setTimeout(()=>r.remove(),700)},
 press(el){el.style.animation='none';el.offsetWidth;el.style.animation='press .32s ease';A.ripple(el);},
 /* Ortaya büyük yazı */
 splash(box,html,color='#fff',size='2rem',dur=1.6,top){const s=document.createElement('div');s.className='spl';if(top)s.style.top=top;s.innerHTML=html;s.style.color=color;s.style.fontSize=size;s.style.setProperty('--sd',dur+'s');box.append(s);setTimeout(()=>s.remove(),dur*1000+100)},
 flash(box,color='#fff'){const f=document.createElement('div');f.className='fl';f.style.setProperty('--fc',color);box.append(f);setTimeout(()=>f.remove(),600)},
 /* Sayarak artış */
 count(el,from,to,ms=700){const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);el.textContent=Math.round(from+(to-from)*e);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f);clearTimeout(el._ct);el._ct=setTimeout(()=>el.textContent=to,ms+150)},
 /* Daktilo */
 type(el,text,ms=60){el.textContent='';[...text].forEach((c,i)=>setTimeout(()=>el.textContent+=c,i*ms))},
 /* Animasyonu yeniden tetikle */
 re(el,anim){el.style.animation='none';el.offsetWidth;el.style.animation=anim},
 /* Geri sayım: el'e sayı yazar, son 5 saniyede .low */
 countdown(el,from,stepMs,onEnd){let n=from;el.textContent=n;el.classList.remove('low');const iv=setInterval(()=>{n--;el.textContent=Math.max(n,0);A.re(el,'tick .3s ease');if(n<=5)el.classList.add('low');if(n<=0){clearInterval(iv);onEnd&&onEnd()}},stepMs);return iv},
 /* FLIP ile sıra değişimi */
 reorder(list,order){const items=[...list.children],first=new Map(items.map(e=>[e,e.getBoundingClientRect().top]));order.forEach(i=>list.append(items[i]));
  items.forEach(e=>{const d=first.get(e)-e.getBoundingClientRect().top;if(!d)return;e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'})})},
 /* Konfeti */
 confetti(box,n=90){const C=['#e0b25a','#b48be0','#e04a3f','#5aaef0','#3fbf7f','#f6e7d2'];const b=box.getBoundingClientRect(),sc=b.width/box.offsetWidth||1;
  for(let i=0;i<n;i++){const p=document.createElement('i');p.className='pt';const x=box.offsetWidth*(.2+A.R()*.6),y=box.offsetHeight*.35;p.style.cssText=`--x:${x}px;--y:${y}px;--dx:${(A.R()-.5)*box.offsetWidth*.9}px;--dy:${box.offsetHeight*(.1+A.R()*.7)}px;--pc:${C[i%C.length]};--s:${6+A.R()*8}px;--r:${A.R()<.4?'50%':'2px'};--rot:${A.R()*900}deg;--d:${1400+A.R()*1400}ms`;box.append(p);setTimeout(()=>p.remove(),3000)}}
};
