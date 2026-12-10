/* Videos de fondo por sección (ids de assets/video/cID.mp4). Se cambian desde el organizador.
   'ID'    → el clip se muestra 7.5 s y pasa al siguiente
   'ID:44' → se le recorta el 44 % del final (se muestra solo el 56 % inicial del clip)
   'ID:0'  → el clip completo, hasta su último cuadro */
window.VIDEOS = {
  inicio:   ['23193','45874','23929','px4438072','40256'],
  catalogo: ['40961:60.24','23263:0'],
  born:     ['23929'],
  club:     ['46343','45874','px5752382','40982'],
};

/* Exposición por clip: [ganancia, contraste, brillo final].
   Los clips muy oscuros se levantan para que se vean; sin entrada = filtro base del CSS. */
window.VFX = {
  '23193': [1.8, 1.15, .9],
  '23263': [1.4, 1.15, .9],
  '40961': [1.45, 1.15, .9],
  '45874': [3, 1.15, .9],
  '46343': [1.45, 1.15, .9],
  'px4438072': [2.6, 1.15, .9],
  'px5752382': [1.15, 1.15, .9],
  '40982': [1.15, 1.15, .9],
};
