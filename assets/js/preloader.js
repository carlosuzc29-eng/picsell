/**
 * Pantalla de carga: el logo se llena mientras llega lo que se mueve al entrar.
 *
 * Va en <head> para cubrir la página desde el primer instante. Espera de verdad a la
 * tipografía, la constelación, las primeras imágenes y el primer video, con un tope: si la
 * conexión es mala, la página se abre igual y lo demás termina de llegar después.
 * Sale una vez por visita; al pasar de una página a otra ya no hace falta.
 */
(() => {
  'use strict';

  const SHORTEST = 1200;
  const LONGEST = 7000;
  const root = document.documentElement;
  try {
    if (window.sessionStorage.getItem('picsell-cargada')) return;
    window.sessionStorage.setItem('picsell-cargada', '1');
  } catch (_) { return; } // sin memoria de sesión saldría en cada página

  root.classList.add('is-loading');
  const began = performance.now();
  const wait = time => new Promise(resolve => window.setTimeout(resolve, time));
  const once = (target, ...types) => new Promise(resolve => types.forEach(type => target.addEventListener(type, resolve, { once: true })));

  const image = node => {
    node.loading = 'eager';
    return node.complete ? node.decode().catch(() => {}) : once(node, 'load', 'error');
  };
  const video = node => {
    if (node.readyState >= 3) return null;
    if (node.preload !== 'auto') { node.preload = 'auto'; if (node.paused) node.load(); }
    return once(node, 'canplay', 'error');
  };
  /** En la página de un cliente las piezas aparecen cuando llegan sus datos. */
  const appear = async selector => {
    for (;;) {
      const nodes = [...document.querySelectorAll(selector)];
      if (nodes.length) return nodes;
      await wait(60);
    }
  };

  const run = async () => {
    const fill = document.querySelector('.preloader__fill');
    const home = document.querySelector('[data-show]');
    const caseCover = document.querySelector('.case-hero__cover');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const constellation = root.classList.contains('no-webgl') || window.PICSELL_CONSTELLATION
      ? null
      : once(window, 'picsell:constellation');

    const tasks = [document.fonts.ready, constellation];
    if (home) {
      const sets = [...home.querySelectorAll('[data-show-set]')];
      // Solo lo que se ve al abrir; los demás clientes llegan después (main.js).
      const first = [...sets[0].querySelectorAll('img')].map(image);
      if (!reduced) first.push(video(home.querySelector('video')));
      tasks.push(...first);
    }
    if (caseCover) {
      tasks.push(appear('.case-hero__cover .slot img').then(nodes => Promise.all(nodes.map(image))));
      if (!reduced) tasks.push(appear('.case-hero__cover video').then(([node]) => video(node)));
    }

    let done = 0;
    let open = false;
    tasks.forEach(task => Promise.resolve(task).catch(() => {}).then(() => { done += 1; }));
    const finished = Promise.all(tasks.map(task => Promise.resolve(task).catch(() => {})));

    // El logo persigue el avance real, sin saltos ni pausas largas.
    let shown = 0;
    let last = performance.now();
    const paint = now => {
      const elapsed = Math.min(now - last, 60);
      last = now;
      const goal = open ? 1 : Math.min(0.94, 0.12 + 0.8 * (done / tasks.length) * Math.min(1, (now - began) / SHORTEST));
      shown += (goal - shown) * (1 - Math.exp(-elapsed / (open ? 90 : 220)));
      fill.style.clipPath = `inset(0 ${(100 - shown * 100).toFixed(2)}% 0 0)`;
      if (shown < 0.995) window.requestAnimationFrame(paint);
      else leave();
    };
    window.requestAnimationFrame(paint);

    await Promise.race([Promise.all([finished, wait(SHORTEST)]), wait(Math.max(0, LONGEST - (performance.now() - began)))]);
    open = true;
    window.setTimeout(leave, 1200); // por si la pestaña está en segundo plano
  };

  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    root.classList.add('is-loaded');
    root.classList.remove('is-loading');
    window.dispatchEvent(new Event('picsell:open'));
    window.setTimeout(() => document.querySelector('.preloader')?.remove(), 1000);
  };

  window.setTimeout(leave, LONGEST + 2000); // pase lo que pase, la página se abre
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => run().catch(leave));
  else run().catch(leave);
})();
