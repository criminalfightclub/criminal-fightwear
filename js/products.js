/* ============================================================
   CRIMINAL — catálogo y configuración de la tienda
   Todo lo que se edita vive aquí. Nada de esto es final:
   ⚠ PRECIOS, ENVÍO GRATIS Y WHATSAPP SON DE EJEMPLO — ponlos reales.
   ============================================================ */
window.SHOP = {
  currency: 'MXN',
  freeShipFrom: 1500,            // monto para envío gratis (barra del carrito). 0 = ocultar barra
  whatsapp: '',                  // 52 + 10 dígitos, ej. '5215512345678'. Vacío = muestra el pedido para copiar
  instagram: 'criminalfightclub', // usuario de Instagram (sin @), confirmado por el dueño
  announce: 'Envíos a todo México · Pago seguro',
  trust: [
    ['Envíos a todo México', 'truck'],
    ['Pago seguro', 'lock'],
    ['Cambio de talla', 'swap'],
    ['Atención por WhatsApp', 'chat'],
  ],
};

const RASH = ['S','M','L'];
const TEE  = ['S','M','L'];
const P_RASH = 799, P_NSB = 799, P_TEE = 899;       // precios en MXN

/* view: f = centro (en % del ancho de la imagen) de la vista frontal, b = de la vista trasera, s = escala */
const RV  = {f:25.5, b:76, s:1.04};         // rashguard frente/espalda
const NV3 = {f:19.8, b:79.8, s:1.03};       // colab: frente/lado/espalda (imágenes de assets/nsb3)
const TV  = {f:26, b:73, s:1.0};            // playeras

window.PRODUCTS = [
  /* ---- Tactical Series CMLV1 ---- */
  ...[
    ['bloodline','Bloodline','#e0202f'],['eclipse','Eclipse','#8a63d2'],['ghost','Ghost','#8da0b3'],['recon','Recon','#9aa84a'],
    ['predator','Predator','#52a447'],['storm','Storm','#4f8ac7'],['midnight','Midnight','#2f58de'],['arctic','Arctic','#d9d9d9'],
  ].map(([k,n,c],i)=>({
    id:'tac-'+k, col:'tactical', name:n, sub:'Rashguard manga larga', tag:'CMLV1˜0'+(i+1), price:P_RASH,
    img:`assets/tac/${k}.webp`, view:RV, color:c, sizes:RASH,
    bullets:['Camuflaje digital '+n,'Corte raglán manga larga','Frente CRIMINAL · espalda con texto vertical'],
  })),
  /* ---- Criminal × Nueva Sangre (renovada el 10 dic 2026: vetas tipo mármol) ---- */
  ...[
    ['arctic','Arctic','#d9d9db','blanco'],['cobalt','Cobalt','#3f66e0','azul cobalto'],['sandstone','Sandstone','#cba47a','arena'],
    ['sangre','Sangre','#dc2f45','rojo'],['vesper','Vesper','#9b5de5','violeta'],
  ].map(([k,n,c,t])=>({
    id:'nsb-'+k, col:'nsb', name:n, sub:'Rashguard Nueva Sangre · Colab NSB', tag:'× NSB', price:P_NSB,
    img:`assets/nsb3/${k}.webp`, view:NV3, color:c, sizes:RASH,
    bullets:['Colaboración con Nueva Sangre','Vetas tipo mármol en '+t,'NSB en la manga · NUEVA SANGRE en la espalda'],
  })),
  /* ---- Post-entrenamiento (Workout) ----
     Con opción (Reverse, 10 dic 2026; Te calmas y Te calmo, 11 dic 2026): en el carrusel va una sola versión de cada diseño.
     La otra no ocupa lugar propio: se elige en el panel de compra (fila «Logo» o «Color») y cambia la foto.
     Esa versión lleva `of` = su pieza. catBack: en el catálogo completo se ve primero la espalda, donde va el diseño;
     el frente, al pasar o voltear. */
  ...(()=>{
    const tee=(k,n,c,d)=>({id:'pe-'+k, col:'after', name:n, sub:'Oversize · '+d, tag:'OVERSIZE', price:P_TEE,
      img:`assets/post/${k}.jpg`, view:TV, color:c, sizes:TEE,
      bullets:['Corte oversize','Textura destruida en toda la prenda','Isologo al frente · CRIMINAL en la espalda']});
    /* Reverse: la otra versión es el mismo color con logo tonal */
    const reverse=([k,n,c,d,logo])=>{
      const p=tee(k,n,c,d);
      Object.assign(p,{tag:'OVERSIZE · '+d.toUpperCase(), opt:logo, catBack:true,
        bullets:['Corte oversize · textura destruida','Carta REVERSE en la espalda','Logo '+logo.toLowerCase()+' o tonal']});
      const t={...p, id:p.id+'-tonal', of:p.id, sub:p.sub+' tonal', tag:p.tag+' TONAL', opt:'Tonal', img:`assets/post/${k}-tonal.jpg`};
      p.alt=[t.id];
      return [p,t];
    };
    /* Te calmas y Te calmo: la otra versión es el mismo diseño en el color opuesto (fila «Color») */
    const calma=([k,n,c,d,k2,d2,arte])=>{
      const p=tee(k,n,c,d);
      Object.assign(p,{tag:'OVERSIZE · '+d.toUpperCase(), opt:d, optL:'Color', catBack:true,
        bullets:['Corte oversize · textura destruida',arte+' en la espalda','Logo CRIMINAL al frente · isologo atrás']});
      const t={...p, id:'pe-'+k2, of:p.id, sub:'Oversize · '+d2, tag:'OVERSIZE · '+d2.toUpperCase(), opt:d2, img:`assets/post/${k2}.jpg`};
      p.alt=[t.id];
      return [p,t];
    };
    return [
      ...[['noche','Noche','#9a9aa2','Negra'],['sombra','Sombra','#74747d','Negra tonal']].map(a=>tee(...a)),
      ...[['reverse-negra','Reverse','#c41a20','Negra','Blanco'],['reverse-blanca','Reverse','#c41a20','Blanca','Negro']].flatMap(reverse),
      ...[['tecalmas-negra','Te calmas','#c4286a','Negra','tecalmas-blanca','Blanca','Luchador realista'],
          ['tecalmo-blanca','Te calmo','#e23a78','Blanca','tecalmo-negra','Negra','Luchador de caricatura']].flatMap(calma),
      ...[['hueso','Hueso','#e8e6e1','Blanca'],['fantasma','Fantasma','#cfcfd3','Blanca tonal']].map(a=>tee(...a)),
    ];
  })(),
];

/* Estructura de la tienda: secciones → partes (cada parte = una colección con su propio tema) */
window.SECTIONS = [
  { id:'combat', name:'Combat', tag:'Combate', line:'Equipo para entrar a la jaula.',
    parts:[
      { id:'tactical', col:'tactical', kicker:'01 · CMLV1', title:'Tactical Series', line:'Ocho camuflajes. Una sola misión.', accent:'#e0202f', on:'#fff' },
      { id:'nsb', col:'nsb', kicker:'02 · Colaboración', title:'Criminal × Nueva Sangre', line:'Cinco sangres. NSB en la manga.', accent:'#9b5de5', on:'#0b0620' },
    ]},
  { id:'after', thumb:'pe-hueso', name:'After', tag:'Trabajo ligero', line:'Después del combate. Para el día a día.',
    parts:[
      { id:'after-p', col:'after', kicker:'Oversize', title:'Playeras', line:'Textura rota. Una sola marca.', accent:'#e8e6e1', on:'#000', solo:true },
    ]},
];
