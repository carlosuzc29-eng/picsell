/**
 * Archivo de la portada: una cinta que avanza sola con todas las piezas de todos los clientes.
 *
 * Las piezas salen de assets/data/media-manifest.json (`npm run media`), así que lo que se
 * añade a assets/media/<cliente>/ aparece aquí sin tocar nada. Los clientes y sus nombres se
 * leen de las tarjetas escritas en index.html, que quedan como respaldo si algo falla.
 *
 * La mueve el navegador con una sola animación de `transform`. Se frena al apuntar, se
 * arrastra con ratón o dedo, y solo pide las imágenes que están por aparecer.
 * Con "reducir movimiento" no avanza: queda como una fila que se desliza a mano.
 */
const SPEED = 38; // px por segundo
// Reels que no se reproducen en la portada (hay menores a la vista): solo su imagen.
const STILL = new Set(['moffyns-reel-04_opt.mp4']);

/** Reparte las piezas por la cinta: cada cliente aparece cada tanto y nunca dos veces seguidas. */
function mix(groups) {
  const lines = groups.map(({ client, pieces }, index) => {
    const reels = pieces.filter(piece => piece.videoUrl);
    const designs = pieces.filter(piece => !piece.videoUrl);
    const queue = [];
    // Unos clientes empiezan por un reel y otros por un diseño, para que se alternen.
    if (index % 2) queue.push(...designs.splice(0, 1));
    while (reels.length || designs.length) queue.push(...reels.splice(0, 1), ...designs.splice(0, 1));
    return { client, queue, total: queue.length };
  });
  const list = [];
  let last = null;
  for (;;) {
    const open = lines.filter(line => line.queue.length);
    if (!open.length) return list;
    const others = open.filter(line => line !== last);
    last = (others.length ? others : open).reduce((a, b) => (b.queue.length / b.total > a.queue.length / a.total ? b : a));
    list.push({ client: last.client, piece: last.queue.shift() });
  }
}

function createCard({ client, piece }) {
  const card = document.createElement('a');
  card.className = 'archive__card';
  card.href = client.href;
  const [width, height] = (piece.aspectRatio || '4:5').split(':').map(Number);
  card.style.aspectRatio = Math.min(width / height || 0.8, 1.3);
  const image = document.createElement('img');
  image.alt = `${piece.videoUrl ? 'Reel' : 'Diseño'} para ${client.name}`;
  image.decoding = 'async';
  image.draggable = false;
  image.dataset.src = piece.posterUrl || piece.imageUrl;
  const name = document.createElement('span');
  name.className = 'archive__name';
  name.textContent = client.name;
  card.append(image, name);
  if (piece.videoUrl && !STILL.has(piece.videoUrl.split('/').pop())) card.dataset.reel = piece.videoUrl;
  return card;
}

const load = card => {
  const image = card.firstElementChild;
  if (!image.dataset.src) return;
  image.src = image.dataset.src;
  delete image.dataset.src;
};

/** Con ratón, el reel se reproduce sobre su imagen mientras se le apunta. */
function playOnHover(rail, loadSound) {
  let current = null;
  const stop = () => {
    if (!current) return;
    const { card, video } = current;
    current = null;
    loadSound().then(sound => sound.quiet(card)).catch(() => {});
    video.pause();
    video.remove();
  };
  rail.addEventListener('pointerover', event => {
    const card = event.target.closest('.archive__card');
    if (event.pointerType !== 'mouse' || !card || card === current?.card) return;
    stop();
    if (!card.dataset.reel) return;
    const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: card.dataset.reel });
    video.setAttribute('aria-hidden', 'true');
    current = { card, video };
    card.firstElementChild.after(video);
    video.addEventListener('playing', () => video.classList.add('is-on'), { once: true });
    video.play().catch(() => {});
    loadSound().then(sound => { if (current?.video === video) sound.speak(card, video); }).catch(() => {});
  });
  rail.addEventListener('pointerleave', stop);
}

function rotate(section, viewport, rail, cards) {
  let loop = 0; // ancho de una vuelta
  let motion = null;
  let visible = false;
  let paused = false;
  let hovered = false;
  let focused = false;
  let pressed = null;
  let moved = false;
  let rate = 0;
  let easing = 0;
  let clones = [];

  const wrap = x => ((x % loop) + loop) % loop;
  const position = () => (motion ? wrap((Number(motion.currentTime) || 0) / 1000 * SPEED) : 0);
  const moveTo = x => { motion.currentTime = wrap(x) / SPEED * 1000; };

  /** Pide las imágenes de lo que se ve y de una pantalla y media a cada lado. */
  const preload = () => {
    const from = position();
    const wide = viewport.clientWidth;
    [...cards, ...clones].forEach(card => {
      const x = card.offsetLeft - from;
      if (x > -wide * 1.5 && x < wide * 2.5) load(card);
    });
    // Al arrastrar hacia atrás desde el inicio se llega al final de la cinta.
    if (from < wide) cards.slice(-6).forEach(load);
  };

  const build = () => {
    const progress = loop ? position() / loop : 0;
    motion?.cancel();
    clones.forEach(card => card.remove());
    clones = [];
    const end = rail.offsetWidth + parseFloat(getComputedStyle(rail).columnGap);
    // Solo se repite lo justo para llenar la pantalla al cerrar la vuelta.
    for (const card of cards) {
      const copy = card.cloneNode(true);
      copy.querySelector('video')?.remove();
      copy.setAttribute('aria-hidden', 'true');
      copy.tabIndex = -1;
      clones.push(copy);
      rail.append(copy);
      if (copy.offsetLeft + copy.offsetWidth - end > viewport.clientWidth) break;
    }
    loop = clones[0].offsetLeft - cards[0].offsetLeft;
    if (Math.abs(loop - end) > 1) loop = Math.round(loop);
    motion = rail.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(${-loop}px, 0, 0)` }], { duration: loop / SPEED * 1000, iterations: Infinity });
    moveTo(progress * loop);
    motion.playbackRate = rate;
    if (!rate) motion.pause();
    preload();
  };

  /** Arranca y frena con suavidad en vez de cortar en seco. */
  const update = () => {
    window.cancelAnimationFrame(easing);
    const target = visible && !paused && !hovered && !focused && !pressed ? 1 : 0;
    if (!visible || pressed) {
      rate = 0;
      motion.pause();
      return;
    }
    const step = () => {
      rate += (target - rate) * 0.09;
      if (Math.abs(target - rate) < 0.01) rate = target;
      if (rate) {
        motion.playbackRate = rate;
        if (motion.playState !== 'running') motion.play();
      } else motion.pause();
      if (rate !== target) easing = window.requestAnimationFrame(step);
    };
    step();
  };

  /* Pausa */
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'show-pause archive__pause';
  button.innerHTML = '<svg aria-hidden="true" height="14" viewBox="0 0 14 14" width="14"><path class="show-pause__bars" d="M3 2h3v10H3zM8 2h3v10H8z"/><path class="show-pause__play" d="M3.500 1.500v11l9-5.500z"/></svg>';
  const paint = () => {
    section.classList.toggle('is-still', paused);
    button.setAttribute('aria-label', paused ? 'Reanudar el movimiento de las piezas' : 'Pausar el movimiento de las piezas');
  };
  button.addEventListener('click', () => { paused = !paused; paint(); update(); });
  paint();
  viewport.before(button);

  /* Apuntar o llegar con el teclado la detiene */
  viewport.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; update(); } });
  viewport.addEventListener('pointerleave', () => { hovered = false; update(); });
  viewport.addEventListener('focusin', event => {
    const card = event.target.closest('.archive__card');
    if (!card || !card.matches(':focus-visible')) return;
    focused = true;
    update();
    viewport.scrollLeft = 0; // el navegador intenta desplazar hasta el enlace
    moveTo(card.offsetLeft - 24);
    preload();
  });
  viewport.addEventListener('focusout', () => { focused = false; update(); });
  viewport.addEventListener('scroll', () => { viewport.scrollLeft = 0; });

  /* Arrastre con inercia, con ratón o dedo */
  let glide = 0;
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    window.cancelAnimationFrame(glide);
    moved = false;
    pressed = { id: event.pointerId, x: event.clientX, from: position(), lastX: event.clientX, time: event.timeStamp, speed: 0 };
    update();
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerId !== pressed?.id) return;
    const distance = event.clientX - pressed.x;
    if (!moved && Math.abs(distance) > 6) { moved = true; viewport.classList.add('is-dragging'); }
    if (!moved) return;
    moveTo(pressed.from - distance);
    pressed.speed = pressed.speed * 0.6 + (pressed.lastX - event.clientX) / Math.max(event.timeStamp - pressed.time, 1) * 0.4;
    pressed.lastX = event.clientX;
    pressed.time = event.timeStamp;
  });
  const release = event => {
    if (event.pointerId !== pressed?.id) return;
    let speed = moved && event.type === 'pointerup' && event.timeStamp - pressed.time < 80 ? pressed.speed : 0;
    viewport.classList.remove('is-dragging');
    let previous = performance.now();
    const step = now => {
      const elapsed = Math.min(now - previous, 32);
      previous = now;
      if (Math.abs(speed) < 0.03) { pressed = null; preload(); update(); return; }
      moveTo(position() + speed * elapsed);
      speed *= Math.exp(-elapsed / 325);
      glide = window.requestAnimationFrame(step);
    };
    pressed = { id: null };
    step(previous);
    // El clic llega justo después de soltar; pasado ese momento vuelve a valer.
    window.setTimeout(() => { if (!pressed?.id) moved = false; }, 60);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  viewport.addEventListener('dragstart', event => event.preventDefault());
  viewport.addEventListener('click', event => { if (moved) event.preventDefault(); }, true);

  build();
  let width = viewport.clientWidth;
  let height = cards[0].offsetHeight;
  new ResizeObserver(() => {
    if (viewport.clientWidth === width && cards[0].offsetHeight === height) return;
    width = viewport.clientWidth;
    height = cards[0].offsetHeight;
    build();
    update();
  }).observe(viewport);
  let timer = 0;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    window.clearInterval(timer);
    if (visible) timer = window.setInterval(preload, 1000);
    update();
  }).observe(viewport);
}

export async function startArchive({ viewport, root, reducedMotion, loadSound }) {
  const rail = viewport.querySelector('.archive__rail');
  const clients = new Map();
  rail.querySelectorAll('.archive__card').forEach(card => {
    const slug = new URL(card.href).searchParams.get('slug');
    clients.set(slug, { href: card.getAttribute('href'), name: card.querySelector('.archive__name').textContent });
  });
  const response = await fetch(new URL('assets/data/media-manifest.json', root));
  if (!response.ok) throw new Error(`media-manifest.json: ${response.status}`);
  const manifest = await response.json();
  const groups = [...clients].map(([slug, client]) => ({ client, pieces: manifest[slug] || [] }));
  const cards = mix(groups).map(createCard);
  if (!cards.length) return;
  rail.replaceChildren(...cards);
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion) playOnHover(rail, loadSound);
  if (reducedMotion) {
    cards.forEach(card => { card.firstElementChild.loading = 'lazy'; load(card); });
    return;
  }
  viewport.classList.add('is-rotating');
  rotate(viewport.closest('.archive'), viewport, rail, cards);
}
