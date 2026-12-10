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
const NV3 = {f:19.5, b:81, s:1.04};         // colab: frente/lado/espalda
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
  /* ---- Criminal × Nueva Sangre ---- */
  ...[
    ['tinto','Tinto','#f0658a',NV3],['iolite','Iolite','#a187ff',NV3],['porcelain','Porcelain','#5fc9ff',NV3],
    ['santstone','Sandstone','#dcbd8c',NV3],['arctic','Arctic NSB','#3a74ff',{f:33,b:79,s:1.0}],
  ].map(([k,n,c,v])=>({
    id:'nsb-'+k, col:'nsb', name:n, sub:'Rashguard · Colab NSB', tag:'× NSB', price:P_NSB,
    img:`assets/nsb2/${k}.webp`, view:v, color:c, sizes:RASH,
    bullets:['Colaboración con Nueva Sangre','Parche NSB en la manga','Camuflaje digital '+n],
  })),
  /* ---- Post-entrenamiento ---- */
  ...[
    ['noche','Noche','#9a9aa2','Negra'],['sombra','Sombra','#74747d','Negra tonal'],
    ['hueso','Hueso','#e8e6e1','Blanca'],['fantasma','Fantasma','#cfcfd3','Blanca tonal'],
  ].map(([k,n,c,d])=>({
    id:'pe-'+k, col:'after', name:n, sub:'Oversize · '+d, tag:'OVERSIZE', price:P_TEE,
    img:`assets/post/${k}.jpg`, view:TV, color:c, sizes:TEE,
    bullets:['Corte oversize','Textura destruida en toda la prenda','Isologo al frente · CRIMINAL en la espalda'],
  })),
];

/* Estructura de la tienda: secciones → partes (cada parte = una colección con su propio tema) */
window.SECTIONS = [
  { id:'combat', name:'Combat', tag:'Combate', line:'Equipo para entrar a la jaula.',
    parts:[
      { id:'tactical', col:'tactical', kicker:'01 · CMLV1', title:'Tactical Series', line:'Ocho camuflajes. Una sola misión.', accent:'#e0202f', on:'#fff' },
      { id:'nsb', col:'nsb', kicker:'02 · Colaboración', title:'Criminal × Nueva Sangre', line:'Cinco sangres. Parche NSB en la manga.', accent:'#a187ff', on:'#0b0620' },
    ]},
  { id:'after', thumb:'pe-hueso', name:'After', tag:'Trabajo ligero', line:'Después del combate. Para el día a día.',
    parts:[
      { id:'after-p', col:'after', kicker:'Oversize', title:'Playeras', line:'Textura rota. Una sola marca.', accent:'#e8e6e1', on:'#000', solo:true },
    ]},
];

/* Ficha de cada pieza en «Archivos de combate» (estilo expediente).
   delito = texto de juego que aparece en la ficha; cámbialo libremente. */
window.FICHAS = {
  'tac-bloodline': {delito:'Traer la pelea en la sangre'},
  'tac-eclipse':   {delito:'Apagarle la luz al rival'},
  'tac-ghost':     {delito:'Escapar de la guardia sin dejar rastro'},
  'tac-recon':     {delito:'Espionaje en la esquina contraria'},
  'tac-predator':  {delito:'Acecho con premeditación, alevosía y ventaja'},
  'tac-storm':     {delito:'Lluvia de golpes sin previo aviso'},
  'tac-midnight':  {delito:'Operaciones encubiertas después de medianoche'},
  'tac-arctic':    {delito:'Dejar helado al rival en el primer cruce'},
  'nsb-tinto':     {delito:'Asociación delictuosa con Nueva Sangre'},
  'nsb-iolite':    {delito:'Portación de parche NSB en la manga'},
  'nsb-porcelain': {delito:'Aparentar fragilidad en zona de combate'},
  'nsb-santstone': {delito:'Desgastar al rival round tras round'},
  'nsb-arctic':    {delito:'Reincidencia a sangre fría'},
  'pe-noche':      {delito:'Entrenar fuera del horario permitido'},
  'pe-sombra':     {delito:'Seguir al rival como su sombra'},
  'pe-hueso':      {delito:'Entrenar hasta los huesos'},
  'pe-fantasma':   {delito:'Aparecerse en el gym a las 5 a. m.'},
};
