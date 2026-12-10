(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const SHOP=window.SHOP, PRODUCTS=window.PRODUCTS, root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const pad=n=>String(n).padStart(2,'0');
const money=n=>new Intl.NumberFormat('es-MX',{style:'currency',currency:SHOP.currency,maximumFractionDigits:0}).format(n).replace(/\s?MXN/,'');
const byId=id=>PRODUCTS.find(p=>p.id===id);
const viewStyle=p=>`--f:${p.view.f};--b:${p.view.b};--s:${p.view.s}`;
const TAC=PRODUCTS.filter(p=>p.col==='tactical'), NS=PRODUCTS.filter(p=>p.col==='nsb'), AF=PRODUCTS.filter(p=>p.col==='after');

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
    ship.innerHTML=(left<=0?'Tienes envío gratis':`Te faltan <b>${money(left)}</b> para envío gratis`)+`<div class="ship__bar"><i style="width:${Math.min(100,sub/SHOP.freeShipFrom*100)}%"></i></div>`;
  } else ship.hidden=true;
  const list=$('#cartList'), ft=$('#cartFt');
  if(!n){list.innerHTML=`<div class="cart__empty"><img src="assets/logo/claws.png" alt=""><p>Tu carrito está vacío.</p><button class="btn btn--ghost" data-close>Seguir viendo</button></div>`;ft.hidden=true;return}
  list.innerHTML=cart.map((it,i)=>{const p=byId(it.id);return `
    <div class="it"><span class="pimg" style="${viewStyle(p)}"><img src="${p.img}" alt=""></span>
      <div><h4>${p.name}</h4><p>${p.sub.split('·')[0].trim()} · Talla ${it.size}</p>
        <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Menos">−</button><span>${it.qty}</span><button data-q="${i}" data-d="1" aria-label="Más">+</button></div></div>
      <div class="it__r"><span class="price">${money(p.price*it.qty)}</span><button class="rm" data-rm="${i}">Quitar</button></div></div>`}).join('');
  ft.hidden=false;
  ft.innerHTML=`<div class="sub"><span>Subtotal</span><span>${money(sub)}</span></div><small>Envío calculado al confirmar el pedido.</small>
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
  if(e.key==='Escape'){ if(ficOpen()){closeFic();return} closeCart();closeCo();closeMenu();closeCat();closeInfo();return}
  if(ficOpen()&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ if(e.key==='ArrowRight'){e.preventDefault();openFic(ficN+1)} else if(e.key==='ArrowLeft'){e.preventDefault();openFic(ficN-1)} return }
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
  const items=list.map((p,i)=>{const d=document.createElement('div');d.className='cf__i';d.innerHTML=`<img src="${p.img}" alt="${label} ${p.name}" ${i>1?'loading="lazy"':''}>`;d.onclick=()=>{if(i!==idx&&!drag)set(i)};cf.appendChild(d);return d});
  info.innerHTML=`<button class="ti__bar" type="button" aria-expanded="false"><span class="ti__bn"><b class="ti__bt"></b><i class="ti__bc"></i></span><span class="ti__go">Comprar <em aria-hidden="true">↑</em></span></button><div class="ti__sheet"><button class="ti__x" type="button" aria-label="Cerrar">×</button><div class="ti__a"><p class="mono ti__code"></p><h3 class="ti__title"></h3></div><div class="ti__dots"></div><div class="ti__b"><span class="price ti__price"></span><span class="ti__sz"></span><button class="ti__add" type="button"><span>Agregar al carrito</span><i aria-hidden="true">→</i></button></div></div>`;
  const tOpen=v=>{info.classList.toggle('open',v);$('.ti__bar',info).setAttribute('aria-expanded',v)};
  $('.ti__bar',info).onclick=e=>{e.stopPropagation();tOpen(!info.classList.contains('open'))}; $('.ti__x',info).onclick=()=>tOpen(false);
  document.addEventListener('click',e=>{if(info.classList.contains('open')&&!info.contains(e.target))tOpen(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&info.classList.contains('open'))tOpen(false)});
  const dots=$('.ti__dots',info); list.forEach((p,i)=>{const b=document.createElement('button');b.style.setProperty('--c',p.color);b.title=p.name;b.setAttribute('aria-label',p.name);b.onclick=()=>set(i);dots.appendChild(b)});
  function style(){items.forEach((d,i)=>{const a=Math.abs(i-idx),k=Math.min(a,1.7);d.style.filter=a?`blur(${(k*1.7).toFixed(1)}px) brightness(${(1-k*.32).toFixed(2)})`:'none'})}
  function set(i){
    idx=clamp(i,0,list.length-1); const p=list[idx];
    $('.ti__bt',info).textContent=p.name; $('.ti__bc',info).textContent=p.tag; $('.ti__code',info).textContent=p.tag; $('.ti__title',info).textContent=p.name; $('.ti__price',info).textContent=money(p.price); numEl.textContent=pad(idx+1);
    bg.textContent=p.name; bg.style.setProperty('--c',p.color); info.style.setProperty('--c',p.color);
    $$('button',dots).forEach((b,k)=>b.classList.toggle('on',k===idx));
    row=sizeRow(p); $('.ti__sz',info).replaceChildren(row); done=false; style();
    if(o.onSet)o.onSet(p,idx);
  }
  $('.ti__add',info).onclick=()=>buyHandler(list[idx],()=>row)();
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

/* ============ ARCHIVOS DE COMBATE · índice de expedientes + ficha de cada pieza ============ */
const CATS=[['Tactical Series','s-tac',tac,TAC],['Criminal × Nueva Sangre','s-nsb',nsb,NS],['Workout','s-aft',wk,AF]];
const FICHAS=window.FICHAS||{};
const ALL=CATS.flatMap(([band,k,cf,L])=>L.map((p,i)=>({p,i,band,k,cf})));            // orden del archivo: 01…17
const hoy=new Date(), fecha=`${pad(hoy.getDate())}.${pad(hoy.getMonth()+1)}.${hoy.getFullYear()}`;
const codeOf=(p,i)=>p.col==='tactical'?p.tag:(p.col==='nsb'?'NSB˜':'OVS˜')+pad(i+1);
/* vistas de cada foto (centro en % del ancho de la imagen): la colab trae frente, perfil y espalda */
const viewsOf=p=>p.id==='nsb-arctic'?[['Frente',p.view.f],['Perfil',p.view.b]]
  :p.col==='nsb'?[['Frente',p.view.f],['Perfil',50],['Espalda',p.view.b]]:[['Frente',p.view.f],['Espalda',p.view.b]];
/* en la ficha la foto va un poco más cerca en las fotos anchas, para que no se asome la otra vista */
const ficScale=p=>p.col==='after'?1.2:p.id==='nsb-arctic'?1.28:p.view.s;
/* huella dactilar (decorativa) */
const FP=(()=>{let s='';const g=[.2,.3,.16,.26,.19,.32,.23,.17,.28,.21,.25];
  for(let r=1;r<=11;r++){const rx=3.2*r,ry=4.1*r,c=2*Math.PI*Math.sqrt((rx*rx+ry*ry)/2),q=g[r-1];
    s+=`<ellipse cx="40" cy="50" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${(r*7)%23-11} 40 50)" stroke-dasharray="${(c*(1-q)*.6).toFixed(1)} ${(c*q*.5).toFixed(1)} ${(c*(1-q)*.4).toFixed(1)} ${(c*q*.5).toFixed(1)}"/>`}
  return `<svg class="fic__fps" viewBox="0 0 80 100" aria-hidden="true"><defs><clipPath id="fpc"><ellipse cx="40" cy="50" rx="31" ry="43"/></clipPath></defs><g clip-path="url(#fpc)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${s}</g></svg>`})();
const catList=$('#catList'), fic=$('#fic');
catList.innerHTML=`<header class="dx-hd">
    <p class="mono dx-k"><span>Archivo central</span><span>M3XIC4N Fight Club</span></p>
    <h2 class="dx-t">Archivos de combate</h2>
    <p class="mono dx-m"><span><b>${pad(ALL.length)}</b> expedientes abiertos</span><span>${CATS.length} bandas</span><span>Consulta ${fecha}</span></p>
  </header>`+CATS.map(([band,,,L],g)=>`<section class="dx-sec"><h3><span class="mono dx-b">Banda ${pad(g+1)}</span>${band}<small>${L.length} expedientes</small></h3><div class="cat-ov__g">${L.map((p,i)=>{const n=ALL.findIndex(a=>a.p===p);return `
  <button type="button" class="cat-ov__c dx-c" data-n="${n}" style="--c:${p.color};--k:${Math.min(n,14)}">
    <span class="mono dx-top"><span>N.º ${pad(n+1)}</span><span>${codeOf(p,i)}</span></span>
    <span class="pimg dx-mug" style="${viewStyle(p)}"><img src="${p.img}" alt="${p.name}" loading="lazy"><span class="dx-hc" aria-hidden="true">${[200,190,180,170,160].map(h=>`<i>${h}</i>`).join('')}</span><span class="dx-stamp" aria-hidden="true">Se busca</span></span>
    <b>${p.name}</b><em>${money(p.price)}</em><i>${p.sub}</i><span class="mono dx-go">Ver ficha <span aria-hidden="true">→</span></span></button>`}).join('')}</div></section>`).join('');
$('#catN').textContent=PRODUCTS.length;

let ficN=-1, ficV=0, ficRow=null, listY=0;
const ficOpen=()=>!catOv.hidden&&!fic.hidden;
function ficView(v,flash=true){
  const vs=viewsOf(ALL[ficN].p); ficV=(v+vs.length)%vs.length;
  $('.fic__ph img',fic).style.setProperty('--x',vs[ficV][1]);
  $$('.fic__views button',fic).forEach((b,k)=>b.setAttribute('aria-pressed',k===ficV));
  if(flash){const f=$('.fic__flash',fic); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go')}
}
function openFic(n){
  if(fic.hidden)listY=catOv.scrollTop;
  ficN=(n+ALL.length)%ALL.length;
  const {p,i,band}=ALL[ficN], f=FICHAS[p.id]||{}, vs=viewsOf(p), code=codeOf(p,i);
  const rows=[['Nombre',p.sub],['Alias',`«${p.name}»`],['Expediente',code,'fic__code'],['Banda',band]];
  if(f.delito)rows.push(['Delito',f.delito]);
  rows.push(['Señas particulares',`<ul>${p.bullets.map(b=>`<li>${b}</li>`).join('')}</ul>`]);
  fic.style.setProperty('--c',p.color);
  fic.innerHTML=`
  <nav class="fic__nav" aria-label="Expedientes">
    <button type="button" class="mono fic__back"><span aria-hidden="true">←</span> Archivos</button>
    <span class="mono fic__pos"><span class="fic__pw">Expediente </span><b>${pad(ficN+1)}</b> / ${pad(ALL.length)}</span>
    <span class="fic__arr"><button type="button" class="fic__prev" aria-label="Expediente anterior">‹</button><button type="button" class="fic__next" aria-label="Expediente siguiente">›</button></span>
  </nav>
  <div class="fic__grid">
    <div class="fic__l">
      <figure class="fic__mug">
        <div class="fic__ph"><img src="${p.img}" alt="${p.name} · ${p.sub}" style="--s:${ficScale(p)};--x:${vs[0][1]}"></div>
        <div class="fic__hc" aria-hidden="true">${[200,195,190,185,180,175,170,165,160,155,150].map(h=>h%10?'<i></i>':`<i class="b" data-h="${h}"></i>`).join('')}</div>
        <i class="fic__flash" aria-hidden="true"></i>
        <span class="fic__stamp" aria-hidden="true">Se busca</span>
        <figcaption class="fic__plate"><small>M3XIC4N Fight Club</small><b>${code}</b><small>${fecha}</small></figcaption>
      </figure>
      <div class="fic__views" role="group" aria-label="Vista de la prenda">${vs.map(([t],k)=>`<button type="button" class="mono" data-v="${k}" aria-pressed="${k===0}">${t}</button>`).join('')}</div>
    </div>
    <div class="fic__file">
      <p class="mono fic__k"><span>Ficha de ingreso</span><span>Confidencial</span></p>
      <h2 class="fic__n">${p.name}</h2>
      <dl class="fic__dl">${rows.map(([t,v,c],r)=>`<div style="--r:${r}"><dt>${t}</dt><dd${c?` class="${c}"`:''}>${v}</dd></div>`).join('')}</dl>
      <div class="fic__buy">
        <p class="fic__rw"><span class="mono">Recompensa</span><b>${money(p.price)}</b></p>
        <div class="fic__sz"></div>
        <button type="button" class="ti__add fic__add">Agregar al carrito <i aria-hidden="true">→</i></button>
        <button type="button" class="mono fic__col">Verla en su colección <span aria-hidden="true">→</span></button>
      </div>
      <div class="fic__ft"><span class="fic__fp">${FP}<small class="mono">Huella<br>índice derecho</small></span><span class="mono fic__sig">Archivo central<br>M3XIC4N Fight Club</span></div>
    </div>
  </div>`;
  ficRow=sizeRow(p); $('.fic__sz',fic).append(ficRow);
  catOv.classList.add('is-fic'); fic.hidden=false; catOv.scrollTop=0;
  fic.classList.remove('in'); void fic.offsetWidth; fic.classList.add('in');
  ficView(0);
}
function closeFic(){ if(fic.hidden)return; fic.hidden=true; fic.replaceChildren(); catOv.classList.remove('is-fic'); catOv.scrollTop=listY }
function openCat(){closeMenu(); fic.hidden=true; fic.replaceChildren(); catOv.classList.remove('is-fic'); catOv.hidden=false; catOv.scrollTop=0;
  catOv.classList.remove('in'); void catOv.offsetWidth; catOv.classList.add('in')}
function closeCat(){catOv.hidden=true; closeFic()}
$('#catOpen').onclick=openCat; $('#catX').onclick=closeCat;
catList.addEventListener('click',e=>{const b=e.target.closest('.dx-c'); if(b)openFic(+b.dataset.n)});
fic.addEventListener('click',e=>{
  const t=e.target;
  if(t.closest('.fic__back'))return closeFic();
  if(t.closest('.fic__prev'))return openFic(ficN-1);
  if(t.closest('.fic__next'))return openFic(ficN+1);
  const v=t.closest('[data-v]'); if(v)return ficView(+v.dataset.v);
  if(t.closest('.fic__add')){ const p=ALL[ficN].p, s=ficRow.get(); if(!s)return ficRow.warn();
    addToCart(p.id,s); closeCat(); if(!matchMedia('(max-width:900px)').matches)toast(`${p.name} · Talla ${s} agregado`); openCart(); return }
  if(t.closest('.fic__col')){ const {k,cf,i}=ALL[ficN]; closeCat(); cf.set(i); go(slideIdx(k)) }
});
/* en el teléfono: deslizar sobre la foto cambia de vista (frente, perfil, espalda) */
let fsx=0,fsy=0,fsOn=false;
fic.addEventListener('touchstart',e=>{fsOn=!!e.target.closest('.fic__mug'); if(fsOn){const t=e.touches[0];fsx=t.clientX;fsy=t.clientY}},{passive:true});
fic.addEventListener('touchend',e=>{ if(!fsOn)return; fsOn=false; const t=e.changedTouches[0], dx=t.clientX-fsx, dy=t.clientY-fsy;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3)ficView(ficV+(dx<0?1:-1)) },{passive:true});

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
  const lines=cart.map(it=>{const p=byId(it.id);return `• ${p.name} (${p.sub.split('·')[0].trim()}) · Talla ${it.size} · x${it.qty} — ${money(p.price*it.qty)}`});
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
    <div class="co__list">${cart.map(it=>{const p=byId(it.id);return `<div><span>${p.name} · ${it.size} · x${it.qty}</span><span>${money(p.price*it.qty)}</span></div>`}).join('')}<div><span>Total</span><span>${money(subtotal())}</span></div></div>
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
  [...new Set(PRODUCTS.map(p=>p.img))].forEach(s=>hold(img(s)));          // fotos de todas las prendas
  vidCtl.forEach(v=>{ if(v.first)hold(img(v.first)) });                     // primer cuadro de cada fondo
  const home=vidCtl.find(v=>v.slide===slides[0]);                           // la toma del inicio lista para verse
  if(home&&vidOk)hold(new Promise(r=>{ const t=performance.now(); (function chk(){ const dt=performance.now()-t;
    if(home.ready()||(locked&&dt>1500)||dt>4500)return r(); setTimeout(chk,150) })() }));
}
})();
