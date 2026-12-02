/* ============================================================
   CRIMINAL — Bucal (próximamente). Modelo 3D procedural en three.js.
   Se carga solo cuando la sección está cerca de la pantalla.
   Arco dental barrido con perfil de canal (paredes + piso con huellas de dientes),
   negro laqueado con reflejos de estudio, aro octagonal y polvo en el aire.
   ============================================================ */
(()=>{
const cv=document.getElementById('bucalCv'), sec=document.getElementById('bucal');
if(!cv||!sec)return;
let started=false; if(window.__bucalNow){started=true;setTimeout(load,0)}
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting&&!started){started=true;o.disconnect();load()}},{rootMargin:'800px'}).observe(sec);
function load(){
  const s=document.createElement('script');
  s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  s.onload=()=>{try{init()}catch(e){console.warn('Bucal 3D:',e);sec.classList.add('nowebgl')}};
  s.onerror=()=>sec.classList.add('nowebgl');
  document.head.appendChild(s);
}

function init(){
const T=window.THREE, lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};

const renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.outputEncoding=T.sRGBEncoding;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=0;
renderer.setClearColor(0x000000,0);

const scene=new T.Scene();
scene.fog=new T.FogExp2(0x000000,.03);
const camera=new T.PerspectiveCamera(30,1,.1,100);

/* ---- entorno de estudio (reflejos) ---- */
{
  const pm=new T.PMREMGenerator(renderer), env=new T.Scene();
  env.add(new T.Mesh(new T.SphereGeometry(30,32,16),new T.MeshBasicMaterial({color:0x020203,side:T.BackSide})));
  const strip=(w,h,pos,col,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(k),side:T.DoubleSide}));m.position.set(...pos);m.lookAt(0,0,0);env.add(m)};
  strip(16,2.2,[0,11,3],0xffffff,9);       // softbox cenital
  strip(1.8,14,[-11,1,4],0xffffff,5);      // tira izquierda
  strip(1.8,14,[11,1,-4],0xdfe6ff,6);      // tira derecha, contraluz
  strip(12,1,[0,3,-12],0xffffff,3.5);      // contraluz trasero
  strip(14,1,[0,-4,11],0x9aa4c8,1.4);      // relleno frío
  scene.environment=pm.fromScene(env,.03).texture; pm.dispose();
}

/* ---- geometría del bucal ----
   Barrido de un perfil cerrado (pared labial alta con borde abocinado, canal con huellas de dientes,
   pared lingual baja) a lo largo de un arco; escotadura al centro del borde, como en el producto real. */
const A=2.2, B=3.3, PHI=1.5, U=320, TEETH=14, ZSHIFT=B*.5;
/* [r, y, k]  r: hacia afuera (labial +), k: cuánto marca la huella de los dientes */
const RAW=[
  [0,0,0],[.3,-.01,0],[.44,.03,0],
  [.5,.14,0],[.53,.45,0],[.55,.85,0],[.55,1.2,0],[.53,1.42,0],
  [.5,1.52,0],[.44,1.56,0],[.38,1.53,0],[.34,1.45,0],
  [.31,1.15,.2],[.28,.8,.5],[.25,.55,.8],[.19,.36,1],
  [.1,.28,1],[0,.26,1],[-.1,.28,1],[-.19,.35,1],
  [-.24,.55,.8],[-.27,.8,.5],[-.29,1.0,.2],[-.31,1.12,0],
  [-.35,1.2,0],[-.4,1.22,0],[-.45,1.18,0],[-.47,1.1,0],
  [-.5,.85,0],[-.52,.5,0],[-.5,.2,0],[-.42,.04,0],[-.28,-.01,0],
];
function chaikin(pts,n){for(let it=0;it<n;it++){const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25,a[2]*.75+b[2]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75,a[2]*.25+b[2]*.75])}pts=out}return pts}
const PROF=chaikin(RAW,2), P=PROF.length;
/* coordenada v de la textura = distancia acumulada sobre el perfil */
const cum=[0]; for(let j=1;j<P;j++)cum[j]=cum[j-1]+Math.hypot(PROF[j][0]-PROF[j-1][0],PROF[j][1]-PROF[j-1][1]);
cum.push(cum[P-1]+Math.hypot(PROF[0][0]-PROF[P-1][0],PROF[0][1]-PROF[P-1][1]));
const PLEN=cum[P], VV=cum.map(c=>c/PLEN);
let vA=1,vB=0; PROF.forEach((p,j)=>{if(p[0]>.45&&p[1]>.12&&p[1]<1.5){vA=Math.min(vA,VV[j]);vB=Math.max(vB,VV[j])}});

/* arco dental: superelipse (frente más plano, esquinas más cerradas), muestreado por longitud de arco */
const NSUP=2.4, DN=2400, DX=[], DZ=[], DC=[0];
for(let k=0;k<=DN;k++){
  const phi=lerp(-PHI,PHI,k/DN), sn=Math.sin(phi), cs=Math.cos(phi);
  DX.push(A*Math.sign(sn)*Math.pow(Math.abs(sn),2/NSUP)); DZ.push(B*Math.sign(cs)*Math.pow(Math.abs(cs),2/NSUP)-ZSHIFT);
  if(k)DC.push(DC[k-1]+Math.hypot(DX[k]-DX[k-1],DZ[k]-DZ[k-1]));
}
function frame(u){
  const t=u*DC[DN]; let lo=0,hi=DN; while(hi-lo>1){const m=(lo+hi)>>1; if(DC[m]<=t)lo=m; else hi=m}
  const f=(t-DC[lo])/((DC[hi]-DC[lo])||1), cx=lerp(DX[lo],DX[hi],f), cz=lerp(DZ[lo],DZ[hi],f);
  const k0=Math.max(0,lo-10), k1=Math.min(DN,hi+10); let tx=DX[k1]-DX[k0], tz=DZ[k1]-DZ[k0]; const l=Math.hypot(tx,tz); tx/=l; tz/=l;
  const nx=-tz, nz=tx, e=Math.abs(u*2-1), taper=lerp(.58,1,ss(1,.7,e)), phi=lerp(-PHI,PHI,u);
  return {phi,cx,cz,nx,nz,taper,nf:Math.exp(-Math.pow(e/.15,2)),wf:1+.14*e};
}
function ptAt(F,p){
  const ridge=Math.pow(.5+.5*Math.cos(F.phi/PHI*Math.PI*TEETH),1.6);
  let r=p[0], y=p[1];
  if(p[2]){r+=Math.sign(r)*p[2]*.04*ridge; y-=p[2]*.075*ridge*(Math.abs(p[0])<.15?1:.2)}
  if(p[0]>.1&&y>.95)y-=.3*F.nf*Math.min(1,(y-.95)/.5);       // escotadura central
  r*=F.taper*F.wf; y*=F.taper;
  return [F.cx+F.nx*r, y, F.cz+F.nz*r];
}
let ARC=0; {let px=null,pz=null; for(let i=0;i<=U;i++){const F=frame(i/U); if(px!==null)ARC+=Math.hypot(F.cx-px,F.cz-pz); px=F.cx;pz=F.cz}}
function buildGuard(){
  const C=P+1, pos=new Float32Array((U+1)*C*3), uv=new Float32Array((U+1)*C*2), idx=[];
  for(let i=0;i<=U;i++){const F=frame(i/U);for(let j=0;j<C;j++){const q=ptAt(F,PROF[j%P]);pos.set(q,(i*C+j)*3);uv[(i*C+j)*2]=i/U;uv[(i*C+j)*2+1]=VV[j]}}
  for(let i=0;i<U;i++)for(let j=0;j<P;j++){const a=i*C+j,b=a+1,c=(i+1)*C+j,d=c+1; idx.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('uv',new T.BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  const k=Math.floor(U/2)*C; if(g.attributes.normal.getY(k)>0){for(let t=0;t<idx.length;t+=3){const x=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=x} g.setIndex(idx); g.computeVertexNormals()}
  return g;
}
function buildCap(i){
  const F=frame(i/U), v3=PROF.map(p=>ptAt(F,p));
  const flat=PROF.map(p=>new T.Vector2(p[0],p[1]));
  const tris=T.ShapeUtils.triangulateShape(flat,[]), pos=[]; v3.forEach(v=>pos.push(...v));
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  let id=tris.flat(); g.setIndex(id); g.computeVertexNormals();
  const F2=frame(i===0?1/U:(U-1)/U), out=new T.Vector3(F.cx-F2.cx,0,F.cz-F2.cz).normalize();
  const n=new T.Vector3(g.attributes.normal.getX(0),g.attributes.normal.getY(0),g.attributes.normal.getZ(0));
  if(n.dot(out)<0){for(let t=0;t<id.length;t+=3){const x=id[t+1];id[t+1]=id[t+2];id[t+2]=x} g.setIndex(id); g.computeVertexNormals()}
  return g;
}

/* textura: negro laqueado con pinceladas grises en diagonal a los lados y el isologo al centro */
function makeTexture(){
  const S=2048, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d');
  x.fillStyle='#050506'; x.fillRect(0,0,S,S);
  const y0=(1-vB)*S, bh=(vB-vA)*S, pxU=S/ARC, pxV=S/PLEN;
  let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  x.save(); x.beginPath(); x.rect(0,y0,S,bh); x.clip();
  // manchas suaves en las zonas laterales
  for(let n=0;n<46;n++){
    const side=rnd()<.5?-1:1, u=.5+side*(.13+rnd()*.3), px=u*S, py=y0+rnd()*bh, r=80+rnd()*190;
    const g=x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,`rgba(160,162,170,${.07+rnd()*.17})`); g.addColorStop(1,'rgba(170,172,180,0)');
    x.fillStyle=g; x.fillRect(px-r,py-r,2*r,2*r);
  }
  // pinceladas diagonales
  for(let n=0;n<1000;n++){
    const u=rnd(), d=Math.abs(u-.5), w=ss(.07,.2,d)*(1-.45*ss(.38,.5,d));
    if(rnd()>w*.97+.03)continue;
    const px=u*S, py=y0+rnd()*bh, len=30+rnd()*240, th=.8+rnd()*4.2, a=(.04+rnd()*.34)*(.25+.75*w);
    x.save(); x.translate(px,py); x.rotate(-1.02+(rnd()-.5)*.3); x.fillStyle=`rgba(200,202,208,${a})`; x.fillRect(-len/2,-th/2,len,th); x.restore();
  }
  // salpicaduras
  for(let n=0;n<2600;n++){const u=rnd(), d=Math.abs(u-.5); if(rnd()>ss(.08,.22,d))continue; x.fillStyle=`rgba(190,192,200,${.08+rnd()*.35})`; x.fillRect(u*S,y0+rnd()*bh,.8+rnd()*2.4,.8+rnd()*2.4)}
  x.restore();
  const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=8;
  /* el isologo, al centro del frente: placa que brilla suave (emisiva) sobre el negro */
  const c2=document.createElement('canvas'); c2.width=c2.height=S; const x2=c2.getContext('2d'); x2.fillStyle='#000'; x2.fillRect(0,0,S,S);
  const te=new T.CanvasTexture(c2); te.encoding=T.sRGBEncoding; te.anisotropy=8;
  const im=new Image(); im.onload=()=>{
    const hu=.86, ph=hu*pxV, pw=hu*(im.width/im.height)*pxU, lx=.5*S-pw/2, ly=y0+bh*.52-ph/2;
    x.globalAlpha=.55; x.drawImage(im,lx,ly,pw,ph); x.globalAlpha=1; t.needsUpdate=true;
    x2.drawImage(im,lx,ly,pw,ph); te.needsUpdate=true;
  };
  im.src='assets/logo/claws.png';
  return {map:t,emi:te};
}
const TX=makeTexture();
const matBody=new T.MeshPhysicalMaterial({map:TX.map,emissiveMap:TX.emi,emissive:0xe8e8ee,emissiveIntensity:.5,color:0x242426,metalness:.1,roughness:.3,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1});
const matCap=new T.MeshPhysicalMaterial({color:0x020203,metalness:.1,roughness:.3,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.9});
const guard=new T.Group();
guard.add(new T.Mesh(buildGuard(),matBody),new T.Mesh(buildCap(0),matCap),new T.Mesh(buildCap(U),matCap));

const rig=new T.Group(); rig.add(guard); scene.add(rig);
guard.position.set(0,-.75,.2); guard.rotation.x=.34;

/* ---- escenario: aro octagonal, brillo en el piso, polvo ---- */
const FLOOR=-1.3;
const oct1=new T.LineSegments(new T.EdgesGeometry(new T.CylinderGeometry(4.6,4.6,.02,8)),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.26}));
const oct2=new T.LineSegments(new T.EdgesGeometry(new T.CylinderGeometry(6.2,6.2,.02,8)),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.1}));
oct1.position.y=oct2.position.y=FLOOR; scene.add(oct1,oct2);
{
  const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d');
  const g=x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,.34)'); g.addColorStop(.45,'rgba(255,255,255,.07)'); g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g; x.fillRect(0,0,256,256);
  const glow=new T.Mesh(new T.PlaneGeometry(13,13),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  glow.rotation.x=-Math.PI/2; glow.position.y=FLOOR-.01; scene.add(glow);
}
const dustN=320, dp=new Float32Array(dustN*3);
for(let i=0;i<dustN;i++){dp[i*3]=(Math.random()-.5)*20;dp[i*3+1]=(Math.random()-.3)*10;dp[i*3+2]=(Math.random()-.5)*20}
const dg=new T.BufferGeometry(); dg.setAttribute('position',new T.BufferAttribute(dp,3));
const dust=new T.Points(dg,new T.PointsMaterial({size:.04,color:0xffffff,transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
scene.add(dust);

/* ---- luces: poco relleno, mucho contraluz (silueta, como un personaje sin desbloquear) ---- */
const key=new T.SpotLight(0xffffff,.55,0,.5,1,1); key.position.set(-4,9,6); key.target.position.set(0,0,0); scene.add(key,key.target);
const rim=new T.PointLight(0xffffff,5,34); rim.position.set(6,2.5,-6); scene.add(rim);
const rim2=new T.PointLight(0xdfe6ff,4,34); rim2.position.set(-6,2,-5); scene.add(rim2);
const fill=new T.DirectionalLight(0x9aa4c8,.04); fill.position.set(-6,1,4); scene.add(fill);

/* ---- tamaño ---- */
function resize(){
  const w=cv.clientWidth||1,h=cv.clientHeight||1; renderer.setSize(w,h,false);
  camera.aspect=w/h; const need=7.4/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.aspect);
  camBase.set(0,1.7,Math.max(11,need)); camera.updateProjectionMatrix();
}
const camBase=new T.Vector3(); addEventListener('resize',resize); resize();

/* ---- interacción ---- */
let drag=false,lx=0,vel=0,spin=0,px=0,py=0,visible=false,t0=window.__bucalNow?performance.now():0;
cv.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;vel=0;cv.setPointerCapture(e.pointerId);cv.classList.add('grab')});
cv.addEventListener('pointermove',e=>{
  const r=cv.getBoundingClientRect(); px=((e.clientX-r.left)/r.width-.5)*2; py=((e.clientY-r.top)/r.height-.5)*2;
  if(drag){const dx=e.clientX-lx;lx=e.clientX;vel=dx*.011;spin+=vel}
});
const up=()=>{drag=false;cv.classList.remove('grab')}; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible&&!t0)t0=performance.now()}).observe(cv);

/* ---- bucle ---- */
let last=performance.now();
(function loop(now){
  requestAnimationFrame(loop);
  if(!(visible||window.__bucalNow)||document.hidden){last=now;return}
  const dt=Math.min(.05,(now-last)/1000); last=now; const t=now/1000;
  renderer.toneMappingExposure=1.05*ss(0,1,(now-t0)/2400);          // emerge de la oscuridad
  if(!drag&&!cv.__hold){vel*=.94;spin+=vel+dt*.34}                              // giro lento constante + inercia
  const r=sec.getBoundingClientRect(), prog=clamp(-r.top/innerHeight,-1,1);
  rig.rotation.y=spin+prog*1.4;
  guard.position.y=-.75+Math.sin(t*.9)*.07;
  guard.rotation.x=(cv.__tilt!==undefined?cv.__tilt:.34)+Math.sin(t*.6)*.03*(cv.__hold?0:1);
  guard.rotation.z=Math.sin(t*.45)*.03;
  oct1.rotation.y=t*.14; oct2.rotation.y=-t*.08;
  dust.rotation.y=t*.012; dust.position.y=Math.sin(t*.2)*.15;
  rim.position.x=6*Math.cos(t*.25); rim.position.z=-6*Math.sin(t*.25)-1; rim2.position.x=-6*Math.cos(t*.2); rim2.position.z=-5*Math.sin(t*.2)-1;
  camera.position.set(camBase.x+px*.7,camBase.y-py*.4,camBase.z); camera.lookAt(0,camera.aspect<.9?-1.25:-.62,0);
  renderer.render(scene,camera);
})(performance.now());
cv.__ctl=(sp,tilt)=>{cv.__hold=true;spin=sp;if(tilt!==undefined)cv.__tilt=tilt};
sec.classList.add('ready');
}
})();
