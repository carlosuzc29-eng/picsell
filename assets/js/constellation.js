/**
 * Constelación Picsell: un único lienzo WebGL detrás de toda la página.
 *
 * La partícula es un píxel: el de la pantalla y el que se instala en una web para medir
 * anuncios. Los sueltos se conectan entre sí y con el cursor, que es la visita que registran.
 *
 * Miles de píxeles forman una figura dentro de cada elemento
 *   <div class="stage" data-shape="brain"></div>
 * y viajan de una a otra con el scroll. El significado sigue al texto:
 * clientes (halo) → método (wave) → estudio (rings) → acción (marca).
 *
 * Atributos de cada .stage:
 *   data-shape   figura (ver SHAPES)
 *   data-alpha   intensidad, 0–1 (por defecto 1)
 *   data-alpha-small  intensidad en móvil, si debe ser otra
 *   data-size    escala dentro del elemento (por defecto 1)
 *   data-fit     "width" o "height" para medir solo por ese lado
 *   data-veil    cuánto se ve la mitad izquierda, 0–1, si hay texto encima (solo en pantallas anchas)
 *   data-tint    color #rrggbb que tiñe parte de la figura (cliente activo)
 *   data-focus   grupo resaltado (paso del método, servicio abierto…)
 *
 * En la página de un cliente (client-theme.js) flotan además sus dibujos, y la figura
 * `drawing` forma el principal.
 *
 * Las figuras de los servicios (SCENES) tienen además movimiento propio. Si cambia el
 * data-shape de un .stage a la vista, las partículas viajan ahí mismo a la figura nueva;
 * data-shapes (separadas por espacios) prepara de antemano las que podrían pedirse.
 *
 * No depende de librerías. Se detiene cuando la pestaña no está visible, baja
 * la densidad si el equipo no llega a 60 fps y, con "reducir movimiento",
 * dibuja las figuras quietas.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const stages = [...document.querySelectorAll('.stage[data-shape]')];
  const canvas = document.createElement('canvas');
  canvas.className = 'constellation';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) {
    root.classList.add('no-webgl');
    return;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const small = window.matchMedia('(max-width: 860px)').matches;
  const COUNT = small ? 2600 : 6400;
  // En la página de un cliente flotan sus dibujos (client-theme.js) y casi no hay píxeles sueltos.
  const drawings = window.PICSELL_DRAWINGS || null;
  const DRIFTERS = small ? 12 : 24;
  const AMBIENT = drawings ? (small ? 10 : 24) : (small ? 34 : 84);
  const GROUPS = 6;

  /* ---------------------------------------------------------------- Azar */

  // Generador con semilla: la figura es siempre la misma en cada visita.
  let state = 20260716;
  const rnd = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (a, b) => a + (b - a) * rnd();
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => { const x = clamp(t); return x * x * (3 - 2 * x); };
  const { PI, sin, cos, sqrt, hypot, abs } = Math;
  const TAU = PI * 2;

  const onSphere = () => {
    const z = between(-1, 1);
    const a = rnd() * TAU;
    const r = sqrt(1 - z * z);
    return [r * cos(a), r * sin(a), z];
  };

  /* ------------------------------------------------------------- Figuras */
  // Cada figura devuelve [x, y, z, grupo] en un cubo de -1 a 1; y hacia arriba.

  let inked = null;
  const trace = (pen, [body, strokes, shades = []], width, fill) => {
    const shape = new Path2D(body);
    pen.fillStyle = `rgba(255, 255, 255, ${fill})`;
    pen.fill(shape);
    shades.forEach(([area, strength]) => {
      pen.fillStyle = `rgba(255, 255, 255, ${strength})`;
      pen.fill(new Path2D(area));
    });
    pen.strokeStyle = '#fff';
    pen.lineWidth = width;
    pen.lineJoin = pen.lineCap = 'round';
    pen.stroke(shape);
    if (strokes) pen.stroke(new Path2D(strokes));
  };

  const SHAPES = {
    /** Halo: tres órbitas inclinadas que rodean las piezas de la portada. */
    halo() {
      const k = Math.floor(rnd() * 3);
      const a = rnd() * TAU;
      const spread = Math.pow(rnd(), 2.2) * (rnd() < 0.5 ? -1 : 1);
      const r = 0.98 + k * 0.1 + spread * 0.13;
      const lean = [1.0, -0.92, 0.72][k];
      const x = cos(a) * r;
      const y = sin(a) * r;
      return [x, y * cos(lean) + spread * 0.05, y * sin(lean) + spread * 0.12, -1];
    },

    /** Cerebro de perfil: corteza con pliegues, lóbulo temporal, cerebelo y tallo. */
    brain() {
      const pick = rnd();
      if (pick < 0.02) { // tallo
        const t = rnd();
        const a = rnd() * TAU;
        const r = lerp(0.1, 0.06, t);
        return [lerp(-0.2, -0.31, t) + cos(a) * r, lerp(-0.4, -0.76, t), sin(a) * r, -1];
      }
      if (pick < 0.11) { // cerebelo, con estrías horizontales
        for (;;) {
          const [x, y, z] = onSphere();
          if (sin(y * 21) < -0.1) continue;
          return [-0.56 + x * 0.32, -0.45 + y * 0.21, z * 0.42, -1];
        }
      }
      if (pick < 0.23) { // lóbulo temporal
        const side = rnd() < 0.5 ? -1 : 1;
        for (;;) {
          const [x, y, z] = onSphere();
          if (sin(x * 6 + sin(y * 7) * 1.5) < -0.25) continue;
          return [0.16 + x * 0.5, -0.31 + y * 0.2 + x * 0.07, side * (0.36 + z * 0.2), -1];
        }
      }
      for (;;) { // corteza
        const [x, y, z] = onSphere();
        // Circunvoluciones: cordones sinuosos separados por surcos vacíos.
        const bend = 2.3 * sin(3.4 * y + 1.8 * x) + 1.7 * sin(5.3 * x - 3.1 * y + 1.2 * z);
        const fold = sin(12.5 * x - 4 * y + bend);
        if (fold < 0.05 && rnd() > 0.1) continue;
        if (abs(z) < 0.05) continue; // cisura entre hemisferios
        if (rnd() > 0.12 + 0.88 * abs(z)) continue; // más densidad en la cara visible
        const swell = 1 + 0.04 * fold;
        const low = y < 0 ? 0.56 : 1;
        const taper = x > 0 ? 1 - 0.13 * x * x : 1;
        return [x * 0.96 * swell, (0.07 + y * 0.7 * low * taper) * swell, z * 0.64 * swell * taper + Math.sign(z) * 0.02, -1];
      }
    },

    /** Ruido: volumen disperso, sin estructura. */
    noise() {
      const [x, y, z] = onSphere();
      const r = 0.25 + 1.05 * Math.pow(rnd(), 0.7);
      return [x * r * 1.15, y * r, z * r, -1];
    },

    /** Orden: retícula ondulada que cruza la pantalla. */
    wave(i, n) {
      const cols = Math.round(sqrt(n * 3.4));
      const rows = Math.ceil(n / cols);
      const x = ((i % cols) + 0.5) / cols * 2 - 1;
      const z = (Math.floor(i / cols) + 0.5) / rows * 2 - 1;
      return [x * 2.5, 0.16 * sin(x * 5 + z * 2.2) + 0.09 * sin(z * 5 - x * 3), z * 1.05, -2];
    },

    /** Obturador de seis láminas: una por servicio. */
    aperture() {
      const hole = 0.36;
      const vertex = k => [hole * cos(k * TAU / 6 + 0.3), hole * sin(k * TAU / 6 + 0.3)];
      const along = (k, t) => { // desde el vértice k, por el lado del hexágono, hasta el borde
        const [ax, ay] = vertex(k);
        const [bx, by] = vertex(k + 1);
        const dx = (bx - ax) / hole;
        const dy = (by - ay) / hole;
        const dot = ax * dx + ay * dy;
        const reach = -dot + sqrt(dot * dot + 1 - hole * hole);
        return [ax + dx * reach * t, ay + dy * reach * t];
      };
      const pick = rnd();
      if (pick < 0.3) { // aros del barril
        const a = rnd() * TAU;
        const ring = Math.floor(rnd() * 3);
        const r = [1, 1.09, 1.09][ring] + between(-0.012, 0.012);
        return [cos(a) * r, sin(a) * r, [0, 0.12, -0.14][ring], -1];
      }
      const k = Math.floor(rnd() * 6);
      if (pick < 0.66) { // filo de la lámina
        const [x, y] = along(k, rnd());
        return [x + between(-0.01, 0.01), y + between(-0.01, 0.01), 0.05, k];
      }
      const t = sqrt(rnd());
      const s = rnd();
      const [ax, ay] = along(k, t);
      const [bx, by] = along(k + 1, t);
      const x = lerp(ax, bx, s);
      const y = lerp(ay, by, s);
      const push = lerp(1, 1 / Math.max(hypot(x, y), 0.001), t * 0.35 * 4 * s * (1 - s));
      return [x * push, y * push, 0.05 - 0.12 * s, k];
    },

    /** Recorrido de cinco células enlazadas: una por paso del método. */
    path() {
      const sway = small ? 0.05 : 0.3; // en móvil baja recto, junto al texto
      const node = k => [sway * sin(k * 1.9 + 0.5), 0.84 - k * 0.42, sway * 0.8 * cos(k * 1.9)];
      if (rnd() < 0.26) { // hebras entre células
        const t = rnd() * 4;
        const k = Math.floor(t);
        const [a, b] = [node(k), node(k + 1)];
        const f = t - k;
        const strand = Math.floor(rnd() * 3) * TAU / 3 + f * 5;
        const r = 0.05 * sin(PI * f) + 0.012;
        return [lerp(a[0], b[0], smooth(f)) + cos(strand) * r, lerp(a[1], b[1], f), lerp(a[2], b[2], f) + sin(strand) * r, -1];
      }
      const k = Math.floor(rnd() * 5);
      const [x, y, z] = onSphere();
      const r = (rnd() < 0.22 ? 0.085 : 0.175) * (small ? 0.62 : 1); // núcleo y membrana
      const [cx, cy, cz] = node(k);
      return [cx + x * r, cy + y * r, cz + z * r, k];
    },

    /** Dos aros enlazados: pensar y ejecutar. */
    rings() {
      const second = rnd() < 0.5;
      const a = rnd() * TAU;
      const b = Math.floor(rnd() * 9) / 9 * TAU + a * 1.5; // trama helicoidal
      const r = 0.6 + 0.15 * cos(b);
      const p = [cos(a) * r, sin(a) * r, 0.15 * sin(b)];
      return second ? [p[0] + 0.32, p[2], p[1], 1] : [p[0] - 0.32, p[1], p[2], 0];
    },

    /** Marcos apilados en profundidad: los casos del portafolio. */
    frames() {
      const k = Math.floor(rnd() * 6);
      const w = 0.42;
      const h = 0.66;
      const radius = 0.1;
      let x;
      let y;
      if (rnd() < 0.8) { // contorno redondeado
        const straightX = 2 * (w - radius);
        const straightY = 2 * (h - radius);
        let d = rnd() * (2 * straightX + 2 * straightY + TAU * radius);
        if (d < 2 * straightX) {
          y = d < straightX ? h : -h;
          x = (d % straightX) - straightX / 2;
        } else if ((d -= 2 * straightX) < 2 * straightY) {
          x = d < straightY ? w : -w;
          y = (d % straightY) - straightY / 2;
        } else {
          const a = (d - 2 * straightY) / radius;
          x = Math.sign(cos(a)) * (w - radius) + cos(a) * radius;
          y = Math.sign(sin(a)) * (h - radius) + sin(a) * radius;
        }
        x += between(-0.008, 0.008);
        y += between(-0.008, 0.008);
      } else {
        x = between(-w, w) * 0.86;
        y = between(-h, h) * 0.9;
      }
      const d = k - 2.5;
      return [x + d * 0.2, y + d * 0.06, -d * 0.34, k];
    },

    /** La «p» del logotipo, con algunos píxeles que se desprenden: la marca pasa a la acción. */
    marca() {
      if (!SHAPES.marca.mark) {
        SHAPES.marca.pen = document.createElement('canvas').getContext('2d');
        SHAPES.marca.mark = new Path2D('M287 492C287 418 347 359 420 359C494 359 553 418 553 492C553 566 494 626 420 626C400 626 380 620 363 610L363 673C363 724 288 724 288 673ZM363 492C363 525 388 551 421 551C453 551 479 525 479 492C479 458 453 431 421 431C388 431 363 458 363 492Z');
      }
      const inside = (x, y) => SHAPES.marca.pen.isPointInPath(SHAPES.marca.mark, 420 + x * 190, 535 - y * 190, 'evenodd');
      const inner = rnd() < 0.3;
      for (;;) {
        const [x, y] = [between(-0.75, 0.75), between(-1, 1)];
        if (!inside(x, y)) continue;
        // La mayoría dibuja el borde; el resto queda como polvo por dentro.
        const rim = 0.05;
        if (!inner && inside(x + rim, y) && inside(x - rim, y) && inside(x, y + rim) && inside(x, y - rim)) continue;
        const far = rnd() < 0.05 ? Math.pow(rnd(), 1.6) : 0;
        return [x + far * 0.75, y + far * between(-0.1, 0.7), (rnd() < 0.5 ? -0.12 : 0.12) + between(-0.015, 0.015), -1];
      }
    },

    /** El dibujo principal del cliente, en dos capas para que tenga cuerpo al girar. */
    drawing() {
      if (!drawings) return SHAPES.marca();
      if (!inked) {
        const side = 256;
        const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        pen.canvas.width = pen.canvas.height = side;
        pen.scale(side / 64, side / 64);
        trace(pen, drawings[0], drawings[0][2] ? 1 : 1.5, 0.16); // con sombras basta una línea fina
        const { data } = pen.getImageData(0, 0, side, side);
        inked = [];
        for (let i = 0; i < side * side; i += 1) {
          // El relleno queda como un polvo suelto dentro del contorno; las sombras, más densas.
          const ink = data[i * 4 + 3] / 255;
          if (ink > 0.8 || (ink > 0.03 && rnd() < Math.max(0.05, ink * ink * 1.3))) inked.push(i);
        }
        inked.side = side;
      }
      const at = inked[Math.floor(rnd() * inked.length)];
      const x = ((at % inked.side) + rnd()) / inked.side * 2 - 1;
      const y = 1 - (Math.floor(at / inked.side) + rnd()) / inked.side * 2;
      return [x * 1.1, y * 1.1, (rnd() < 0.5 ? -0.1 : 0.1) + between(-0.015, 0.015), -1];
    },

    /** Campo amplio y tenue, para las secciones donde manda el contenido. */
    field() {
      return [between(-2.4, 2.4), between(-1.5, 1.5), between(-1, 1), -1];
    }
  };

  /* -------------------------------------------------- Figuras de los servicios */
  // Dibujos en un cuadro de 600 × 480. Cada parte es [ruta SVG, pieza, opciones]:
  //   pieza  número que usa act() en el shader para moverla
  //   ink    en azul en vez de naranja · fill  también por dentro · much  más o menos densa
  const circle = (x, y, radius) => `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0z`;
  const box = (x, y, w, h, q) => `M${x + q} ${y}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${h - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${2 * q - w}a${q} ${q} 0 0 1 ${-q} ${-q}v${2 * q - h}a${q} ${q} 0 0 1 ${q} ${-q}z`;
  const heart = (x, y, k) => `M${x} ${y + 14 * k}c${-22 * k} ${-14 * k} ${-18 * k} ${-32 * k} ${-7 * k} ${-32 * k}c${4 * k} 0 ${7 * k} ${3 * k} ${7 * k} ${6 * k}c0 ${-3 * k} ${3 * k} ${-6 * k} ${7 * k} ${-6 * k}c${11 * k} 0 ${15 * k} ${18 * k} ${-7 * k} ${32 * k}z`;
  const person = (x, y) => `${circle(x, y - 16, 15)}M${x - 27} ${y + 32}c0-20 11-29 27-29s27 9 27 29z`;
  const POINTER = 'M322 240L282 218V262z'; // flecha centrada en el origen: la lleva uHead
  const ink = { ink: true };
  const solid = { fill: true, much: 1.6 };
  const BARS = [[96, 70], [172, 112], [248, 100], [324, 168], [400, 214], [476, 282]];

  const SCENES = {
    // Una ruta que llega al centro del blanco
    estrategia: {
      kind: 1,
      route: 'M40 420C140 430 110 300 205 312S290 230 392 220',
      parts: [
        [circle(392, 220, 176), 0, ink], [circle(392, 220, 118), 0, ink], [circle(392, 220, 62), 0, ink],
        [circle(392, 220, 62), 1], [circle(392, 220, 62), 2],
        [circle(392, 220, 18), 5, solid], [circle(40, 420, 11), 5, solid], [circle(205, 312, 9), 5, solid]
      ]
    },
    // El perfil se llena de publicaciones y llegan reacciones
    redes: {
      kind: 2,
      parts: [
        [box(205, 40, 216, 400, 34), 0, ink], ['M288 56h50', 0, ink],
        ...[0, 1].flatMap(i => [
          [circle(238, 82 + i * 176, 9), 1, { fill: true }], [`M258 ${82 + i * 176}h70`, 1, ink],
          [box(224, 102 + i * 176, 178, 118, 14), 1, ink],
          [i ? 'M298 316l36 21-36 21z' : 'M240 206l42-54 30 36 20-22 44 40z', 1, { fill: true }]
        ]),
        [heart(474, 240, 1.7), 2, solid], [heart(540, 240, 1.1), 3, solid], [heart(506, 240, 1.4), 4, solid],
        ['M64 120h92a18 18 0 0 1 18 18v36a18 18 0 0 1-18 18h-54l-24 22v-22H64a18 18 0 0 1-18-18v-36a18 18 0 0 1 18-18z', 5, ink],
        [circle(84, 156, 7), 6, solid], [circle(110, 156, 7), 7, solid], [circle(136, 156, 7), 8, solid]
      ]
    },
    // Claqueta, grabación y línea de tiempo
    contenido: {
      kind: 3,
      parts: [
        ['M70 96V50h46M484 50h46v46M530 352v46h-46M116 398H70v-46', 0, ink],
        [box(160, 178, 280, 172, 16), 0, ink], ['M160 212h280', 0, ink],
        ['M160 134h280v38H160z', 1, ink],
        ['M184 134h34l-20 38h-34zM256 134h34l-20 38h-34zM328 134h34l-20 38h-34zM400 134h34l-20 38h-34z', 1, { fill: true }],
        ['M278 240l62 38-62 38z', 2, solid],
        ...[[70, 92], [168, 130], [304, 74], [384, 146]].map(([x, w]) => [box(x, 426, w, 34, 8), 0, ink]),
        ['M70 414v58', 4, { much: 2.4 }], [circle(498, 82, 11), 5, solid]
      ]
    },
    // Una curva que se traza con sus tiradores, y formas que flotan
    diseno: {
      kind: 4,
      route: 'M70 372C70 150 250 130 290 250S480 380 530 130',
      pointer: 'M300 240l10-34 24-20 22 22-20 24zM300 240l21-21',
      parts: [
        ['M70 372V172M290 250l-54-132M290 250l54 132M530 130l-34 158', 0, { ink: true, much: 0.6 }],
        ...[[70, 172], [236, 118], [344, 382], [496, 288]].map(([x, y]) => [circle(x, y, 8), 0, ink]),
        ...[[70, 372], [290, 250], [530, 130]].map(([x, y]) => [box(x - 11, y - 11, 22, 22, 3), 0, solid]),
        [circle(430, 66, 38), 1, ink], ['M168 440l40-70 40 70z', 1, ink], [box(120, 42, 62, 62, 12), 2, ink]
      ]
    },
    // El mensaje sale y va llegando a la gente
    anuncios: {
      kind: 5,
      parts: [
        ['M66 206h52l112-66v200l-112-66H66a16 16 0 0 1-16-16v-36a16 16 0 0 1 16-16z', 0, ink],
        ['M88 276l18 92h40l-18-88', 0, ink], ['M230 208a32 32 0 0 1 0 64z', 0, { fill: true }],
        ['M284 188a74 74 0 0 1 0 104', 1, { much: 1.5 }], ['M314 156a120 120 0 0 1 0 168', 2, { much: 1.5 }], ['M344 124a166 166 0 0 1 0 232', 3, { much: 1.5 }],
        ...[[452, 92], [536, 164], [450, 218], [544, 290], [456, 346], [536, 420]].map(([x, y], i) => [person(x, y), 4 + i, { much: 1.1 }])
      ]
    },
    // Barras que crecen y una línea que sube
    analisis: {
      kind: 6,
      route: 'M118 318C160 292 172 262 194 262S248 282 270 272 320 206 346 200 392 172 422 150 470 104 512 62',
      parts: [
        ['M62 40v380h490', 0, ink],
        ...BARS.map(([x, h], i) => [box(x, 420 - h, 48, h, 8), 1, { fill: true, ink: i < 5, much: 0.8 }])
      ]
    }
  };

  const HEAD = 9; // pieza que viaja por la ruta; la ruta es la 10
  Object.entries(SCENES).forEach(([name, scene]) => {
    let inkwell = null;
    const prepare = () => {
      const pen = document.createElement('canvas').getContext('2d');
      const parts = scene.route
        ? [...scene.parts, [scene.route, HEAD + 1, { much: 1.7 }], [scene.pointer || POINTER, HEAD, solid]]
        : scene.parts;
      let total = 0;
      return parts.map(([d, piece, { ink: cold = false, fill = false, much = 1 } = {}]) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        const length = path.getTotalLength();
        const steps = Math.ceil(length / 1.5);
        const line = Array.from({ length: steps }, (_, i) => { const { x, y } = path.getPointAtLength(length * i / steps); return [x, y]; });
        const xs = line.map(point => point[0]);
        const ys = line.map(point => point[1]);
        total += length * much * (fill ? 1.35 : 1);
        return { line, piece: piece + (cold ? 0.25 : 0), fill: fill && new Path2D(d), pen, until: total, area: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] };
      });
    };
    SHAPES[name] = () => {
      if (!inkwell) inkwell = prepare();
      const at = rnd() * inkwell[inkwell.length - 1].until;
      const part = inkwell.find(item => at <= item.until);
      let [x, y] = part.line[Math.floor(rnd() * part.line.length)];
      if (part.fill && rnd() < 0.35) {
        const [left, right, top, bottom] = part.area;
        for (let tries = 0; tries < 40; tries += 1) {
          const [px, py] = [between(left, right), between(top, bottom)];
          if (part.pen.isPointInPath(part.fill, px, py)) { [x, y] = [px, py]; break; }
        }
      }
      return [(x - 300 + between(-1.6, 1.6)) / 300, (240 - y + between(-1.6, 1.6)) / 300, between(0.02, 0.14), part.piece];
    };
    if (!scene.route) return;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', scene.route);
    const length = path.getTotalLength();
    /** Punto y dirección de la ruta en t (0–1). */
    scene.head = t => {
      const a = path.getPointAtLength(length * t);
      const [b, c] = [path.getPointAtLength(length * Math.max(0, t - 0.02)), path.getPointAtLength(length * Math.min(1, t + 0.02))];
      const span = hypot(c.x - b.x, c.y - b.y) || 1;
      // La pluma mantiene su inclinación; la flecha mira hacia donde va.
      return [(a.x - 300) / 300, (240 - a.y) / 300, ...(scene.pointer ? [1, 0] : [(c.x - b.x) / span, (b.y - c.y) / span])];
    };
  });
  const LOOP = 7; // segundos que dura la vuelta de cada escena
  const NO_HEAD = [0, 0, 1, 0];

  const buffers = {};
  const shapeBuffer = name => {
    if (buffers[name]) return buffers[name];
    const make = SHAPES[name] || SHAPES.field;
    const data = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i += 1) data.set(make(i, COUNT), i * 4);
    buffers[name] = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffers[name];
  };

  /* ------------------------------------------------------------- Shaders */

  const VERTEX = `
    precision highp float;
    attribute vec4 aFrom;
    attribute vec4 aTo;
    attribute vec4 aSeed;
    attribute vec3 aColor;
    uniform vec2 uView;      // tamaño del lienzo en px CSS
    uniform vec2 uCenter;    // centro de la figura en px CSS
    uniform float uScale;    // radio de la figura en px CSS
    uniform float uMix;
    uniform float uAlpha;
    uniform float uTime;
    uniform float uIntro;
    uniform float uDpr;
    uniform float uScroll;
    uniform vec2 uTilt;
    uniform vec3 uPointer;   // x, y, fuerza
    uniform float uFocus[${GROUPS}];
    uniform float uFocusOn;
    uniform bool uAmbient;
    uniform vec2 uKind;      // escena de servicio en aFrom y en aTo (0: ninguna)
    uniform vec2 uLive;      // segundos que lleva cada una
    uniform vec4 uHeadA;     // punta de la ruta: x, y, coseno, seno
    uniform vec4 uHeadB;
    uniform vec3 uInk;
    uniform float uVeil;     // cuánto se ve el lado izquierdo, donde está el texto
    uniform vec4 uTint;      // color del cliente activo y cuánto tiñe
    varying vec4 vColor;
    varying vec2 vShape;     // tipo de píxel, grosor relativo

    vec3 spin(vec3 p, float yaw, float pitch) {
      float c = cos(yaw), s = sin(yaw);
      p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
      c = cos(pitch); s = sin(pitch);
      return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
    }

    float focusOf(float group) {
      float f = 0.0;
      for (int i = 0; i < ${GROUPS}; i++) if (abs(group - float(i)) < 0.5) f = uFocus[i];
      return f;
    }

    bool is(float a, float b) { return abs(a - b) < 0.5; }

    vec2 turned(vec2 p, vec2 pivot, float angle) {
      float c = cos(angle), s = sin(angle);
      p -= pivot;
      return pivot + vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    }

    // Movimiento de cada pieza de una escena. Devuelve su sitio y, en w, cuánto se ve.
    vec4 act(vec4 source, float kind, float live, vec4 head) {
      vec3 p = source.xyz;
      if (kind < 0.5) return vec4(p, 1.0);
      float piece = floor(source.w);
      float t = mod(live, ${LOOP}.0);
      float close = smoothstep(0.0, 0.3, t) * (1.0 - smoothstep(6.3, 6.95, t));
      float a = 1.0;
      if (piece > 9.5) {
        a = close * (1.0 - smoothstep(head.x - 0.01, head.x + 0.01, p.x)); // la ruta aparece tras la punta
      } else if (piece > 8.5 && !is(kind, 5.0)) {
        p.xy = head.xy + vec2(head.z * p.x - head.w * p.y, head.w * p.x + head.z * p.y);
        a = close;
      } else if (is(kind, 1.0)) {
        if (piece > 0.5 && piece < 2.5) { // ondas que salen del centro
          float f = fract(live / 3.6 + piece * 0.5);
          vec2 middle = vec2(0.3067, 0.0667);
          p.xy = middle + (p.xy - middle) * mix(0.4, 2.8, f);
          a = (1.0 - f) * smoothstep(0.0, 0.1, f);
        }
      } else if (is(kind, 2.0)) {
        if (is(piece, 1.0)) { // publicaciones que suben y vuelven a entrar por abajo
          float beat = live / 2.4;
          float s = 0.5867 * (floor(beat) + smoothstep(0.55, 0.95, fract(beat)));
          p.y = mod(p.y + s + 0.5867, 1.1733) - 0.5867;
          a = smoothstep(0.5867, 0.54, abs(p.y));
        } else if (piece > 1.5 && piece < 4.5) {
          float f = fract(live / 4.6 + piece * 0.37);
          p.y += mix(-0.55, 0.62, f);
          p.x += 0.03 * sin(f * 9.0 + piece);
          a = smoothstep(0.0, 0.15, f) * smoothstep(1.0, 0.65, f);
        } else if (piece > 4.5) {
          p.y += 0.022 * sin(live * 1.05);
          if (piece > 5.5) p.y += 0.035 * max(0.0, sin(live * 4.2 - piece * 0.9));
        }
      } else if (is(kind, 3.0)) {
        if (is(piece, 1.0)) { // la claqueta abre y cierra de golpe
          float f = mod(live, 3.5);
          float open = smoothstep(0.5, 1.5, f) * (1.0 - smoothstep(2.0, 2.16, f));
          p.xy = turned(p.xy, vec2(-0.4667, 0.2267), open * 0.38);
        } else if (is(piece, 2.0)) {
          p.xy = vec2(0.0, -0.1267) + (p.xy - vec2(0.0, -0.1267)) * (1.0 + 0.14 * sin(live * 3.5));
        } else if (is(piece, 4.0)) {
          p.x += 1.5333 * t / ${LOOP}.0;
          a = close;
        } else if (is(piece, 5.0)) {
          a = 0.55 + 0.45 * cos(live * 4.2);
        }
      } else if (is(kind, 4.0)) {
        if (is(piece, 1.0)) p.y += 0.035 * sin(live * 1.05 + p.x * 0.6);
        else if (is(piece, 2.0)) p.xy = turned(p.xy, vec2(-0.4967, 0.5567), live * 0.3);
      } else if (is(kind, 5.0)) {
        if (is(piece, 0.0)) {
          p.xy = turned(p.xy, vec2(-0.8, 0.0), 0.07 * exp(-3.0 * mod(live, 3.5)) * sin(live * 12.0));
        } else if (piece < 3.5) {
          float f = fract(live / 3.5 - piece * 0.09);
          p.x += mix(-0.07, 0.04, f);
          a = smoothstep(0.0, 0.16, f) * smoothstep(0.75, 0.4, f);
        } else { // cada persona se enciende cuando le llega
          float on = 1.0 + (piece - 4.0) * 0.45;
          float lit = smoothstep(on, on + 0.3, t) * (1.0 - smoothstep(6.3, 6.95, t));
          a = mix(0.28, 1.0, lit);
          p.y += 0.05 * lit * exp(-4.0 * max(0.0, t - on)) ;
        }
      } else if (is(kind, 6.0) && is(piece, 1.0)) {
        float rise = 1.0 - pow(1.0 - clamp((t - (p.x + 0.7) * 0.7) / 1.5, 0.0, 1.0), 3.0);
        rise *= 1.0 - smoothstep(6.3, 6.95, t);
        p.y = -0.6 + (p.y + 0.6) * mix(0.04, 1.0, rise);
      }
      return vec4(p, a);
    }

    void main() {
      float cold = 0.0;
      float size = mix(2.6, 6.2, aSeed.x * aSeed.x);
      float alpha = 1.0;
      vec2 screen;

      if (uAmbient) {
        // Polvo suelto que ocupa toda la ventana, con paralaje según profundidad.
        float depth = 0.3 + aSeed.x * 0.7;
        vec2 p = aFrom.xy;
        p.x += sin(uTime * 0.05 + aSeed.y * 6.28) * 0.02;
        p.y = fract(p.y - uTime * 0.0025 * depth - uScroll * 0.16 * depth);
        screen = p * uView;
        size = mix(3.6, 8.0, aSeed.x);
        alpha = mix(0.14, 0.42, aSeed.w) * smoothstep(0.0, 0.08, p.y) * smoothstep(1.0, 0.92, p.y) * uIntro;
      } else {
        // Cada partícula sale con un pequeño desfase: la figura se deshace y se rehace.
        float m = smoothstep(aSeed.y * 0.38, 0.62 + aSeed.y * 0.38, uMix);
        vec4 actA = act(aFrom, uKind.x, uLive.x, uHeadA);
        vec4 actB = act(aTo, uKind.y, uLive.y, uHeadB);
        vec3 a = actA.xyz;
        vec3 b = actB.xyz;
        cold = mix(step(0.1, fract(aFrom.w)) * step(0.5, uKind.x), step(0.1, fract(aTo.w)) * step(0.5, uKind.y), m);
        float wave = 0.05 * sin(uTime * 0.7 + a.x * 3.0 + a.z * 4.0) * step(aFrom.w, -1.5);
        a.y += wave;
        b.y += 0.05 * sin(uTime * 0.7 + b.x * 3.0 + b.z * 4.0) * step(aTo.w, -1.5);
        vec3 p = mix(a, b, m);

        float flight = sin(3.14159 * m);
        vec3 drift = vec3(
          sin(p.y * 3.1 + aSeed.z * 6.28),
          cos(p.x * 2.7 + aSeed.w * 6.28),
          sin(p.x * 2.1 + p.y * 1.9 + aSeed.y * 6.28));
        p += drift * flight * 0.42;
        p += drift * 0.012 * sin(uTime * 0.9 + aSeed.z * 20.0);
        // Entrada: llegan desde fuera hasta su sitio.
        float land = smoothstep(aSeed.y * 0.45, 0.55 + aSeed.y * 0.45, uIntro);
        p = mix(p * (1.7 + aSeed.x) + drift * 0.7, p, 1.0 - pow(1.0 - land, 3.0));

        p = spin(p, uTilt.x, uTilt.y);
        float persp = 3.4 / (3.4 - p.z);
        screen = uCenter + vec2(p.x, -p.y) * uScale * persp;

        alpha *= mix(uVeil, 1.0, smoothstep(-0.05, 0.42, (screen.x - uCenter.x) / uScale));
        float focus = mix(focusOf(aFrom.w), focusOf(aTo.w), m);
        float grouped = mix(step(-0.5, aFrom.w), step(-0.5, aTo.w), m);
        float lift = uFocusOn * grouped;
        size *= persp * (1.0 + 0.45 * focus * lift) * clamp(uScale / 300.0, 0.72, 1.25);
        alpha *= mix(0.1, 1.0, smoothstep(-0.75, 0.6, p.z)) * mix(0.55, 1.0, aSeed.w);
        alpha *= mix(1.0, mix(0.34, 1.35, focus), lift);
        alpha *= uAlpha * land * (1.0 - 0.45 * flight) * mix(actA.w, actB.w, m);
      }

      // El cursor aparta las partículas con suavidad.
      vec2 away = screen - uPointer.xy;
      float d = length(away);
      float push = uPointer.z * (1.0 - smoothstep(0.0, 130.0, d));
      screen += away / max(d, 1.0) * push * push * 34.0;

      // De vez en cuando un píxel parpadea, como si registrara algo.
      alpha *= 1.0 - 0.5 * pow(max(0.0, sin(uTime * 0.8 + aSeed.w * 40.0)), 12.0);
      // Lleno (0), en marco (1) o en marco con un punto dentro (2), que solo se distingue si es grande.
      float kind = aSeed.y < 0.5 || size < 3.6 ? 0.0 : (size > 7.0 ? 2.0 : 1.0);
      vShape = vec2(kind, 2.0 / size);
      vColor = vec4(mix(mix(aColor, uInk, cold * step(aSeed.z, 0.85)), uTint.rgb, uTint.a * step(aSeed.z, 0.68)), min(alpha, 1.0));
      gl_Position = vec4(screen / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
      gl_PointSize = size * uDpr;
    }`;

  const FRAGMENT = `
    precision mediump float;
    varying vec4 vColor;
    varying vec2 vShape;
    void main() {
      if (vColor.a < 0.004) discard;
      vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
      float px = vShape.y;     // un px de pantalla en estas coordenadas
      // Distancia al borde de un cuadrado de esquinas apenas redondeadas; nunca gira.
      vec2 q = p - 0.68;
      float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16;
      float line = 1.0 - smoothstep(-px * 0.5, px * 0.5, edge);
      if (vShape.x > 0.5) {
        float core = vShape.x > 1.5 ? 1.0 - smoothstep(0.2, 0.2 + px, max(p.x, p.y)) : 0.0;
        line = max(line * smoothstep(-px * 1.9, -px * 1.1, edge), core);
      }
      float a = line * vColor.a;
      gl_FragColor = vec4(vColor.rgb * a, a);
    }`;

  const parseTint = value => {
    const hex = /^#([0-9a-f]{6})$/i.exec(value || '');
    return hex ? [16, 8, 0].map(shift => ((parseInt(hex[1], 16) >> shift) & 255) / 255) : null;
  };

  // Dibujos sueltos: suben despacio, se mecen y se apartan del cursor.
  const DRIFT_VERTEX = `
    precision highp float;
    attribute vec4 aPlace;   // x, y, profundidad, azar
    attribute vec2 aKind;    // dibujo, color
    uniform vec2 uView;
    uniform float uTime;
    uniform float uIntro;
    uniform float uDpr;
    uniform float uScroll;
    uniform float uSize;
    uniform vec3 uPointer;
    uniform vec3 uColors[4];
    varying vec4 vColor;
    varying vec3 vTurn;      // coseno, seno, dibujo
    void main() {
      float depth = aPlace.z;
      vec2 p = aPlace.xy;
      p.x += sin(uTime * 0.16 + aPlace.w * 6.28) * 0.014;
      p.y = fract(p.y - uTime * 0.006 * (0.5 + depth) - uScroll * 0.22 * (0.4 + depth));
      vec2 screen = p * uView;
      float size = mix(30.0, 62.0, depth) * uSize;
      vec2 away = screen - uPointer.xy;
      float d = length(away);
      float push = uPointer.z * (1.0 - smoothstep(0.0, 170.0, d));
      screen += away / max(d, 1.0) * push * push * 46.0;
      float turn = 0.3 * sin(uTime * (0.22 + aPlace.w * 0.2) + aPlace.w * 20.0) + push * 0.4;
      vTurn = vec3(cos(turn), sin(turn), aKind.x);
      vec3 color = uColors[0];
      if (aKind.y > 2.5) color = uColors[3]; else if (aKind.y > 1.5) color = uColors[2]; else if (aKind.y > 0.5) color = uColors[1];
      // Más tenues hacia el centro, donde está el texto.
      float side = smoothstep(0.12, 0.5, abs(p.x - 0.5));
      float alpha = mix(0.2, 0.5, side) * mix(0.75, 1.0, depth);
      vColor = vec4(color, alpha * smoothstep(0.0, 0.1, p.y) * smoothstep(1.0, 0.9, p.y) * uIntro);
      gl_Position = vec4(screen / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
      gl_PointSize = size * 1.4 * uDpr; // el margen evita cortes al girar
    }`;

  const DRIFT_FRAGMENT = `
    precision mediump float;
    uniform sampler2D uSheet;
    varying vec4 vColor;
    varying vec3 vTurn;
    void main() {
      vec2 p = (gl_PointCoord - 0.5) * 1.4;
      p = vec2(vTurn.x * p.x + vTurn.y * p.y, vTurn.x * p.y - vTurn.y * p.x) + 0.5;
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
      float a = texture2D(uSheet, vec2((p.x + floor(vTurn.z + 0.5)) * 0.25, p.y)).a * vColor.a;
      gl_FragColor = vec4(vColor.rgb * a, a);
    }`;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };

  let program;
  let locate;
  let seedBuffer;
  let colorBuffer;
  let ambientBuffer;

  // Los colores salen de :root en styles.css, para cambiarlos en un solo sitio.
  const css = getComputedStyle(root);
  const token = (name, fallback) => parseTint(css.getPropertyValue(name).trim()) || parseTint(fallback);
  const BACKGROUND = token('--color-bg', '#f5f6f8');
  const [MAIN, SOFT, DEEP, SPARK] = [['--particle-1', '#ff6b24'], ['--particle-2', '#ff9f6e'], ['--particle-3', '#10243a'], ['--particle-4', '#2d5580']]
    .map(([name, fallback]) => token(name, fallback));
  const PALETTE = [MAIN, MAIN, MAIN, MAIN, MAIN, SOFT, SOFT, SOFT, DEEP, SPARK];

  /* Conexiones: líneas en ángulo recto entre píxeles sueltos cercanos, con una señal que las
     recorre, y desde ellos hasta el cursor. */
  const LINK_VERTEX = `
    attribute vec2 aPoint;
    attribute vec4 aTone;
    uniform vec2 uView;
    varying vec4 vTone;
    void main() {
      vTone = vec4(aTone.rgb * aTone.a, aTone.a);
      gl_Position = vec4(aPoint / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    }`;
  const LINK_FRAGMENT = `
    precision mediump float;
    varying vec4 vTone;
    void main() { gl_FragColor = vTone; }`;
  const REACH = small ? 92 : 118;
  const VISIT = 190; // hasta dónde alcanza el cursor
  const MAX_LINES = 900;
  const lines = new Float32Array(MAX_LINES * 12);
  let links = null;
  let loose = null; // sitio y azar de los píxeles sueltos, los mismos que usa el shader

  const setupLinks = () => {
    const link = gl.createProgram();
    gl.attachShader(link, compile(gl.VERTEX_SHADER, LINK_VERTEX));
    gl.attachShader(link, compile(gl.FRAGMENT_SHADER, LINK_FRAGMENT));
    gl.bindAttribLocation(link, 0, 'aPoint');
    gl.bindAttribLocation(link, 1, 'aTone');
    gl.linkProgram(link);
    if (!gl.getProgramParameter(link, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(link));
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, lines.byteLength, gl.DYNAMIC_DRAW);
    links = { link, buffer, view: gl.getUniformLocation(link, 'uView') };
  };

  const drawLinks = () => {
    let count = 0;
    const line = (x1, y1, x2, y2, tone, alpha) => {
      if (count >= MAX_LINES) return;
      lines.set([x1, y1, ...tone, alpha, x2, y2, ...tone, alpha], count * 12);
      count += 1;
    };
    // Mismo cálculo que uAmbient en el shader.
    const scroll = window.scrollY / height;
    const spots = [];
    for (let i = 0; i < AMBIENT; i += 1) {
      const [sx, sy] = [loose.seeds[i * 4], loose.seeds[i * 4 + 1]];
      const depth = 0.3 + sx * 0.7;
      const raw = loose.places[i * 4 + 1] - clock * 0.0025 * depth - scroll * 0.16 * depth;
      const v = raw - Math.floor(raw);
      let x = (loose.places[i * 4] + sin(clock * 0.05 + sy * 6.28) * 0.02) * width;
      let y = v * height;
      const d = hypot(x - pointer.x, y - pointer.y);
      const push = pointer.force * (1 - smooth(d / 130));
      x += (x - pointer.x) / Math.max(d, 1) * push * push * 34;
      y += (y - pointer.y) / Math.max(d, 1) * push * push * 34;
      spots.push([x, y, smooth(v / 0.08) * smooth((1 - v) / 0.08) * intro]);
    }
    const elbow = (a, b, tone, alpha, signal, seed) => {
      line(a[0], a[1], b[0], a[1], tone, alpha);
      line(b[0], a[1], b[0], b[1], tone, alpha);
      const across = abs(b[0] - a[0]);
      const total = across + abs(b[1] - a[1]);
      const at = ((clock * 0.22 + seed) % 1) * (total + 14) - 14;
      const point = t => (t < across
        ? [a[0] + Math.sign(b[0] - a[0]) * t, a[1]]
        : [b[0], a[1] + Math.sign(b[1] - a[1]) * (t - across)]);
      const [from, to] = [clamp(at, 0, total), clamp(at + 14, 0, total)];
      const [p, q] = [point(from), point(to)];
      if (from < across && to > across) {
        line(...p, b[0], a[1], MAIN, signal);
        line(b[0], a[1], ...q, MAIN, signal);
      } else line(...p, ...q, MAIN, signal);
    };
    for (let i = 0; i < spots.length; i += 1) {
      const a = spots[i];
      for (let j = i + 1; j < spots.length; j += 1) {
        const b = spots[j];
        const near = 1 - hypot(a[0] - b[0], a[1] - b[1]) / REACH;
        if (near > 0) elbow(a, b, SPARK, Math.min(1, near * 2) * 0.15 * a[2] * b[2], Math.min(1, near * 2) * 0.5 * a[2] * b[2], (i * 0.37 + j * 0.61) % 1);
      }
      const visit = (1 - hypot(a[0] - pointer.x, a[1] - pointer.y) / VISIT) * pointer.force;
      if (visit > 0) elbow(a, [pointer.x, pointer.y], MAIN, Math.min(1, visit * 2) * 0.38 * a[2], Math.min(1, visit * 2) * a[2], (i * 0.37) % 1);
    }
    if (!count) return;
    gl.useProgram(links.link);
    gl.uniform2f(links.view, width, height);
    gl.bindBuffer(gl.ARRAY_BUFFER, links.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, lines.subarray(0, count * 12));
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
    gl.drawArrays(gl.LINES, 0, count * 2);
    gl.useProgram(program);
  };

  let drifters = null;
  const setupDrifters = () => {
    const CELL = 128;
    const pen = document.createElement('canvas').getContext('2d');
    pen.canvas.width = CELL * 4;
    pen.canvas.height = CELL;
    drawings.slice(0, 4).forEach((drawing, index) => {
      pen.setTransform(CELL / 64, 0, 0, CELL / 64, CELL * index, 0);
      trace(pen, drawing, 2.2, 0.16);
    });
    const link = gl.createProgram();
    gl.attachShader(link, compile(gl.VERTEX_SHADER, DRIFT_VERTEX));
    gl.attachShader(link, compile(gl.FRAGMENT_SHADER, DRIFT_FRAGMENT));
    // Comparte los dos primeros atributos con el programa principal.
    gl.bindAttribLocation(link, 0, 'aPlace');
    gl.bindAttribLocation(link, 1, 'aKind');
    gl.linkProgram(link);
    if (!gl.getProgramParameter(link, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(link));
    gl.useProgram(link);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const at = {};
    ['uView', 'uTime', 'uIntro', 'uDpr', 'uScroll', 'uSize', 'uPointer', 'uColors'].forEach(name => { at[name] = gl.getUniformLocation(link, name); });
    gl.uniform3fv(at.uColors, [MAIN, SOFT, DEEP, SPARK].flat());

    // Repartidos en una retícula movida, para que no se amontonen.
    const cols = small ? 3 : 6;
    const rows = DRIFTERS / cols;
    const place = new Float32Array(DRIFTERS * 4);
    const kind = new Float32Array(DRIFTERS * 2);
    for (let i = 0; i < DRIFTERS; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      place.set([(col + between(0.15, 0.85)) / cols, (row + (col % 2) * 0.5 + between(0.15, 0.6)) / rows, rnd(), rnd()], i * 4);
      kind.set([(i + row * 2) % 4, Math.floor(rnd() * 4)], i * 2);
    }
    const [placeBuffer, kindBuffer] = [place, kind].map(data => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return buffer;
    });
    drifters = { link, at, placeBuffer, kindBuffer };
  };

  const drawDrifters = () => {
    const { link, at, placeBuffer, kindBuffer } = drifters;
    gl.useProgram(link);
    gl.uniform2f(at.uView, width, height);
    gl.uniform1f(at.uTime, clock);
    gl.uniform1f(at.uIntro, intro);
    gl.uniform1f(at.uDpr, dpr);
    gl.uniform1f(at.uScroll, window.scrollY / height);
    gl.uniform1f(at.uSize, small ? 0.8 : 1);
    gl.uniform3f(at.uPointer, pointer.x, pointer.y, pointer.force);
    gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, kindBuffer);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, DRIFTERS);
    gl.useProgram(program);
  };

  const setup = () => {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    locate = {};
    ['aFrom', 'aTo', 'aSeed', 'aColor'].forEach(name => {
      locate[name] = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(locate[name]);
    });
    ['uView', 'uCenter', 'uScale', 'uMix', 'uAlpha', 'uTime', 'uIntro', 'uDpr', 'uScroll', 'uTilt', 'uPointer', 'uFocus', 'uFocusOn', 'uAmbient', 'uTint', 'uKind', 'uLive', 'uHeadA', 'uHeadB', 'uInk', 'uVeil']
      .forEach(name => { locate[name] = gl.getUniformLocation(program, name); });
    gl.uniform3fv(locate.uInk, SPARK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(...BACKGROUND, 1);

    const upload = data => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return buffer;
    };
    const seeds = new Float32Array(COUNT * 4).map(rnd);
    const colors = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) colors.set(PALETTE[Math.floor(rnd() * PALETTE.length)], i * 3);
    seedBuffer = upload(seeds);
    colorBuffer = upload(colors);
    const places = new Float32Array(COUNT * 4).map(rnd);
    ambientBuffer = upload(places);
    loose = { seeds, places };
    setupLinks();
    gl.useProgram(program);
    // Las conexiones se dibujan primero: ningún atributo activo puede quedar sin datos.
    ['aFrom', 'aTo', 'aSeed', 'aColor'].forEach(name => bind(name, seedBuffer, name === 'aColor' ? 3 : 4));
    Object.keys(buffers).forEach(name => delete buffers[name]);
    if (drawings) {
      setupDrifters();
      gl.useProgram(program);
    }
  };

  const bind = (name, buffer, size) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(locate[name], size, gl.FLOAT, false, 0, 0);
  };

  /* ------------------------------------------------------------- Escena */

  let width = 0;
  let height = 0;
  let dpr = 1;
  let quality = 1;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75) * (quality < 0.6 ? 0.75 : 1);
    dpr = Math.min(dpr, sqrt(3.2e6 / Math.max(width * height, 1))); // tope en monitores grandes
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const measure = stage => {
    const rect = stage.getBoundingClientRect();
    const data = stage.dataset;
    // Una escena más alta que la ventana se queda centrada mientras se recorre.
    const half = height / 2;
    const tallStage = rect.height > height * 1.2;
    const cy = tallStage
      ? clamp(half, rect.top + half, rect.bottom - half)
      : rect.top + rect.height / 2;
    const tall = Math.min(rect.height, height);
    const reach = data.fit === 'width' ? rect.width : data.fit === 'height' ? tall : Math.min(rect.width, tall);
    return {
      stage,
      shape: (!reduced.matches && stage.shown) || data.shape,
      entry: tallStage ? rect.top + half : cy,
      exit: tallStage ? rect.bottom - half : cy,
      cx: rect.left + rect.width / 2,
      cy,
      scale: reach / 2 * (Number(data.size) || 1),
      tint: parseTint(data.tint),
      veil: small ? 1 : Number(data.veil || 1),
      alpha: Number((small && data.alphaSmall) || data.alpha || 1),
      focus: data.focus === undefined || data.focus === '' ? -1 : Number(data.focus)
    };
  };

  /** Si a una escena quieta le cambiaron la figura, en qué punto del cambio va. */
  const SWAP = 1.15;
  const reshape = stage => {
    const wanted = stage.dataset.shape;
    stage.shown = stage.shown || wanted;
    if (reduced.matches) { stage.shown = wanted; stage.next = null; return null; }
    if (!stage.next) {
      if (stage.shown === wanted) return null;
      stage.next = wanted;
      stage.swapped = 0;
      stage.before = stage.began;
      stage.began = clock + SWAP * 0.45; // la nueva empieza a moverse cuando ya se reconoce
    }
    // Si entretanto se pidió otra, la que está en curso se apura.
    stage.swapped += step / SWAP * (stage.next === wanted ? 1 : 2.5);
    active = performance.now();
    if (stage.swapped < 1) return { from: stage.shown, to: stage.next, mix: stage.swapped };
    stage.shown = stage.next;
    stage.next = null;
    return { from: stage.shown, to: stage.shown, mix: 0 };
  };

  /** Qué dos escenas se ven y en qué punto del viaje está el lector. */
  const compose = () => {
    const visible = stages.filter(stage => stage.offsetParent !== null);
    if (!visible.length) return null;
    const list = visible.map(measure);
    const middle = height / 2;
    // Una figura está completa mientras su centro queda entre el 24 % y el 76 %
    // de la ventana; el viaje a la siguiente ocurre solo fuera de esa franja.
    const slack = height * 0.26;
    let i = 0;
    let mix = 0;
    for (; i < list.length - 1; i += 1) {
      let leave = list[i].exit + slack;
      let arrive = list[i + 1].entry - slack;
      if (arrive - leave < height * 0.3) {
        const center = (arrive + leave) / 2;
        leave = center - height * 0.15;
        arrive = center + height * 0.15;
      }
      if (middle < arrive) {
        mix = clamp((middle - leave) / (arrive - leave));
        break;
      }
    }
    const a = list[i];
    const b = list[Math.min(i + 1, list.length - 1)];
    if (reduced.matches) mix = Math.round(mix);
    const t = smooth(mix);
    const swap = mix === 0 ? reshape(a.stage) : null;
    return {
      from: swap ? swap.from : a.shape,
      to: swap ? swap.to : b.shape,
      mix: swap ? swap.mix : mix,
      direct: Boolean(swap),
      liveFrom: clock - ((swap ? a.stage.before : a.stage.began) || 0),
      liveTo: clock - ((swap ? a.stage.began : b.stage.began) || 0),
      x: lerp(a.cx, b.cx, t),
      y: lerp(a.cy, b.cy, t),
      scale: lerp(a.scale, b.scale, t),
      // Al viajar se atenúa: nunca compite con el texto que cruza.
      alpha: lerp(a.alpha, b.alpha, t) * (1 - (small ? 0.72 : 0.4) * sin(PI * t)),
      veil: lerp(a.veil, b.veil, t),
      tint: t < 0.5 ? a.tint : b.tint,
      focus: t < 0.5 ? a.focus : b.focus
    };
  };

  const pointer = { x: -999, y: -999, tx: -999, ty: -999, force: 0, target: 0 };
  const tilt = { x: 0, y: 0 };
  const focus = new Float32Array(GROUPS);
  const tint = new Float32Array(4);
  let focusOn = 0;
  let view = null;
  let clock = 14; // la figura arranca ya girada tres cuartos
  let intro = 0;
  let last = 0;
  let step = 0;
  let frame = 0;
  let slow = 0;
  let measured = 0;
  let active = 0;
  let rest = false;

  const draw = (now = performance.now()) => {
    frame = 0;
    const still = reduced.matches;
    // Sin nadie moviendo nada basta con dibujar uno de cada dos cuadros: deja sitio a los videos.
    const idle = !still && intro === 1 && now - active > 1200;
    if (idle && (rest = !rest)) { request(); return; }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    const raw = last ? now - last : 16;
    last = now;
    if (!still) clock += dt;
    step = dt;
    // La entrada espera a que se levante la pantalla de carga.
    intro = still ? 1 : root.classList.contains('is-loading') ? 0 : Math.min(1, intro + dt / 2.1);

    const target = compose();
    const ease = rate => (still ? 1 : 1 - Math.exp(-dt * rate));
    if (target) {
      if (!view) {
        view = { ...target };
      } else {
        // El seguimiento amortiguado da peso al conjunto sin despegarlo del texto.
        const same = view.from === target.from && view.to === target.to;
        view.mix = same && !target.direct ? lerp(view.mix, target.mix, ease(9)) : target.mix;
        ['x', 'y', 'scale'].forEach(key => { view[key] = lerp(view[key], target[key], ease(16)); });
        view.veil = target.veil;
        view.alpha = lerp(view.alpha, target.alpha, ease(6));
        view.liveFrom = target.liveFrom;
        view.liveTo = target.liveTo;
        view.from = target.from;
        view.to = target.to;
      }
      for (let i = 0; i < GROUPS; i += 1) focus[i] = lerp(focus[i], i === target.focus ? 1 : 0, ease(7));
      if (target.tint) for (let i = 0; i < 3; i += 1) tint[i] = lerp(tint[i], target.tint[i], tint[3] < 0.02 ? 1 : ease(3));
      tint[3] = lerp(tint[3], target.tint ? 0.85 : 0, ease(3));
      focusOn = lerp(focusOn, target.focus >= 0 ? 1 : 0, ease(5));
    }

    pointer.x = lerp(pointer.x, pointer.tx, ease(10));
    pointer.y = lerp(pointer.y, pointer.ty, ease(10));
    pointer.force = lerp(pointer.force, pointer.target, ease(5));
    const lookX = pointer.target ? (pointer.tx / width - 0.5) : 0;
    const lookY = pointer.target ? (pointer.ty / height - 0.5) : 0;
    tilt.x = lerp(tilt.x, lookX * 0.35, ease(3));
    tilt.y = lerp(tilt.y, lookY * 0.22, ease(3));

    gl.clear(gl.COLOR_BUFFER_BIT);
    drawLinks(); // antes que los píxeles: comparte sus atributos y va por debajo
    gl.uniform2f(locate.uView, width, height);
    gl.uniform1f(locate.uTime, clock);
    gl.uniform1f(locate.uIntro, intro);
    gl.uniform1f(locate.uDpr, dpr);
    gl.uniform1f(locate.uScroll, window.scrollY / height);
    gl.uniform3f(locate.uPointer, pointer.x, pointer.y, pointer.force);
    bind('aSeed', seedBuffer, 4);
    bind('aColor', colorBuffer, 3);

    gl.uniform4fv(locate.uTint, tint);
    gl.uniform1i(locate.uAmbient, 1);
    bind('aFrom', ambientBuffer, 4);
    bind('aTo', ambientBuffer, 4);
    gl.drawArrays(gl.POINTS, 0, AMBIENT);

    const reach = view ? view.scale * 1.5 : 0;
    if (view && view.alpha > 0.01 && view.y > -reach && view.y < height + reach) {
      gl.uniform1i(locate.uAmbient, 0);
      gl.uniform2f(locate.uCenter, view.x, view.y);
      gl.uniform1f(locate.uScale, view.scale);
      gl.uniform1f(locate.uMix, view.mix);
      gl.uniform1f(locate.uAlpha, view.alpha);
      gl.uniform1f(locate.uVeil, view.veil);
      gl.uniform2f(locate.uTilt, 0.42 * sin(clock * 0.16) + 0.1 + tilt.x, 0.2 + 0.06 * sin(clock * 0.23) + tilt.y);
      gl.uniform1fv(locate.uFocus, focus);
      gl.uniform1f(locate.uFocusOn, focusOn);
      const [from, to] = [SCENES[view.from], SCENES[view.to]];
      // Sin movimiento se dibuja el momento en que la escena está completa.
      const lives = [view.liveFrom, view.liveTo].map(live => (still ? 4.4 : Math.max(0, live)));
      const head = (scene, live) => (scene?.head ? scene.head(smooth((live % LOOP) / 3.3)) : NO_HEAD);
      gl.uniform2f(locate.uKind, from?.kind || 0, to?.kind || 0);
      gl.uniform2f(locate.uLive, ...lives);
      gl.uniform4f(locate.uHeadA, ...head(from, lives[0]));
      gl.uniform4f(locate.uHeadB, ...head(to, lives[1]));
      bind('aFrom', shapeBuffer(view.from), 4);
      bind('aTo', shapeBuffer(view.to), 4);
      gl.drawArrays(gl.POINTS, 0, Math.floor(COUNT * quality));
    }

    if (drifters) drawDrifters();

    // Si durante un segundo largo no se llega a ~45 fps, se aligera la escena.
    if (!still && !idle && quality > 0.4) {
      measured += 1;
      if (raw > 22 && raw < 200) slow += 1;
      if (measured >= 90) {
        if (slow > 45) { quality -= 0.25; resize(); }
        measured = 0;
        slow = 0;
      }
    }
    if (!still) request();
  };

  const request = () => {
    if (!frame && !document.hidden) frame = window.requestAnimationFrame(draw);
  };

  const start = () => {
    try {
      setup();
    } catch (error) {
      console.warn('Constelación desactivada:', error);
      canvas.remove();
      root.classList.add('no-webgl');
      return;
    }
    document.body.prepend(canvas);
    resize();

    window.addEventListener('resize', () => { resize(); request(); }, { passive: true });
    window.addEventListener('scroll', () => { active = performance.now(); request(); }, { passive: true });
    document.addEventListener('visibilitychange', () => { last = 0; request(); });
    reduced.addEventListener('change', () => { last = 0; request(); });
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('pointermove', event => {
        if (!pointer.target) { pointer.x = event.clientX; pointer.y = event.clientY; }
        active = performance.now();
        pointer.tx = event.clientX;
        pointer.ty = event.clientY;
        pointer.target = reduced.matches ? 0 : 1;
      }, { passive: true });
      root.addEventListener('pointerleave', () => { pointer.target = 0; });
    }
    // Un cambio de paso o de servicio también redibuja la versión sin movimiento.
    new MutationObserver(request).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-focus', 'data-tint', 'data-shape', 'hidden'] });
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); window.cancelAnimationFrame(frame); frame = -1; });
    canvas.addEventListener('webglcontextrestored', () => { setup(); frame = 0; last = 0; request(); });

    // Prepara las figuras en ratos libres para que ningún cambio cause un tirón.
    const pending = [...new Set(stages.flatMap(stage => [stage.dataset.shape, ...(stage.dataset.shapes || '').split(' ')]).filter(Boolean))];
    const idle = window.requestIdleCallback || (callback => window.setTimeout(callback, 60));
    const prepare = () => {
      const name = pending.shift();
      if (!name) { // todo listo: la pantalla de carga puede abrirse
        window.PICSELL_CONSTELLATION = true;
        window.dispatchEvent(new Event('picsell:constellation'));
        return;
      }
      shapeBuffer(name);
      idle(prepare);
    };
    idle(prepare);
    request();
  };

  start();
})();
