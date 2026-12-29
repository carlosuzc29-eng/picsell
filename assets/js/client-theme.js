/**
 * Tema de cada página de cliente (proyectos/detalle.html?slug=<cliente>).
 *
 * Se carga en <head>, antes de los estilos, para que la página nazca con sus colores.
 * Los colores están en styles.css (.theme--<cliente>); aquí, los dibujos que flotan en el
 * fondo. constellation.js los pinta y forma con sus partículas el primero de cada lista.
 *
 * Cada dibujo es [cuerpo, trazos]: rutas SVG en un cuadro de 64 × 64. El cuerpo lleva además
 * un relleno muy tenue. Deben ser cuatro por cliente.
 */
(() => {
  'use strict';

  const DRAWINGS = {
    'burger-house': [
      ['M10 28C10 16 20 10 32 10s22 6 22 18zM10 48h44v2a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z', 'M8 34c4 0 4 4 8 4s4-4 8-4 4 4 8 4 4-4 8-4 4 4 8 4 4-4 8-4M11 43h42M23 20l2-1.500M32 16l2 1M41 20l1.500 1.500'] /* hamburguesa */,
      ['M16 30l4 26h24l4-26c-5 5-27 5-32 0z', 'M19 31V14h6v19M25 14v-5h6v25M31 14h6v20M37 14v-3h6v21M43 18h4v12'] /* papas */,
      ['M18 20h28l-4 36H22z', 'M14 20h36M33 20l3-12h8M20 35h24'] /* refresco */,
      ['M26 24h12l4 8v20a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V32z', 'M29 24l3-14 3 14M22 37h20M22 48h20'] /* salsa */
    ],
    'la-guajira-food': [
      ['M6 40C8 24 20 16 34 16s24 10 24 24c0 3-2 5-5 5H11c-3 0-5-2-5-5z', 'M10 45c2 6 6 6 8 1 2 8 7 8 9 0 3 6 7 6 9 0 2 7 7 7 9 0 2 4 6 4 8-1M19 31l4-3M31 24l5 1M42 33l4 2M28 37l4-1'] /* cachapa */,
      ['M32 6c8 6 11 16 10 28L32 52 22 34C21 22 24 12 32 6z', 'M25 17h14M22.500 25h19M22 33h20M27.500 11v32M32 6v45M36.500 11v32M32 58C20 54 10 42 11 28c9 4 17 14 21 30 4-16 12-26 21-30 1 14-9 26-21 30z'] /* maíz */,
      ['M13 43L43 13a5.600 5.600 0 0 1 8 8L21 51a5.600 5.600 0 0 1-8-8z', 'M19 37l8 8M26 30l8 8M33 23l8 8M40 16l8 8'] /* tequeño */,
      ['M14 22h36l-3 34H17z', 'M24 29v-9a8 8 0 0 1 16 0v9'] /* bolsa */
    ],
    'moffyns': [
      ['M12 24h34v14a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14z', 'M46 28h4a6 6 0 0 1 0 12h-4M10 57h38M22 17c-3-4 3-5 0-9M30 17c-3-4 3-5 0-9M38 17c-3-4 3-5 0-9'] /* café */,
      ['M17 47C6 36 14 14 32 11s26 16 16 29-22 17-31 7z', 'M18 47c14-3 6-20 28-31'] /* grano */,
      ['M8 40c0-14 10-20 24-20s24 6 24 20c0 6-4 10-8 10H16c-4 0-8-4-8-10z', 'M19 25l5 10M30 21l6 12M42 22l5 11'] /* pan */,
      ['M8 34L42 18c9 2 14 7 14 16v18H8z', 'M8 34h48M8 43h48M40 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z'] /* torta */
    ],
    'milkarf': [
      ['M18 18c4-6 24-6 28 0 4 8 3 16 0 24-3 8-7 12-14 12s-11-4-14-12c-3-8-4-16 0-24z', 'M18 18c-9-4-13 5-11 17 1 5 7 5 9 0M46 18c9-4 13 5 11 17-1 5-7 5-9 0M25 29v3M39 29v3M28 39h8l-4 4zM32 43v4'] /* perro */,
      ['M32 32c8 0 14 8 14 14 0 5-4 7-7 7-3 0-4-1-7-1s-4 1-7 1c-3 0-7-2-7-7 0-6 6-14 14-14z', 'M9 27a5 6.500 0 1 0 10 0a5 6.500 0 1 0-10 0zM20 16a5 7 0 1 0 10 0a5 7 0 1 0-10 0zM34 16a5 7 0 1 0 10 0a5 7 0 1 0-10 0zM45 27a5 6.500 0 1 0 10 0a5 6.500 0 1 0-10 0z'] /* huella */,
      ['M20 27h24c-3-9 8-13 10-5 8 1 8 19 0 20-2 8-13 4-10-5H20c3 9-8 13-10 5-8-1-8-19 0-20 2-8 13-4 10 5z', ''] /* hueso */,
      ['M13 34h38l6 20H7z', 'M15 34c3-10 9-7 12-12 4-4 9-2 11 2 5-1 9 4 11 10M25 45h14'] /* plato */
    ],
    'impreco': [
      ['M32 8l22 11v26L32 56 10 45V19z', 'M10 19l22 11 22-11M32 30v26M21 13.500l22 11v8'] /* caja */,
      ['M14 22h36l-3 34H17z', 'M24 29v-9a8 8 0 0 1 16 0v9'] /* bolsa */,
      ['M18 10h28v6l4 34a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6l4-34z', 'M18 16h28M24 29h16v13H24z'] /* empaque */,
      ['M12 28h40l4 27H8z', 'M12 28l6-10h28l6 10M25 18c0-9 14-9 14 0M26 41h12'] /* lonchera */
    ],
    'paolafisiofit': [
      ['M27 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0z', 'M9 15l17 10 1 15-8 17M55 15L38 25l-1 15 8 17M26 25h12M27 40h10'] /* estiramiento */,
      ['M12 18h8v28h-8zM44 18h8v28h-8z', 'M20 28h24M20 36h24M12 25H6v14h6M52 25h6v14h-6'] /* mancuerna */,
      ['M32 54C14 42 8 33 8 24c0-14 18-18 24-5 6-13 24-9 24 5 0 9-6 18-24 30z', 'M13 32h10l4-9 7 17 5-10 3 2h9'] /* pulso */,
      ['M22 27c-11 6-12 29 0 29h20c12 0 11-23 0-29z', 'M22 27l-3-9c-1-5 3-8 7-8h12c4 0 8 3 7 8l-3 9'] /* pesa rusa */
    ],
    'will-auto-service': [
      ['M6 44v-9l8-5 7-11h20l9 11 8 3v11z', 'M14 30h36M32 19v11M11.5 45a5.5 5.5 0 1 0 11.0 0a5.5 5.5 0 1 0 -11.0 0zM41.5 45a5.5 5.5 0 1 0 11.0 0a5.5 5.5 0 1 0 -11.0 0z'] /* carro */,
      ['M44 8c-8 0-14 8-11 16L10 47c-5 5 2 12 7 7l23-23c8 3 16-3 16-11l-8 6-8-2-2-8z', ''] /* llave */,
      ['M51.3 26.7L57.6 27.6L57.6 36.4L51.3 37.3L49.4 41.9L53.2 47.0L47.0 53.2L41.9 49.4L37.3 51.3L36.4 57.6L27.6 57.6L26.7 51.3L22.1 49.4L17.0 53.2L10.8 47.0L14.6 41.9L12.7 37.3L6.4 36.4L6.4 27.6L12.7 26.7L14.6 22.1L10.8 17.0L17.0 10.8L22.1 14.6L26.7 12.7L27.6 6.4L36.4 6.4L37.3 12.7L41.9 14.6L47.0 10.8L53.2 17.0L49.4 22.1z', 'M24 32a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z'] /* engranaje */,
      ['M7 32a25 25 0 1 0 50 0a25 25 0 1 0 -50 0z', 'M16 32a16 16 0 1 0 32 0a16 16 0 1 0 -32 0zM27 32a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM32.0 27.0L32.0 16.0M36.8 30.5L47.2 27.1M34.9 36.0L41.4 44.9M29.1 36.0L22.6 44.9M27.2 30.5L16.8 27.1'] /* rueda */
    ]
  };

  const slug = (new URLSearchParams(window.location.search).get('slug') || '').trim().toLowerCase();
  if (!Object.hasOwn(DRAWINGS, slug)) return;
  document.documentElement.classList.add(`theme--${slug}`);
  window.PICSELL_DRAWINGS = DRAWINGS[slug];
})();
