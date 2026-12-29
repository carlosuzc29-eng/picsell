/**
 * Sonido de los reels que se reproducen solos.
 *
 * Todo empieza en silencio y un único interruptor vale para toda la página. Cada zona
 * (portada, panel de cliente, archivo) avisa de su video con speak(); solo suena el de
 * la última zona en entrar, así nunca se mezclan dos.
 */
const zones = new Map();
const buttons = new Set();
const fades = new WeakMap();
let on = false;
let voice = null;

export const soundOn = () => on;

function fade(video, target, done) {
  window.clearInterval(fades.get(video));
  const step = target > video.volume ? 0.1 : -0.1;
  const timer = window.setInterval(() => {
    const next = Math.min(1, Math.max(0, video.volume + step));
    video.volume = next;
    // iOS no deja cambiar el volumen por código: se termina sin esperar.
    if (Math.abs(next - target) < 0.05 || Math.abs(video.volume - next) > 0.01) {
      window.clearInterval(timer);
      done?.();
    }
  }, 30);
  fades.set(video, timer);
}

const hush = video => fade(video, 0, () => { video.muted = true; });

function apply() {
  const next = on && !document.hidden ? [...zones.values()].at(-1) || null : null;
  if (next === voice) return;
  if (voice) hush(voice);
  voice = next;
  if (!voice) return;
  const video = voice;
  if (video.muted) video.volume = 0;
  video.muted = false;
  fade(video, 1);
  // Si el navegador no permite el sonido, el video sigue en silencio en vez de pararse.
  video.play().catch(error => {
    if (error.name !== 'NotAllowedError') return;
    setSound(false);
    window.clearInterval(fades.get(video));
    video.muted = true;
    video.play().catch(() => {});
  });
}

/** El video que una zona tiene en marcha ahora. */
export function speak(zone, video) {
  zones.set(zone, video);
  apply();
}

/** La zona deja de reproducir. */
export function quiet(zone) {
  if (zones.delete(zone)) apply();
}

export function setSound(value) {
  on = value;
  buttons.forEach(paint);
  apply();
}

function paint(button) {
  button.classList.toggle('is-on', on);
  button.setAttribute('aria-pressed', String(on));
}

/** Botón de sonido. `onEnable` se llama al activarlo (p. ej. para reanudar lo pausado). */
export function createSoundButton(className, onEnable) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `${className} sound-btn`;
  button.setAttribute('aria-label', 'Sonido de los videos');
  button.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M2 6.700h2.800L8.600 3.400v11.200L4.800 11.300H2z"/><g fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"><path class="sound-btn__waves" d="M11.200 6.600a3.400 3.400 0 0 1 0 4.800M13.400 4.500a6.400 6.400 0 0 1 0 9"/><path class="sound-btn__off" d="m11.600 7 4 4m0-4-4 4"/></g></svg>';
  button.addEventListener('click', () => {
    if (!on) onEnable?.();
    setSound(!on);
  });
  buttons.add(button);
  paint(button);
  return button;
}

document.addEventListener('visibilitychange', apply);
// Un video de la galería abierto con su propio audio manda sobre los que van solos.
document.addEventListener('play', event => {
  if (on && !event.target.muted && event.target.closest?.('.media-frame')) setSound(false);
}, true);
