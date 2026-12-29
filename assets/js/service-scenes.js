/**
 * Escenas de los servicios: un dibujo animado detrás de la lista, uno por opción.
 *
 * Van en el mismo orden que las filas .service-row de index.html. Aquí está el dibujo
 * (cuadro de 600 × 480) y en styles.css, bajo "Escenas de los servicios", el movimiento.
 * Clases: ln línea · ac línea naranja · fp relleno suave · fa relleno naranja
 *         draw se traza al abrir · pop aparece al abrir · --d retraso en segundos
 */
const d = seconds => `style="--d:${seconds}s"`;
const HEART = 'M0 14C-22 0-18-18-7-18-3-18 0-15 0-12 0-15 3-18 7-18 18-18 22 0 0 14z';
const person = (x, y, delay) => `<g transform="translate(${x} ${y})"><g class="sc-person" ${d(delay)}><circle cy="-14" r="13"/><path d="M-24 28c0-18 10-26 24-26s24 8 24 26z"/></g></g>`;
const heart = (x, y, delay, size) => `<g transform="translate(${x} ${y}) scale(${size})"><path class="fa sc-rise" ${d(delay)} d="${HEART}"/></g>`;

const BARS = [[96, 70], [172, 112], [248, 100], [324, 168], [400, 214], [476, 282]];
const CURVE = 'M118 318C160 292 172 262 194 262S248 282 270 272 320 206 346 200 392 172 422 150 470 104 512 62';
const PEN = 'M70 372C70 150 250 130 290 250S480 380 530 130';
const ROUTE = 'M40 420C140 430 110 300 205 312S290 230 392 220';

const SCENES = [
  // Estrategia: una ruta que llega al centro del blanco
  `<circle class="ln draw" cx="392" cy="220" r="176"/><circle class="ln draw" ${d(0.12)} cx="392" cy="220" r="118"/><circle class="fp pop" ${d(0.2)} cx="392" cy="220" r="62"/>
   <circle class="ac sc-ping" cx="392" cy="220" r="62"/><circle class="ac sc-ping" ${d(1.8)} cx="392" cy="220" r="62"/>
   <path class="ln dash" d="${ROUTE}"/><path class="ac sc-route" d="${ROUTE}"/>
   <circle class="fa pop" ${d(0.3)} cx="40" cy="420" r="11"/><circle class="fa pop" ${d(0.5)} cx="205" cy="312" r="9"/><circle class="fa pop sc-beat" ${d(0.7)} cx="392" cy="220" r="17"/>
   <path class="fa sc-walker" d="M16 0L-11-13V13z"/>`,
  // Redes: el perfil se llena de publicaciones y llegan reacciones
  `<rect class="ln fw draw" x="205" y="22" width="216" height="436" rx="34"/>
   <clipPath id="sc-screen"><rect x="221" y="62" width="184" height="356" rx="12"/></clipPath>
   <g clip-path="url(#sc-screen)"><g class="sc-feed">${[0, 1, 2, 3].map(i => `<g transform="translate(221 ${66 + i * 176})"><circle class="fa" cx="14" cy="12" r="10"/><rect class="fp" x="32" y="7" width="80" height="10" rx="5"/><rect class="fp" y="32" width="184" height="126" rx="14"/><path class="fw" d="${i % 2 ? 'M80 75l34 20-34 20z' : 'M34 138l36-46 26 30 18-20 36 36z'}"/></g>`).join('')}</g></g>
   <path class="ln draw" ${d(0.3)} d="M288 40h50"/>
   ${heart(474, 330, 0, 1.5)}${heart(528, 350, 1.3, 1)}${heart(500, 340, 2.6, 1.2)}${heart(456, 350, 3.5, 0.85)}
   <g class="pop" ${d(0.45)}><g class="sc-sway"><path class="fw ln" d="M64 120h92a18 18 0 0 1 18 18v36a18 18 0 0 1-18 18h-54l-24 22v-22H64a18 18 0 0 1-18-18v-36a18 18 0 0 1 18-18z"/><circle class="fa sc-type" cx="84" cy="156" r="7"/><circle class="fa sc-type" ${d(0.2)} cx="110" cy="156" r="7"/><circle class="fa sc-type" ${d(0.4)} cx="136" cy="156" r="7"/></g></g>`,
  // Producción: claqueta, grabación y línea de tiempo
  `<path class="ln draw" d="M70 96V50h46M484 50h46v46M530 352v46h-46M116 398H70v-46"/>
   <circle class="fa sc-rec" cx="498" cy="82" r="10"/>
   <rect class="ln fw draw" ${d(0.1)} x="160" y="178" width="280" height="172" rx="16"/>
   <path class="fp pop" ${d(0.3)} d="M160 178h280v34H160z"/>
   <g class="sc-clap"><path class="ln fw" d="M160 134h280v38H160z"/><path class="fa" d="M184 134h34l-20 38h-34zM256 134h34l-20 38h-34zM328 134h34l-20 38h-34zM400 134h34l-20 38h-34z"/></g>
   <path class="fa sc-beat" d="M278 240l62 38-62 38z"/>
   ${[[70, 92], [168, 130], [304, 74], [384, 146]].map(([x, w], i) => `<rect class="fp pop" ${d(0.35 + i * 0.1)} x="${x}" y="426" width="${w}" height="34" rx="8"/>`).join('')}
   <path class="ac sc-head" d="M70 414v58"/>`,
  // Diseño: una curva que se traza con sus tiradores, y formas que flotan
  `<path class="ln draw" ${d(0.1)} d="M70 372V172M290 250l-54-132M290 250l54 132M530 130l-34 158"/>
   ${[[70, 172], [236, 118], [344, 382], [496, 288]].map(([x, y], i) => `<circle class="fw ln pop" ${d(0.3 + i * 0.08)} cx="${x}" cy="${y}" r="8"/>`).join('')}
   <path class="ln dash" d="${PEN}"/><path class="ac sc-stroke" d="${PEN}"/>
   ${[[70, 372], [290, 250], [530, 130]].map(([x, y], i) => `<rect class="fa pop" ${d(0.2 + i * 0.12)} x="${x - 10}" y="${y - 10}" width="20" height="20" rx="3"/>`).join('')}
   <g class="sc-pen"><path class="fw ac" d="M0 0l10-34 24-20 22 22-20 24z"/><path class="ac" d="M0 0l21-21"/></g>
   <circle class="fp sc-sway" cx="430" cy="66" r="38"/><rect class="fp sc-turn" x="120" y="42" width="62" height="62" rx="12"/><path class="fp sc-sway" ${d(-2)} d="M168 440l40-70 40 70z"/>`,
  // Meta Ads: el mensaje sale y va llegando a la gente
  `<g class="sc-shout"><path class="ln fw draw" d="M66 206h52l112-66v200l-112-66H66a16 16 0 0 1-16-16v-36a16 16 0 0 1 16-16z"/><path class="ln draw" ${d(0.15)} d="M88 276l18 92h40l-18-88"/><path class="fa pop" ${d(0.3)} d="M230 208a32 32 0 0 1 0 64z"/></g>
   <path class="ac sc-wave" d="M284 188a74 74 0 0 1 0 104"/><path class="ac sc-wave" ${d(0.3)} d="M314 156a120 120 0 0 1 0 168"/><path class="ac sc-wave" ${d(0.6)} d="M344 124a166 166 0 0 1 0 232"/>
   ${person(452, 92, 0.9)}${person(536, 164, 1.2)}${person(450, 218, 1.1)}${person(544, 290, 1.5)}${person(456, 346, 1.3)}${person(536, 420, 1.8)}`,
  // Análisis: barras que crecen y una línea que sube
  `<path class="ln draw" d="M62 40v380h490"/><path class="ln dash" d="M62 326h490M62 232h490M62 138h490"/>
   ${BARS.map(([x, h], i) => `<rect class="${i === 5 ? 'fa' : 'fp'} sc-bar" ${d(i * 0.13)} x="${x}" y="${420 - h}" width="48" height="${h}" rx="8"/>`).join('')}
   <path class="ac sc-climb" d="${CURVE}"/>
   ${[[194, 262], [346, 200], [422, 150]].map(([x, y], i) => `<circle class="fw ac sc-dot" ${d(0.75 + i * 0.4)} cx="${x}" cy="${y}" r="8"/>`).join('')}
   <path class="fa sc-arrow" d="M20 0L-12-17V17z"/>`
];

/** Crea las escenas dentro de la lista y devuelve la función que muestra una (o ninguna, con -1). */
export function createServiceScenes(list) {
  const holder = document.createElement('div');
  holder.className = 'service-scenes';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = SCENES.map(scene => `<svg class="scene" viewBox="0 0 600 480" focusable="false">${scene}</svg>`).join('');
  // Con pathLength=1 todas las líneas se trazan con la misma regla.
  holder.querySelectorAll('.draw, .sc-route, .sc-stroke, .sc-climb').forEach(line => line.setAttribute('pathLength', '1'));
  holder.querySelectorAll('.sc-walker').forEach(node => { node.style.offsetPath = `path("${ROUTE}")`; });
  holder.querySelectorAll('.sc-pen').forEach(node => { node.style.offsetPath = `path("${PEN}")`; });
  holder.querySelectorAll('.sc-arrow').forEach(node => { node.style.offsetPath = `path("${CURVE}")`; });
  list.prepend(holder);
  // Fuera de pantalla no gasta nada.
  new IntersectionObserver(([entry]) => holder.classList.toggle('is-resting', !entry.isIntersecting)).observe(holder);
  const scenes = [...holder.children];
  return index => scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === index));
}
