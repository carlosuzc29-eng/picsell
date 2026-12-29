/**
 * Rotación de piezas en el espacio principal de cada cliente (portada y página del caso).
 *
 * Un hueco vertical muestra reels, cada uno hasta que termina, y varios 4:5 muestran
 * diseños y fotogramas. Cambia un
 * solo hueco cada vez, por turnos, así siempre hay algo quieto que mirar. La pieza nueva
 * sube empujando a la anterior cuando ya está cargada: nunca se ve un hueco vacío.
 *
 * Las piezas salen de assets/data/showcase.json (python3 scripts/build_showcase.py).
 */
import { createSoundButton, quiet, speak } from './sound.js';

const base = new URL('../../', import.meta.url);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.62, 0.05, 0.12, 1)';
const BEAT = 2800;
const DURATION = 1000;

let index;
export function loadShowcase() {
  index ||= fetch(new URL('assets/data/showcase.json', base))
    .then(response => (response.ok ? response.json() : {}))
    .catch(() => ({}));
  return index;
}

const url = path => new URL(path, base).href;

export function createImage(piece) {
  const image = new Image(640, 800);
  image.alt = piece.alt;
  image.decoding = 'async';
  image.src = url(piece.src);
  return image;
}

export function createVideo(item) {
  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none', poster: url(item.poster) });
  video.setAttribute('aria-label', item.alt);
  video.src = url(item.src);
  return video;
}

/** Empieza a descargar el video sin reproducirlo. */
const warm = video => {
  if (video.preload === 'auto') return;
  video.preload = 'auto';
  video.load();
};

const ready = node => (node.decode
  ? node.decode().catch(() => {})
  : new Promise(resolve => {
      if (node.readyState >= 3) return resolve();
      node.addEventListener('canplay', resolve, { once: true });
      node.addEventListener('error', resolve, { once: true });
      window.setTimeout(resolve, 4000);
      warm(node);
    }));

/** @param {{main: Element, sides: Element[], data: {videos: object[], pieces: object[]}}} options */
export function createRotator({ main, sides, data }) {
  const find = (list, node, key) => {
    const source = node?.currentSrc || node?.src || node?.querySelector?.('source')?.src;
    return Math.max(0, list.findIndex(item => url(item[key]) === source));
  };
  const mainSlot = { box: main, node: main.firstElementChild, item: find(data.videos, main.firstElementChild, 'src'), busy: false };
  const sideSlots = sides.map(box => ({ box, node: box.firstElementChild, item: find(data.pieces, box.firstElementChild, 'src'), busy: false }));
  const seen = new Map(); // cuándo se vio cada pieza por última vez
  let clock = 0;
  let upcoming = null; // el próximo reel, ya descargándose
  let sideTurn = 0;
  let timer = 0;
  let active = false;
  let paused = reduced.matches;
  let held = false;
  sideSlots.forEach(slot => seen.set(slot.item, ++clock));

  const running = () => active && !paused;
  const syncVideo = () => {
    if (running()) {
      mainSlot.node.play().catch(() => {});
      speak(main, mainSlot.node);
      prepare();
    } else {
      mainSlot.node.pause();
      quiet(main);
    }
  };
  const prepare = () => {
    if (upcoming || data.videos.length < 2 || mainSlot.node.readyState < 3) return;
    const item = (mainSlot.item + 1) % data.videos.length;
    upcoming = { item, node: createVideo(data.videos[item]) };
    warm(upcoming.node);
  };
  // El reel cambia cuando está por terminar: ni se corta a la mitad ni vuelve a empezar.
  main.addEventListener('timeupdate', event => {
    const video = event.target;
    if (video !== mainSlot.node || !running()) return;
    prepare();
    if (!held && video.duration - video.currentTime < 1.2) nextMain();
  }, true);

  async function change(slot, item, node) {
    if (slot.busy) return false;
    slot.busy = true;
    slot.item = item; // reservada desde ya: otro hueco no puede elegirla mientras carga
    await ready(node);
    const old = slot.node;
    const moving = !reduced.matches && active;
    if (moving) node.style.transform = 'translate3d(0, 101%, 0)';
    slot.node = node;
    slot.box.append(node);
    if (slot === mainSlot) {
      // Ya va en marcha cuando asoma: el arranque no se nota.
      if (running()) await Promise.race([node.play().catch(() => {}), new Promise(resolve => window.setTimeout(resolve, 400))]);
      syncVideo();
    }
    if (moving) {
      node.style.transform = '';
      const timing = { duration: DURATION, easing: EASE };
      old.animate([{ transform: 'none' }, { transform: 'translate3d(0, -28%, 0)' }], timing);
      await node.animate([{ transform: 'translate3d(0, 101%, 0)' }, { transform: 'none' }], timing).finished.catch(() => {});
    }
    old.remove();
    if (old.tagName === 'VIDEO') { old.pause(); old.removeAttribute('src'); old.replaceChildren(); old.load(); }
    slot.busy = false;
    return true;
  }

  const nextMain = () => {
    if (data.videos.length < 2 || mainSlot.busy) return;
    const { item, node } = upcoming || { item: (mainSlot.item + 1) % data.videos.length };
    upcoming = null;
    change(mainSlot, item, node || createVideo(data.videos[item]));
  };

  /** La pieza que lleva más tiempo sin verse y no repite el reel que está al lado. */
  const pick = () => {
    const shown = new Set(sideSlots.map(slot => slot.item));
    const free = data.pieces.map((piece, i) => i).filter(i => !shown.has(i));
    const good = free.filter(i => data.pieces[i].video !== mainSlot.item);
    return (good.length ? good : free).sort((a, b) => (seen.get(a) || 0) - (seen.get(b) || 0))[0];
  };
  const nextSide = slot => {
    if (slot.busy) return;
    const item = pick();
    if (item === undefined) return;
    seen.set(slot.item, ++clock);
    seen.set(item, ++clock);
    change(slot, item, createImage(data.pieces[item]));
  };

  const beat = () => {
    if (!mainSlot.busy) nextSide(sideSlots[sideTurn++ % sideSlots.length]);
  };
  const schedule = () => {
    window.clearTimeout(timer);
    if (running() && !held) timer = window.setTimeout(() => { if (!document.hidden) beat(); schedule(); }, BEAT);
  };

  return {
    start() { active = true; syncVideo(); schedule(); },
    stop() { active = false; syncVideo(); schedule(); },
    setPaused(value) { paused = value; syncVideo(); schedule(); },
    /** Mientras el cursor está encima, la pieza se queda. */
    hold(value) { held = value; schedule(); },
    /** Cambia todo de una vez, a petición de la persona. */
    next() {
      nextMain();
      sideSlots.forEach((slot, i) => window.setTimeout(() => nextSide(slot), reduced.matches ? 0 : 90 * (i + 1)));
      schedule();
    }
  };
}

const ICONS = {
  pause: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path class="rotator-icon__bars" d="M3 2h3v10H3zM8 2h3v10H8z"/><path class="rotator-icon__play" d="M3.5 1.500v11l9-5.500z"/></svg>',
  next: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M2.500 8h10.200M8.500 3.700 12.800 8l-4.300 4.300" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/** Botones de sonido, pausa y siguiente. `onPause` recibe el nuevo estado. */
export function createControls({ name, onPause, onNext }) {
  const box = document.createElement('div');
  box.className = 'rotator-controls';
  const button = (icon, label, action) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'rotator-btn';
    node.innerHTML = ICONS[icon];
    node.setAttribute('aria-label', label);
    node.addEventListener('click', action);
    box.append(node);
    return node;
  };
  let paused = reduced.matches;
  if (!reduced.matches) box.append(createSoundButton('rotator-btn', () => { if (paused) onPause(false); }));
  const toggle = button('pause', '', () => onPause(!paused));
  button('next', `Ver otras piezas de ${name}`, onNext);
  const setPaused = value => {
    paused = value;
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', `${paused ? 'Reanudar' : 'Pausar'} las piezas de ${name}`);
  };
  setPaused(paused);
  return { box, setPaused };
}
