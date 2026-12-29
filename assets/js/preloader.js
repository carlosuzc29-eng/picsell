/**
 * Pantalla de carga: el logo se llena mientras llega lo que se mueve al entrar.
 *
 * Va en <head> para cubrir la página desde el primer instante. Espera de verdad a la
 * tipografía, la constelación, las primeras imágenes y el primer video, con un tope: si la
 * conexión es mala, la página se abre igual y lo demás termina de llegar después.
 * Sale al llegar y al recargar; al pasar de una página a otra ya no hace falta.
 *
 * El llenado son dos `transform` (styles.css): los mueve el compositor, así que no se traba
 * aunque la página esté ocupada arrancando. Aquí solo se decide cuándo termina.
 */
(() => {
  'use strict';

  const reloading = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  const SHORTEST = reloading ? 700 : 1100; // al recargar casi todo está ya guardado
  const LONGEST = 7000;
  const root = document.documentElement;
  // Dónde iba el lector: en la página de un cliente el contenido llega después y el
  // navegador, al recargar, no puede volver solo a ese punto.
  const PLACE = 'picsell-lugar';
  window.addEventListener('pagehide', () => {
    try { window.sessionStorage.setItem(PLACE, JSON.stringify([window.location.href, window.scrollY])); } catch (_) {}
  });
  try {
    if (window.sessionStorage.getItem('picsell-cargada') && !reloading) return;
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

    const finished = Promise.all(tasks.map(task => Promise.resolve(task).catch(() => {})));
    const left = time => wait(Math.max(0, time - (performance.now() - began)));
    await Promise.race([Promise.all([finished, left(SHORTEST)]), left(LONGEST)]);
    await Promise.race([Promise.all([complete(fill), calm()]), wait(1200)]);
    if (reloading) restore();
    leave();
  };

  const restore = () => {
    const [page, top] = JSON.parse(window.sessionStorage.getItem(PLACE) || '[]');
    if (page === window.location.href && Math.abs(top - window.scrollY) > 2) window.scrollTo({ top, behavior: 'instant' });
  };

  /** Lleva el logo desde donde vaya hasta lleno. */
  const complete = fill => {
    const logo = fill.firstElementChild;
    const at = new DOMMatrixReadOnly(getComputedStyle(fill).transform).e;
    const timing = { duration: 360, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' };
    logo.animate([{ transform: `translateX(${-at}px)` }, { transform: 'none' }], timing);
    return fill.animate([{ transform: `translateX(${at}px)` }, { transform: 'none' }], timing).finished;
  };

  /** Espera a que la página respire (cuatro cuadros seguidos a tiempo) para abrir sin tirones. */
  const calm = () => new Promise(resolve => {
    let steady = 0;
    let last = performance.now();
    const check = now => {
      steady = now - last < 24 ? steady + 1 : 0;
      last = now;
      if (steady >= 4) resolve();
      else window.requestAnimationFrame(check);
    };
    window.requestAnimationFrame(check);
  });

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
