(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const SHOP=window.SHOP, PRODUCTS=window.PRODUCTS, root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const pad=n=>String(n).padStart(2,'0');
const money=n=>new Intl.NumberFormat('es-MX',{style:'currency',currency:SHOP.currency,maximumFractionDigits:0}).format(n).replace(/\s?MXN/,'');
/* en pantalla cada precio lleva su moneda al lado, chiquita: en Europa "$" se lee como dólares */
const moneyH=n=>`${money(n)}\u00a0<small class="cur">${SHOP.currency}</small>`;
const byId=id=>PRODUCTS.find(p=>p.id===id);
/* back: la pieza volteada, primero la espalda (el Reverse en el catálogo completo) */
const viewStyle=(p,back)=>{const v=p.view, f=back?v.b:v.f, b=back?v.f:v.b; return `--f:${f};--b:${b};--s:${v.s}`};
/* VIS = las piezas que se ven; la opción de otra pieza (p.of: Reverse con logo tonal) solo existe para el carrito */
const VIS=PRODUCTS.filter(p=>!p.of);
const TAC=VIS.filter(p=>p.col==='tactical'), NS=VIS.filter(p=>p.col==='nsb'), AF=VIS.filter(p=>p.col==='after');
/* cómo se nombra una pieza en el carrito y en el pedido; la que tiene opciones, con su color y si es tonal */
const kind=p=>p.alt||p.of?p.sub:p.sub.split('·')[0].trim();
const nameOf=p=>p.alt?p.name+' '+p.sub.split('·').pop().trim().toLowerCase():p.name;

/* ============ toast ============ */
let toastT; const toastEl=$('#toast');
function toast(msg){toastEl.textContent=msg;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2200)}

/* ============ carrito ============ */
let cart=[]; try{cart=JSON.parse(localStorage.getItem('crim_cart')||'[]').filter(i=>byId(i.id))}catch(e){}
const save=()=>{try{localStorage.setItem('crim_cart',JSON.stringify(cart))}catch(e){}};
const count=()=>cart.reduce((a,i)=>a+i.qty,0);
const subtotal=()=>cart.reduce((a,i)=>a+byId(i.id).price*i.qty,0);
function addToCart(id,size,qty=1){
  const f=cart.find(i=>i.id===id&&i.size===size); if(f)f.qty+=qty; else cart.push({id,size,qty});
  save(); renderCart(); const n=$('#cartN'); n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump');
}
const cartEl=$('#cart'), scrim=$('#scrim'), co=$('#co'), menuPop=$('#menuPop');
const catOv=$('#catOv');
const infoOv=$('#infoOv');
const loading=()=>{const l=document.getElementById('cl'); return !!l&&!l.classList.contains('out')};
const overlay=()=>loading()||cartEl.classList.contains('open')||!co.hidden||!menuPop.hidden||!catOv.hidden||!infoOv.hidden;
function openCart(){closeMenu();cartEl.classList.add('open');cartEl.setAttribute('aria-hidden','false');scrim.hidden=false;requestAnimationFrame(()=>scrim.classList.add('on'))}
function closeCart(){cartEl.classList.remove('open');cartEl.setAttribute('aria-hidden','true');scrim.classList.remove('on');setTimeout(()=>{if(!cartEl.classList.contains('open'))scrim.hidden=true},300)}
function renderCart(){
  const n=count(), sub=subtotal(), bn=$('#cartN'); bn.textContent=n; bn.classList.toggle('on',n>0);
  $('#cartCount').textContent=n?`(${n})`:'';
  const ship=$('#ship');
  if(SHOP.freeShipFrom>0&&n){const left=SHOP.freeShipFrom-sub; ship.hidden=false; ship.classList.toggle('ok',left<=0);
    ship.innerHTML=(left<=0?'Tienes envío gratis':`Te faltan <b>${moneyH(left)}</b> para envío gratis`)+`<div class="ship__bar"><i style="width:${Math.min(100,sub/SHOP.freeShipFrom*100)}%"></i></div>`;
  } else ship.hidden=true;
  const list=$('#cartList'), ft=$('#cartFt');
  if(!n){list.innerHTML=`<div class="cart__empty"><img src="assets/logo/claws.png" alt=""><p>Tu carrito está vacío.</p><button class="btn btn--ghost" data-close>Seguir viendo</button></div>`;ft.hidden=true;return}
  list.innerHTML=cart.map((it,i)=>{const p=byId(it.id);return `
    <div class="it"><span class="pimg" style="${viewStyle(p)}"><img src="${p.img}" alt=""></span>
      <div><h4>${p.name}</h4><p>${kind(p)} · Talla ${it.size}</p>
        <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Menos">−</button><span>${it.qty}</span><button data-q="${i}" data-d="1" aria-label="Más">+</button></div></div>
      <div class="it__r"><span class="price">${moneyH(p.price*it.qty)}</span><button class="rm" data-rm="${i}">Quitar</button></div></div>`}).join('');
  ft.hidden=false;
  ft.innerHTML=`<div class="sub"><span>Subtotal</span><span>${moneyH(sub)}</span></div><small>Envío calculado al confirmar el pedido.</small>
    <button class="btn btn--main" id="goCo">Finalizar pedido</button><button class="link" data-close>Seguir comprando</button>`;
}
cartEl.addEventListener('click',e=>{
  const q=e.target.closest('[data-q]'), rm=e.target.closest('[data-rm]');
  if(q){const it=cart[+q.dataset.q];it.qty+=+q.dataset.d;if(it.qty<1)cart.splice(+q.dataset.q,1);save();renderCart()}
  else if(rm){cart.splice(+rm.dataset.rm,1);save();renderCart()}
  else if(e.target.closest('[data-close]'))closeCart();
  else if(e.target.closest('#goCo'))openCheckout();
});
$('#cartBtn').onclick=openCart; $('#cartClose').onclick=closeCart; scrim.onclick=closeCart;

/* ============ tallas ============ */
function sizeRow(p){
  const row=document.createElement('div'); row.className='szs'; row.setAttribute('role','radiogroup'); row.setAttribute('aria-label','Talla'); let sel=null;
  row.innerHTML=p.sizes.map(s=>`<button type="button" role="radio" aria-checked="false" data-s="${s}">${s}</button>`).join('');
  row.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sel=b.dataset.s;$$('button',row).forEach(x=>x.setAttribute('aria-checked',x===b));row.classList.remove('need')});
  row.get=()=>sel; row.warn=()=>{row.classList.remove('need');void row.offsetWidth;row.classList.add('need');toast('Elige tu talla')};
  return row;
}
function buyHandler(p,getRow,after){
  /* en el celular el carrito ocupa toda la pantalla: el aviso de "agregado" solo estorbaría encima */
  return ()=>{const s=getRow().get(); if(!s)return getRow().warn(); addToCart(p.id,s); if(after||!matchMedia('(max-width:900px)').matches)toast(`${p.name} · Talla ${s} agregado`); after?after():openCart()};
}

/* ============ motor del recorrido vertical ============ */
const deck=$('#deck'), slides=$$('.slide'), N=slides.length;
let H=innerHeight; const measure=()=>{H=slides[0].offsetHeight||innerHeight; lastPos=-1}; addEventListener('resize',measure);
slides.forEach(s=>{s.__in=$('.slide__in',s); s.__tint=s.dataset.tint.split(',').map(Number); s.__par=$$('[data-par]',s).map(el=>[el,+el.dataset.par])});
const bgm=$('.bgm'), m1=$('.m1'), m2=$('.m2'), m3=$('.m3');
let target=0, pos=0, dragging=false, curIdx=-1;
let lastPos=-1;
const inner={};                      // carruseles internos por escena: {can(d), move(d)}
const go=i=>{target=clamp(Math.round(i),0,N-1); wake(target)};
const active=()=>Math.round(target);
function side(d){const s=inner[active()]; if(s&&s.can(d)){s.move(d);return true}return false}
const slideIdx=k=>isNaN(+k)?slides.findIndex(s=>s.classList.contains(k)):+k;
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]'); if(g){go(slideIdx(g.dataset.go))}});

/* ---- tabs/menu/ticks ---- */
const menuList=$('#menuList'), ticks=$('#btTicks'), btPrev=$('#btPrev'), btNext=$('#btNext');
const items=[]; let lastGroup=null;
slides.forEach((s,i)=>{
  const g=s.dataset.group||null;
  if(g!==lastGroup){ if(i>0)ticks.insertAdjacentHTML('beforeend','<span class="gap"></span>'); lastGroup=g; }
  const li=document.createElement('li'); li.innerHTML=`<button>${s.dataset.label}</button>`; li.firstChild.onclick=()=>{go(i);closeMenu()}; menuList.appendChild(li);
  const t=document.createElement('button'); t.setAttribute('aria-label',s.dataset.label); t.title=s.dataset.label; t.onclick=()=>go(i); ticks.appendChild(t);
  items.push([li.firstChild,t]);
});
function openMenu(){menuPop.hidden=false;$('#menuBtn').setAttribute('aria-expanded','true')}
function closeMenu(){menuPop.hidden=true;$('#menuBtn').setAttribute('aria-expanded','false')}
$('#menuBtn').addEventListener('click',e=>{e.stopPropagation();menuPop.hidden?openMenu():closeMenu()});
$('#menuX').addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menuPop.hidden)closeMenu()});
document.addEventListener('click',e=>{if(!menuPop.hidden&&!menuPop.contains(e.target))closeMenu()});
$('#tbHome').onclick=e=>{e.preventDefault();go(0)};
btPrev.onclick=()=>go(active()-1); btNext.onclick=()=>go(active()+1);
let prevSlide=0;
function onSlideChange(i){
  slides.forEach((sl,k)=>sl.scrollTop=0); vidCtl.forEach(v=>{const on=slides[i]===v.slide; v.run(on); if(on)v.kick()});
  /* barra superior: se oculta al bajar, vuelve al subir y siempre está en el inicio */
  $('#tb').classList.toggle('min',i>prevSlide&&i>0); if(i<prevSlide||i===0)$('#tb').classList.remove('min'); prevSlide=i;
  $$('.tinfo.open').forEach(t=>t.classList.remove('open'));
  items.forEach(([m,t],k)=>{m.classList.toggle('on',k===i);t.classList.toggle('on',k===i)});
  document.body.dataset.s=i; const s=slides[i];
  btPrev.disabled=i===0; btNext.disabled=i===N-1;
  if(i>0)$('#btHint').style.opacity=0;
}

/* ---- entrada: rueda/teclas/tacto ----
   Abajo/arriba = cambia de escena (sin tener que recorrer el carrusel). Izquierda/derecha = mueve el carrusel. */
let navT=0, quiet=0;
addEventListener('wheel',e=>{
  if(overlay())return;
  const ay=Math.abs(e.deltaY), ax=Math.abs(e.deltaX); if(Math.max(ax,ay)<6)return;
  const horiz=ax>ay*1.2;
  e.preventDefault(); const now=performance.now();
  if(now-navT<(horiz?330:460)||now<quiet){quiet=now+140;return}
  navT=now; quiet=now+140;
  if(horiz)side(e.deltaX>0?1:-1); else go(active()+(e.deltaY>0?1:-1));
},{passive:false});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeCart();closeCo();closeMenu();closeCat();closeInfo();return}
  if(overlay()||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  if(e.key==='ArrowRight'){e.preventDefault();side(1)}
  else if(e.key==='ArrowLeft'){e.preventDefault();side(-1)}
  else if(e.key==='ArrowDown'||e.key==='PageDown'||(e.key===' '&&!e.shiftKey)){e.preventDefault();go(active()+1)}
  else if(e.key==='ArrowUp'||e.key==='PageUp'||(e.key===' '&&e.shiftKey)){e.preventDefault();go(active()-1)}
  else if(e.key==='Home'){go(0)} else if(e.key==='End'){go(N-1)}
});
let tx=0,ty=0,tt=0,axis=null,p0=0,tdx=0,tdy=0,stepX=0,stepped=false,onSheet=false;
deck.addEventListener('touchstart',e=>{
  if(overlay()||e.touches.length>1)return;
  onSheet=!!e.target.closest('.ti__sheet');
  const t=e.touches[0]; tx=t.clientX; ty=t.clientY; tt=performance.now(); axis=null; p0=pos; tdx=tdy=0; stepX=0; stepped=false; dragging=false;
},{passive:true});
deck.addEventListener('touchmove',e=>{
  if(overlay()||e.touches.length>1)return;
  const t=e.touches[0], dx=t.clientX-tx, dy=t.clientY-ty; tdx=dx; tdy=dy;
  if(onSheet){ if(dy>46&&Math.abs(dy)>Math.abs(dx)){$$('.tinfo.open').forEach(x=>x.classList.remove('open'));onSheet=false} return }
  if(!axis&&(Math.abs(dx)>8||Math.abs(dy)>8)){axis=Math.abs(dy)>Math.abs(dx)*1.1?'y':'x'; if(axis==='y')dragging=true}
  if(axis==='y'&&dragging){pos=clamp(p0-dy/H,0,N-1)}
  else if(axis==='x'&&Math.abs(dx-stepX)>64){ if(side(dx<stepX?1:-1))stepped=true; stepX=dx }   // el carrusel avanza mientras arrastras
},{passive:true});
function endTouch(){
  const dt=Math.max(1,performance.now()-tt), vy=tdy/dt, vx=tdx/dt;
  if(axis==='x'){ if(!stepped&&(Math.abs(tdx)>30||Math.abs(vx)>.35))side(tdx<0?1:-1) }
  else if(dragging){ const base=Math.round(p0), flick=Math.abs(vy)>.35&&Math.abs(tdy)>24;
    target=(Math.abs(tdy)>H*.12||flick)?clamp(base+(tdy<0?1:-1),0,N-1):base; wake(Math.round(target)) }
  axis=null; dragging=false; onSheet=false;
}
deck.addEventListener('touchend',endTouch); deck.addEventListener('touchcancel',endTouch);
deck.addEventListener('click',()=>{});   // iOS solo genera clic en un toque a zona vacía si el contenedor tiene un manejador (así el toque cuenta como gesto para el video)

/* ============ COVERFLOW (Tactical y Nueva Sangre) ============ */
const cfFrames=[];
function coverflow(o){
  const {cf,bg,info,numEl,list,prev,next,spread,label}=o;
  let idx=0,pos=0,done=false,drag=false,dx0=0,down=false,row=null;
  const pick={}, cur=()=>byId(pick[list[idx].id])||list[idx];   // opción elegida en cada pieza (Reverse: logo de color o tonal)
  const tot=numEl.nextSibling; if(tot&&tot.nodeType===3)tot.textContent=' / '+pad(list.length);
  const items=list.map((p,i)=>{const d=document.createElement('div');d.className='cf__i';d.innerHTML=`<img src="${p.img}" alt="${label} ${nameOf(p)}" ${i>1?'loading="lazy"':''}>`+(p.alt||[]).map(id=>`<img class="cf__alt" data-v="${id}" data-src="${byId(id).img}" alt="">`).join('');d.onclick=()=>{if(i!==idx&&!drag)set(i)};cf.appendChild(d);return d});
  info.innerHTML=`<button class="ti__bar" type="button" aria-expanded="false"><span class="ti__bn"><b class="ti__bt"></b><i class="ti__bc"></i></span><span class="ti__go">Comprar <em aria-hidden="true">↑</em></span></button><div class="ti__sheet"><button class="ti__x" type="button" aria-label="Cerrar">×</button><div class="ti__a"><p class="mono ti__code"></p><h3 class="ti__title"></h3></div><div class="ti__dots"></div><div class="ti__b"><span class="ti__ol" aria-hidden="true">Logo</span><span class="ti__op" role="radiogroup" aria-label="Logo"></span><span class="price ti__price"></span><span class="ti__sz"></span><button class="ti__add" type="button"><span>Agregar al carrito</span><i aria-hidden="true">→</i></button></div></div>`;
  const tOpen=v=>{info.classList.toggle('open',v);$('.ti__bar',info).setAttribute('aria-expanded',v)};
  $('.ti__bar',info).onclick=e=>{e.stopPropagation();tOpen(!info.classList.contains('open'))}; $('.ti__x',info).onclick=()=>tOpen(false);
  document.addEventListener('click',e=>{if(info.classList.contains('open')&&!info.contains(e.target))tOpen(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&info.classList.contains('open'))tOpen(false)});
  const dots=$('.ti__dots',info); list.forEach((p,i)=>{const b=document.createElement('button');b.style.setProperty('--c',p.color);b.title=nameOf(p);b.setAttribute('aria-label',nameOf(p));b.onclick=()=>set(i);dots.appendChild(b)});
  const op=$('.ti__op',info);
  op.addEventListener('click',e=>{const b=e.target.closest('[data-v]'); if(!b)return;
    pick[list[idx].id]=b.dataset.v; const c=cur();
    $$('button',op).forEach(x=>x.setAttribute('aria-checked',x===b));
    $$('.cf__alt',items[idx]).forEach(im=>im.classList.toggle('on',im.dataset.v===c.id));
    $('.ti__bc',info).textContent=c.tag; $('.ti__code',info).textContent=c.tag });
  function style(){items.forEach((d,i)=>{const a=Math.abs(i-idx),k=Math.min(a,1.7);d.style.filter=a?`blur(${(k*1.7).toFixed(1)}px) brightness(${(1-k*.32).toFixed(2)})`:'none'})}
  function set(i){
    idx=clamp(i,0,list.length-1); const p=list[idx], c=cur();
    $('.ti__bt',info).textContent=p.name; $('.ti__bc',info).textContent=c.tag; $('.ti__code',info).textContent=c.tag; $('.ti__title',info).textContent=p.name; $('.ti__price',info).innerHTML=moneyH(p.price); numEl.textContent=pad(idx+1);
    bg.textContent=p.name; bg.style.setProperty('--c',p.color); info.style.setProperty('--c',p.color);
    $$('button',dots).forEach((b,k)=>b.classList.toggle('on',k===idx));
    info.classList.toggle('has-op',!!p.alt);
    if(p.alt)op.innerHTML=[p,...p.alt.map(byId)].map(v=>`<button type="button" role="radio" aria-checked="${v===c}" data-v="${v.id}">${v.opt}</button>`).join('');
    [idx-1,idx,idx+1].forEach(k=>items[k]&&$$('img[data-src]',items[k]).forEach(im=>{im.src=im.dataset.src;im.removeAttribute('data-src')}));  // la foto de la opción, lista antes de elegirla
    row=sizeRow(p); $('.ti__sz',info).replaceChildren(row); done=false; style();
    if(o.onSet)o.onSet(p,idx);
  }
  $('.ti__add',info).onclick=()=>buyHandler(cur(),()=>row)();
  prev.onclick=()=>set(idx-1); next.onclick=()=>set(idx+1);
  cf.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){dx0=e.clientX;drag=false;down=true}});
  addEventListener('pointermove',e=>{if(down&&Math.abs(e.clientX-dx0)>70){drag=true;down=false;set(idx+(e.clientX<dx0?1:-1));setTimeout(()=>drag=false,250)}});
  addEventListener('pointerup',()=>{down=false});
  cfFrames.push(()=>{
    if(pos===idx&&done)return; pos+=(idx-pos)*.14; if(Math.abs(idx-pos)<.001){pos=idx;done=true}else done=false;
    const W=items[0].offsetWidth||600;
    items.forEach((d,i)=>{
      const o=i-pos,a=Math.abs(o); if(a>2.7){d.style.visibility='hidden';return} d.style.visibility='visible';
      const k=Math.min(a,1.7);
      d.style.transform=`translate(-50%,-50%) translateX(${o*W*spread}px) scale(${1-.3*k})`;
      d.style.opacity=Math.max(0,1-.5*k).toFixed(3);
      d.style.zIndex=String(20-Math.round(a*2));
    });
    bg.style.transform=`translate(-50%,-50%) translateX(${((idx-pos)*5).toFixed(2)}vw)`;
  });
  return {set, can:d=>d>0?idx<list.length-1:idx>0, move:d=>set(idx+d), get idx(){return idx}};
}
const tac=coverflow({cf:$('#cf'),bg:$('#tBg'),info:$('#tInfo'),numEl:$('#tNum'),list:TAC,prev:$('#tPrev'),next:$('#tNext'),spread:.6,label:'Rashguard'});
tac.set(0); inner[slideIdx('s-tac')]=tac;

/* ============ NUEVA SANGRE · mismo carrusel ============ */
const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const nsb=coverflow({cf:$('#cfN'),bg:$('#nBg'),info:$('#nInfo'),numEl:$('#nNum'),list:NS,prev:$('#nPrev'),next:$('#nNext'),spread:.52,label:'Rashguard Nueva Sangre',
  });
nsb.set(0); inner[slideIdx('s-nsb')]=nsb;

/* ============ WORKOUT · mismo carrusel ============ */
const wk=coverflow({cf:$('#cfA'),bg:$('#aBg'),info:$('#aInfo'),numEl:$('#aNum'),list:AF,prev:$('#aPrev'),next:$('#aNext'),spread:.58,label:'Playera',
  });
wk.set(0); inner[slideIdx('s-aft')]=wk;

/* ============ BUCAL · niveles que se llenan ============ */
$$('.soon__feat li').forEach(li=>{
  const lv=+li.dataset.lv, bar=$('.lv',li);
  for(let k=0;k<10;k++){const i=document.createElement('i'); i.style.setProperty('--k',k); if(k<lv)i.className='f'+(k===lv-1?' top':''); bar.appendChild(i)}
});

/* ============ CATÁLOGO · todas las piezas: filtros, vista frente/espalda, luz al pasar y agregar rápido ============ */
const CATS=[['Tactical Series','s-tac',tac,TAC],['Criminal × Nueva Sangre','s-nsb',nsb,NS],['Workout','s-aft',wk,AF]];
const catList=$('#catList');
catList.innerHTML=`<div class="co-bar" id="coBar">
    <div class="co-f" role="group" aria-label="Filtrar por colección">
      <button type="button" class="on" data-f="all" aria-pressed="true">Todo<sup>${VIS.length}</sup></button>${CATS.map(([t,,,L],g)=>`<button type="button" data-f="${g}" aria-pressed="false">${t.replace('Criminal × ','').replace(' Series','<span class="co-lx"> Series</span>')}<sup>${L.length}</sup></button>`).join('')}
      <i class="co-f__ln" aria-hidden="true"></i>
    </div>
    <div class="co-r">
      <div class="co-vw" role="group" aria-label="Vista de las piezas"><button type="button" data-v="f" aria-pressed="true">Frente</button><button type="button" data-v="b" aria-pressed="false">Espalda</button></div>
      <button type="button" class="co-cart">Carrito <b id="coN"></b></button>
    </div>
  </div>`+CATS.map(([t,,,L],g)=>`<section data-g="${g}"><h3>${t}<small>${L.length} piezas</small></h3><div class="cat-ov__g">${L.map((p,i)=>`
  <article class="cat-ov__c${/\.jpe?g$/i.test(p.img)?' is-jpg':''}" data-g="${g}" data-i="${i}" style="--c:${p.color}">
    <div class="cat-ov__m">
      <button type="button" class="cat-ov__go" aria-label="Ver ${p.name} en su colección"><span class="pimg" style="${viewStyle(p,p.catBack)}"><i class="cat-ov__glow" aria-hidden="true"></i><img src="${p.img}" alt="${p.name}" loading="lazy"></span></button>
      <div class="cat-ov__q" role="group" aria-label="Agregar ${p.name} al carrito"><span class="mono">Agregar talla</span>${p.sizes.map(s=>`<button type="button" data-s="${s}" aria-label="Agregar talla ${s}">${s}</button>`).join('')}</div>
      <button type="button" class="cat-ov__plus" aria-label="Elegir talla de ${p.name}" aria-expanded="false">+</button>
    </div>
    <b>${p.name}</b><i>${p.tag}</i><em>${moneyH(p.price)}</em></article>`).join('')}</div></section>`).join('');
$('#catN').textContent=VIS.length;
const coBar=$('#coBar'), coLn=$('.co-f__ln',coBar), coN=$('#coN');
const coCount=bump=>{const n=count(); coN.textContent=n?`(${n})`:''; if(bump){coN.classList.remove('bump'); void coN.offsetWidth; coN.classList.add('bump')}};
function coLine(){ const b=$('.co-f .on',coBar); if(b)coLn.style.transform=`translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth/100})` }
function coStagger(){ let k=0; $$('.cat-ov__c',catList).forEach(c=>{ if(!c.closest('section').hidden)c.style.setProperty('--k',Math.min(k++,14)) }) }
function coReplay(){ catOv.classList.remove('in'); void catOv.offsetWidth; catOv.classList.add('in') }
function closeQuick(except){ $$('.cat-ov__c.qa',catList).forEach(c=>{ if(c!==except){ c.classList.remove('qa'); $('.cat-ov__plus',c).setAttribute('aria-expanded','false') } }) }
function coFilter(f){
  $$('.co-f button',coBar).forEach(b=>{const on=b.dataset.f===String(f); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on)});
  $$('section',catList).forEach(s=>s.hidden=!(f==='all'||s.dataset.g===String(f)));
  closeQuick(); coLine(); coStagger(); coReplay(); catOv.scrollTop=0;
  const on=$('.co-f .on',coBar), box=on.parentNode;            // en el celular, que el filtro elegido quede a la vista
  if(box.scrollWidth>box.clientWidth)box.scrollTo({left:Math.max(0,on.offsetLeft-24),behavior:'smooth'});
}
let coWave=0;
function coView(v){
  $$('.co-vw button',coBar).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
  $$('.cat-ov__m.flip',catList).forEach(m=>m.classList.remove('flip'));
  catOv.classList.add('waving'); catOv.classList.toggle('is-back',v==='b');
  clearTimeout(coWave); coWave=setTimeout(()=>catOv.classList.remove('waving'),1500);
}
function openCat(){closeMenu(); catOv.hidden=false; catOv.scrollTop=0; closeQuick(); coCount(); coStagger(); coReplay(); requestAnimationFrame(coLine)}
function closeCat(){catOv.hidden=true; closeQuick()}
$('#catOpen').onclick=openCat; $('#catX').onclick=closeCat;
addEventListener('resize',()=>{ if(!catOv.hidden)coLine() });
coBar.addEventListener('click',e=>{
  const f=e.target.closest('.co-f [data-f]'); if(f)return coFilter(f.dataset.f);
  const v=e.target.closest('.co-vw [data-v]'); if(v)return coView(v.dataset.v);
  if(e.target.closest('.co-cart')){ closeCat(); openCart() }
});
catList.addEventListener('click',e=>{
  const c=e.target.closest('.cat-ov__c'); if(!c){ closeQuick(); return }
  const [,k,cf,L]=CATS[+c.dataset.g], i=+c.dataset.i, p=L[i], m=$('.cat-ov__m',c);
  const plus=e.target.closest('.cat-ov__plus');
  if(plus){ const on=!c.classList.contains('qa'); closeQuick(c); c.classList.toggle('qa',on); plus.setAttribute('aria-expanded',on); return }
  const sz=e.target.closest('.cat-ov__q [data-s]');   // ojo: <body> también lleva data-s
  if(sz){ addToCart(p.id,sz.dataset.s); coCount(true); toast(`${p.name} · Talla ${sz.dataset.s} agregado`);
    const lab=$('.cat-ov__q span',c); lab.textContent='Agregado ✓'; c.classList.add('ok'); $$('.cat-ov__q [data-s]',c).forEach(b=>b.classList.toggle('hit',b===sz));
    clearTimeout(c.__ok); c.__ok=setTimeout(()=>{ c.classList.remove('ok'); sz.classList.remove('hit'); lab.textContent='Agregar talla'; closeQuick() },1500); return }
  if(e.target.closest('.cat-ov__q'))return;
  if(m.__sw&&Date.now()-m.__sw<450)return;              // fue un deslizamiento para voltearla
  closeCat(); cf.set(i); go(slideIdx(k));
});
/* luz del color de la pieza que sigue al cursor (solo con mouse) */
catList.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse')return; const m=e.target.closest('.cat-ov__m'); if(!m)return;
  const r=m.getBoundingClientRect(); m.style.setProperty('--mx',(e.clientX-r.left).toFixed(1)+'px'); m.style.setProperty('--my',(e.clientY-r.top).toFixed(1)+'px') });
/* en el teléfono: deslizar de lado sobre la foto la voltea (frente / espalda) */
let csx=0,csy=0,csEl=null;
catList.addEventListener('touchstart',e=>{ csEl=e.target.closest('.cat-ov__m'); if(csEl&&!e.target.closest('.cat-ov__q,.cat-ov__plus')){const t=e.touches[0]; csx=t.clientX; csy=t.clientY} else csEl=null },{passive:true});
catList.addEventListener('touchend',e=>{ if(!csEl)return; const el=csEl, t=e.changedTouches[0], dx=t.clientX-csx, dy=t.clientY-csy; csEl=null;
  if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.4){ el.classList.toggle('flip'); el.__sw=Date.now() } },{passive:true});

/* ============ botones del pie: envíos, cambios, tallas, contacto, Instagram ============ */
const IG_URL='https://www.instagram.com/'+SHOP.instagram+'/';
$$('[data-ig]').forEach(a=>a.href=IG_URL);
const INFO={
  contacto:{k:'Escríbenos',t:'Contacto',wa:'Hola, quiero más información de CRIMINAL.',b:()=>[
    'Pedidos, cambios o dudas de las piezas: te respondemos por mensaje.']},
};
function openInfo(key){const d=INFO[key]; if(!d)return; closeCart(); closeMenu();
  $('#infoK').textContent=d.k; $('#infoT').textContent=d.t;
  $('#infoB').innerHTML=d.b().filter(Boolean).map(x=>`<p>${x}</p>`).join('');
  const wa=SHOP.whatsapp?`<a class="cbtn cbtn--w" href="https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(d.wa)}" target="_blank" rel="noopener"><span>WhatsApp</span><em>↗</em></a>`:'';
  $('#infoA').innerHTML=wa+`<a class="cbtn ${wa?'cbtn--o':'cbtn--w'}" href="${IG_URL}" target="_blank" rel="noopener"><span>Instagram</span><em>↗</em></a>`;
  infoOv.hidden=false; $('#infoX').focus() }
function closeInfo(){infoOv.hidden=true}
$$('[data-info]').forEach(b=>b.addEventListener('click',()=>openInfo(b.dataset.info)));
$('#infoX').onclick=closeInfo; infoOv.addEventListener('click',e=>{if(e.target===infoOv)closeInfo()});
/* botones con imán: se acercan un poco al puntero (solo con mouse) */
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  $$('.mag').forEach(b=>{
    b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect(); b.classList.add('magx');
      b.style.setProperty('--mx',((e.clientX-r.left-r.width/2)*.12).toFixed(1)+'px'); b.style.setProperty('--my',((e.clientY-r.top-r.height/2)*.22-2).toFixed(1)+'px')});
    b.addEventListener('pointerleave',()=>{b.classList.remove('magx');b.style.removeProperty('--mx');b.style.removeProperty('--my')});
  });

/* ============ pedido / aviso ============ */
function openCo(){co.hidden=false;requestAnimationFrame(()=>co.classList.add('on'))}
function closeCo(){co.classList.remove('on');setTimeout(()=>{co.hidden=true},250)}
$('#coClose').onclick=closeCo; co.addEventListener('click',e=>{if(e.target===co)closeCo()});
function orderText(name){
  const lines=cart.map(it=>{const p=byId(it.id);return `• ${p.name} (${kind(p)}) · Talla ${it.size} · x${it.qty} — ${money(p.price*it.qty)}`});
  return `Hola, quiero hacer un pedido en CRIMINAL:\n${lines.join('\n')}\nTotal: ${money(subtotal())} ${SHOP.currency}${name?`\nNombre: ${name}`:''}`;
}
function sendFlow(btnLabelWa,btnLabelCopy,msgFn,doneCopy){
  const wa=!!SHOP.whatsapp, nm=$('#coName'), msg=$('#coMsg'); const upd=()=>msg.value=msgFn(nm.value.trim()); upd(); nm.oninput=upd;
  $('#coSend').onclick=async()=>{
    if(wa){window.open(`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(msg.value)}`,'_blank','noopener')}
    else{try{await navigator.clipboard.writeText(msg.value);toast(doneCopy)}catch(e){msg.select();toast('Selecciona y copia el texto')}}
  };
}
function openCheckout(){
  if(!cart.length)return toast('Tu carrito está vacío'); closeCart(); const wa=!!SHOP.whatsapp;
  $('#coIn').innerHTML=`<h3>Confirma tu pedido</h3>
    <div class="co__list">${cart.map(it=>{const p=byId(it.id);return `<div><span>${p.name} · ${it.size} · x${it.qty}</span><span>${moneyH(p.price*it.qty)}</span></div>`}).join('')}<div><span>Total</span><span>${moneyH(subtotal())}</span></div></div>
    <label>Tu nombre<input id="coName" autocomplete="name" placeholder="Nombre y apellido"></label>
    <label>Tu pedido<textarea id="coMsg" readonly></textarea></label>
    <button class="btn btn--main" id="coSend">${wa?'Enviar pedido por WhatsApp':'Copiar pedido'}</button>
    <p class="co__note">${wa?'Se abre WhatsApp con tu pedido listo. Ahí acordamos pago y envío.':'Vista previa: conecta tu WhatsApp o tu pasarela de pago en js/products.js.'}</p>`;
  sendFlow(0,0,orderText,'Pedido copiado'); openCo();
}
function openNotify(){
  closeCart(); const wa=!!SHOP.whatsapp;
  $('#coIn').innerHTML=`<h3>Avísame primero</h3><p class="co__note" style="font-size:14px;color:var(--soft)">El Strikeguard de Criminal sale pronto. Déjanos tu nombre y serás de los primeros en saberlo.</p>
    <label>Tu nombre<input id="coName" autocomplete="name" placeholder="Nombre y apellido"></label>
    <label>Tu mensaje<textarea id="coMsg" readonly></textarea></label>
    <button class="btn btn--main" id="coSend">${wa?'Enviar por WhatsApp':'Copiar mensaje'}</button>
    <p class="co__note">${wa?'Se abre WhatsApp con el mensaje listo.':'Vista previa: conecta tu WhatsApp o un formulario en js/products.js.'}</p>`;
  sendFlow(0,0,n=>`Hola, quiero que me avisen cuando salga el Strikeguard de CRIMINAL.${n?`\nNombre: ${n}`:''}`,'Mensaje copiado'); openCo();
}
$('#notifyBtn').onclick=openNotify; $('#clubNotify').onclick=openNotify;

/* ============ bucle ============ */
let lastT=0;
function frame(now){
  const dt=Math.min(.05,(now-lastT)/1000)||.016; lastT=now;
  if(!dragging){pos+=(target-pos)*(1-Math.exp(-dt*7.4)); if(Math.abs(target-pos)<.0008)pos=target}
  if(pos!==lastPos){
    lastPos=pos;
    deck.style.transform=`translate3d(0,${(-pos*H).toFixed(2)}px,0)`;
    slides.forEach((s,i)=>{
      const o=i-pos,a=Math.abs(o);
      if(a>1.2){ if(s.__vis!==0){s.style.visibility='hidden';s.__vis=0;s.classList.remove('on')} return }
      if(s.__vis!==1){s.style.visibility='visible';s.__vis=1}
      s.classList.toggle('on',a<.5);
      const el=s.__in, k=Math.min(a,1);
      el.style.opacity=(1-k*.85).toFixed(3);
      el.style.transform=a<.002?'none':`scale(${(1-k*.06).toFixed(4)})`;
      s.__par.forEach(([e,kk])=>{e.style.translate=`0 ${(o*kk).toFixed(3)}vh`});
    });
    const c=Math.round(pos); if(c!==curIdx){curIdx=c;bgm.style.setProperty('--tint',slides[c].__tint.join(','));onSlideChange(c)}
  }
  cfFrames.forEach(f=>f());
  requestAnimationFrame(frame);
}
/* ---- bienvenida: cada línea abarca el ancho de la pantalla ---- */
/* ---- tomas reales de fondo (inicio, catálogo, Born to fight, club): una tras otra, en sombra ----
   Son lentas y sin sonido, así que se reproducen aunque el aparato tenga "Reducir movimiento"; solo el ahorro de datos las apaga.
   Cada toma lleva una imagen fija (poster): el fondo nunca queda vacío mientras carga ni si el sistema bloquea el autoplay.
   iPhone: Safari puede rechazar play() (modo de bajo consumo, o el video aún "invisible" al cargar). Por eso play() se reintenta cada
   segundo y, en cada toque, se "desbloquean" todos los <video> (play+pause dentro del gesto) para que las tomas siguientes arranquen solas.
   Si pasados 2 s el sistema sigue sin dejarlo, sale el aviso "Toca para activar el video". */
const VID=window.VIDEOS||{}, VFX=window.VFX||{}, vidOk=!(navigator.connection&&navigator.connection.saveData);
const fxOf=id=>VFX[id]?`grayscale(1) brightness(${VFX[id][0]}) contrast(${VFX[id][1]}) brightness(${VFX[id][2]})`:'';
const vlog=window.__vlog=[];                                 // últimos eventos de video (se leen con ?diag=1)
const note=(...a)=>{ vlog.push([Math.round(performance.now()/100)/10,...a]); if(vlog.length>50)vlog.shift() };
let locked=false;                                            // el sistema ya rechazó algún play(): hace falta un toque para desbloquear
const vhint=$('#vhint');
/* cada visita arranca la secuencia en otra toma (sigue el mismo orden, solo cambia el punto de partida),
   así se ven todas y no se repite siempre la misma; el catálogo empieza siempre igual */
const VFIX={catalogo:1};
function startAt(set,n){ if(n<2||VFIX[set])return 0;
  try{ const k='crimV_'+set, prev=parseInt(localStorage.getItem(k),10), j=isNaN(prev)?Math.floor(Math.random()*n):(prev+1)%n; localStorage.setItem(k,String(j)); return j }
  catch(_){ return Math.floor(Math.random()*n) } }
const vidCtl=$$('.vid').map(box=>{
  /* 'ID' = 7.5 s · 'ID:44' = se le recorta el 44 % del final · 'ID:0' = el clip completo */
  const list=(VID[box.dataset.set]||[]).map(s=>{const [id,cut]=String(s).split(':'); return {id,src:`assets/video/c${id}.mp4`,poster:`assets/video/p${id}.jpg`,cut:cut==null?null:+cut}});
  const els=$$('video',box), slide=box.closest('.slide');
  const solo=list.length===1;           // un solo clip: se repite en bucle, sin cambiar de toma
  let i=-1,c=0,act=false,still=false,since=0,lastNext=0;      // since: desde cuándo el sistema rechaza el play() de la toma activa
  const i0=startAt(box.dataset.set,list.length);                // toma con la que arranca esta visita (rota de una visita a otra)
  const play=(v,why)=>{ const r=v.play(); if(r&&r.then)r.then(()=>{ if(act&&v===els[c])since=0; note(why,'ok') },e=>{
    const n=e&&e.name; note(why,n||'err'); if(n==='NotAllowedError'){ locked=true; if(act&&v===els[c]&&!since)since=performance.now() } }) };
  const next=()=>{ if(!list.length)return; const a=els[c], b=els[1-c]; i=i<0?i0:(i+1)%list.length; const it=list[i]; lastNext=performance.now();
    b.style.filter=fxOf(it.id); b.loop=solo; b.poster=it.poster;
    b.src=it.src; play(b,'next'); b.classList.add('on'); a.classList.remove('on');
    setTimeout(()=>{if(!a.classList.contains('on'))a.pause()},1600); c=1-c; since=0 };
  /* pasa a la siguiente toma cuando la activa llega a su tiempo: 7.5 s, o lo que quede tras el recorte */
  const tick=v=>{ if(!act||solo||v!==els[c]||i<0)return; const it=list[i], d=v.duration; if(!isFinite(d))return;
    if(v.ended||v.currentTime>=(it.cut==null?Math.min(7.5,d):d*(1-it.cut/100)))next() };
  els.forEach(v=>{ v.addEventListener('timeupdate',()=>tick(v)); v.addEventListener('ended',()=>tick(v));
    /* una toma que no se puede leer no deja el fondo congelado: se salta a la siguiente (con un respiro para no entrar en bucle) */
    v.addEventListener('error',()=>{ note('error',v.error&&v.error.code,(v.currentSrc||'').split('/').pop()); if(act&&!solo&&v===els[c]&&performance.now()-lastNext>2500)next() }) });
  const run=on=>{ if(!list.length)return;
    if(!vidOk){ if(on&&!still){ still=true; const b=els[0], it=list[i0]; b.poster=it.poster; b.style.filter=fxOf(it.id); b.classList.add('on') } return }   // ahorro de datos: solo la imagen fija
    if(on&&!act){ act=true; if(i<0)next(); else play(els[c],'resume') }
    else if(!on&&act){ act=false; since=0; els.forEach(v=>v.pause()) } };
  const kick=()=>{ if(act&&i>=0&&els[c].paused&&!els[c].ended)play(els[c],'retry') };
  /* dentro de un toque: la toma activa arranca de verdad; los demás <video> solo hacen play()+pause() para quedar desbloqueados */
  const prime=()=>els.forEach(e=>{
    if(act&&i>=0&&e===els[c]){ since=0; if(e.paused)play(e,'toque'); return }
    if(!e.paused)return; try{ const r=e.play(); if(r&&r.catch)r.catch(()=>{}); e.pause() }catch(_){} });
  const stuck=()=>act&&!!since&&performance.now()-since>2000;
  const dbg=()=>({set:box.dataset.set,act,i,c,stuck:since?Math.round(performance.now()-since):0,
    els:els.map(v=>({src:(v.currentSrc||v.getAttribute('src')||'').split('/').pop(),poster:(v.getAttribute('poster')||'').split('/').pop(),
      paused:v.paused,rs:v.readyState,ns:v.networkState,t:+v.currentTime.toFixed(1),err:v.error?v.error.code:0,on:v.classList.contains('on')}))});
  const playing=()=>act&&i>=0&&!els[c].paused, ready=()=>act&&i>=0&&els[c].readyState>=2;
  return {run,kick,prime,stuck,dbg,slide,playing,ready,first:list.length?list[i0].poster:null};
});
window.__vid=vidCtl; window.__vlocked=()=>locked;
vidCtl.forEach(v=>v.run(v.slide===slides[0]));
/* La escena de destino arranca en el mismo gesto (go() y el final del deslizamiento). Cada toque (si el sistema ya bloqueó algo) desbloquea
   todos los <video> y reintenta la toma que debería estar corriendo; sin toque, se reintenta cada segundo (el video puede estar "invisible"
   solo al cargar) y también al volver a la página. */
function wake(i){ vidCtl.forEach(v=>{ if(v.slide===slides[i])v.run(true) }) }
const kickAll=()=>vidCtl.forEach(v=>v.kick());
const onGesture=()=>{ if(locked){ vidCtl.forEach(v=>v.prime()); if(vhint)vhint.classList.remove('on') } kickAll() };   // tras un toque el aviso se va y vuelve a contar desde cero
['touchend','pointerup','click','keydown'].forEach(t=>addEventListener(t,onGesture,{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kickAll()}); addEventListener('pageshow',kickAll); addEventListener('load',kickAll);
setInterval(()=>{ if(document.hidden)return; kickAll(); if(vhint)vhint.classList.toggle('on',vidCtl.some(v=>v.stuck())) },1000);
const welEls=$$('.home__wel');
function fitHome(){
  welEls.forEach(welEl=>{
    const W=welEl.clientWidth; if(!W)return;
    const mob=innerWidth<=900, l=$('.wl',welEl), t=l.firstElementChild;
    l.style.fontSize='100px'; l.style.setProperty('--sy','1');
    const fs=W/t.offsetWidth*100;
    l.style.fontSize=fs.toFixed(1)+'px';
    const sy=mob?Math.min(3,Math.max(1.8,innerHeight*.15/(fs*.7))):1.12;
    l.style.setProperty('--sy',sy.toFixed(2));
    welEl.parentNode.style.setProperty('--hh',(fs*.8*sy/2).toFixed(1)+'px');   // media altura del titular: el subtítulo va justo debajo
  });
}
fitHome(); addEventListener('resize',fitHome); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitHome);

/* ---- celular en horizontal: la experiencia es vertical, así que se pide girar ----
   Se mide la orientación física del aparato (no el viewport): al abrir el teclado en vertical el viewport
   se vuelve "ancho" y no debe confundirse con girar el teléfono. Tabletas y escritorio nunca lo ven. */
const phoneLand=()=>{
  if(!matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)>540)return false;
  const t=screen.orientation&&screen.orientation.type;
  if(t)return t.indexOf('landscape')===0;
  if(typeof window.orientation==='number')return Math.abs(window.orientation)===90;
  return innerWidth>innerHeight;
};
const rotCheck=()=>root.classList.toggle('land',phoneLand());
addEventListener('resize',rotCheck); addEventListener('orientationchange',rotCheck);
if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',rotCheck);
rotCheck();

renderCart(); measure(); requestAnimationFrame(frame);

/* ---- pantalla de carga: no se quita hasta que baja lo importante (con tope de 8 s) ---- */
window.__vneedTap=()=>locked&&!vidCtl.some(v=>v.playing());
if(window.clHold){
  const hold=window.clHold, img=src=>new Promise(r=>{const im=new Image(); im.onload=im.onerror=r; im.src=src});
  if(document.fonts&&document.fonts.load)['800 40px Archivo','800 40px Inter','600 12px Inter','500 14px Inter'].forEach(f=>hold(document.fonts.load(f)));
  hold(new Promise(r=>{ if(document.readyState==='complete')r(); else addEventListener('load',r,{once:true}) }));
  [...new Set(VIS.map(p=>p.img))].forEach(s=>hold(img(s)));               // fotos de todas las prendas (las opciones bajan al llegar a su pieza)
  vidCtl.forEach(v=>{ if(v.first)hold(img(v.first)) });                     // primer cuadro de cada fondo
  const home=vidCtl.find(v=>v.slide===slides[0]);                           // la toma del inicio lista para verse
  if(home&&vidOk)hold(new Promise(r=>{ const t=performance.now(); (function chk(){ const dt=performance.now()-t;
    if(home.ready()||(locked&&dt>1500)||dt>4500)return r(); setTimeout(chk,150) })() }));
}
})();
