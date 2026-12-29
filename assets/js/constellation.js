/**
 * Constelación Picsell: un único lienzo WebGL detrás de toda la página.
 *
 * Miles de triángulos forman una figura dentro de cada elemento
 *   <div class="stage" data-shape="brain"></div>
 * y viajan de una a otra con el scroll. El significado sigue al texto:
 * clientes (halo) → método (wave) → estudio (rings) → acción (play).
 *
 * Atributos de cada .stage:
 *   data-shape   figura (ver SHAPES)
 *   data-alpha   intensidad, 0–1 (por defecto 1)
 *   data-alpha-small  intensidad en móvil, si debe ser otra
 *   data-size    escala dentro del elemento (por defecto 1)
 *   data-fit     "width" o "height" para medir solo por ese lado
 *   data-tint    color #rrggbb que tiñe parte de la figura (cliente activo)
 *   data-focus   grupo resaltado (paso del método, servicio abierto…)
 *
 * En la página de un cliente (client-theme.js) flotan además sus dibujos, y la figura
 * `drawing` forma el principal.
 *
 * No depende de librerías. Se detiene cuando la pestaña no está visible, baja
 * la densidad si el equipo no llega a 60 fps y, con "reducir movimiento",
 * dibuja las figuras quietas.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const stages = [...document.querySelectorAll('.stage[data-shape]')];
  const covers = [...document.querySelectorAll('.services-section')];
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
  // En la página de un cliente flotan sus dibujos (client-theme.js) y casi no hay triángulos sueltos.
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

    /** Triángulo: la partícula de la marca, y también "reproducir". */
    play() {
      const corner = k => [0.92 * cos(k * TAU / 3) - 0.12, 0.92 * sin(k * TAU / 3)];
      const k = Math.floor(rnd() * 3);
      const [a, b] = [corner(k), corner(k + 1)];
      const t = rnd();
      const kind = rnd();
      const inset = kind < 0.5 ? 1 : kind < 0.8 ? 0.62 : between(0.62, 1);
      const z = kind < 0.8 ? (rnd() < 0.5 ? -0.17 : 0.17) : (rnd() < 0.5 ? 0.17 : between(-0.17, 0.17));
      const x = lerp(a[0], b[0], t) + 0.12;
      const y = lerp(a[1], b[1], t);
      return [x * inset - 0.12 + between(-0.012, 0.012), y * inset + between(-0.012, 0.012), z, -1];
    },

    /** El dibujo principal del cliente, en dos capas para que tenga cuerpo al girar. */
    drawing() {
      if (!drawings) return SHAPES.play();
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
    uniform vec4 uTint;      // color del cliente activo y cuánto tiñe
    varying vec4 vColor;
    varying vec3 vShape;     // coseno, seno, grosor relativo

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

    void main() {
      float size = mix(4.4, 10.5, aSeed.x * aSeed.x);
      float alpha = 1.0;
      vec2 screen;

      if (uAmbient) {
        // Polvo suelto que ocupa toda la ventana, con paralaje según profundidad.
        float depth = 0.3 + aSeed.x * 0.7;
        vec2 p = aFrom.xy;
        p.x += sin(uTime * 0.05 + aSeed.y * 6.28) * 0.02;
        p.y = fract(p.y - uTime * 0.0025 * depth - uScroll * 0.16 * depth);
        screen = p * uView;
        size = mix(5.0, 13.0, aSeed.x);
        alpha = mix(0.14, 0.42, aSeed.w) * smoothstep(0.0, 0.08, p.y) * smoothstep(1.0, 0.92, p.y) * uIntro;
      } else {
        // Cada partícula sale con un pequeño desfase: la figura se deshace y se rehace.
        float m = smoothstep(aSeed.y * 0.38, 0.62 + aSeed.y * 0.38, uMix);
        vec3 a = aFrom.xyz;
        vec3 b = aTo.xyz;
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

        float focus = mix(focusOf(aFrom.w), focusOf(aTo.w), m);
        float grouped = mix(step(-0.5, aFrom.w), step(-0.5, aTo.w), m);
        float lift = uFocusOn * grouped;
        size *= persp * (1.0 + 0.45 * focus * lift) * clamp(uScale / 300.0, 0.72, 1.25);
        alpha = mix(0.1, 1.0, smoothstep(-0.75, 0.6, p.z)) * mix(0.55, 1.0, aSeed.w);
        alpha *= mix(1.0, mix(0.34, 1.35, focus), lift);
        alpha *= uAlpha * land * (1.0 - 0.45 * flight);
      }

      // El cursor aparta las partículas con suavidad.
      vec2 away = screen - uPointer.xy;
      float d = length(away);
      float push = uPointer.z * (1.0 - smoothstep(0.0, 130.0, d));
      screen += away / max(d, 1.0) * push * push * 34.0;

      float turn = aSeed.z * 6.28318 + uTime * (aSeed.w - 0.5) * 0.7 + push * 1.6;
      vShape = vec3(cos(turn), sin(turn), 2.3 / size);
      vColor = vec4(mix(aColor, uTint.rgb, uTint.a * step(aSeed.z, 0.68)), min(alpha, 1.0));
      gl_Position = vec4(screen / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
      gl_PointSize = size * uDpr;
    }`;

  const FRAGMENT = `
    precision mediump float;
    varying vec4 vColor;
    varying vec3 vShape;
    void main() {
      if (vColor.a < 0.004) discard;
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      p = vec2(vShape.x * p.x - vShape.y * p.y, vShape.y * p.x + vShape.x * p.y);
      // Distancia al borde de un triángulo equilátero inscrito en el punto.
      float edge = max(abs(p.x) * 0.866 + p.y * 0.5, -p.y) - 0.42;
      float w = vShape.z * 0.5;
      float line = 1.0 - smoothstep(w * 0.55, w * 1.35, abs(edge));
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
    ['uView', 'uCenter', 'uScale', 'uMix', 'uAlpha', 'uTime', 'uIntro', 'uDpr', 'uScroll', 'uTilt', 'uPointer', 'uFocus', 'uFocusOn', 'uAmbient', 'uTint']
      .forEach(name => { locate[name] = gl.getUniformLocation(program, name); });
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
    ambientBuffer = upload(new Float32Array(COUNT * 4).map(rnd));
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
      shape: data.shape,
      entry: tallStage ? rect.top + half : cy,
      exit: tallStage ? rect.bottom - half : cy,
      cx: rect.left + rect.width / 2,
      cy,
      scale: reach / 2 * (Number(data.size) || 1),
      tint: parseTint(data.tint),
      alpha: Number((small && data.alphaSmall) || data.alpha || 1),
      focus: data.focus === undefined || data.focus === '' ? -1 : Number(data.focus)
    };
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
    return {
      from: a.shape,
      to: b.shape,
      mix,
      x: lerp(a.cx, b.cx, t),
      y: lerp(a.cy, b.cy, t),
      scale: lerp(a.scale, b.scale, t),
      // Al viajar se atenúa: nunca compite con el texto que cruza.
      alpha: lerp(a.alpha, b.alpha, t) * (1 - (small ? 0.72 : 0.4) * sin(PI * t)),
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
        view.mix = same ? lerp(view.mix, target.mix, ease(9)) : target.mix;
        ['x', 'y', 'scale'].forEach(key => { view[key] = lerp(view[key], target[key], ease(16)); });
        view.alpha = lerp(view.alpha, target.alpha, ease(6));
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

    // Una sección opaca que llena la ventana la tapa entera: no hay nada que pintar.
    if (!still && covers.some(cover => { const box = cover.getBoundingClientRect(); return box.top <= 0 && box.bottom >= height; })) { request(); return; }

    gl.clear(gl.COLOR_BUFFER_BIT);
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
      gl.uniform2f(locate.uTilt, 0.42 * sin(clock * 0.16) + 0.1 + tilt.x, 0.2 + 0.06 * sin(clock * 0.23) + tilt.y);
      gl.uniform1fv(locate.uFocus, focus);
      gl.uniform1f(locate.uFocusOn, focusOn);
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
    new MutationObserver(request).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-focus', 'data-tint', 'hidden'] });
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); window.cancelAnimationFrame(frame); frame = -1; });
    canvas.addEventListener('webglcontextrestored', () => { setup(); frame = 0; last = 0; request(); });

    // Prepara las figuras en ratos libres para que ningún cambio cause un tirón.
    const pending = [...new Set(stages.map(stage => stage.dataset.shape))];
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
