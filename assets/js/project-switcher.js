/**
 * Barra para pasar de un proyecto a otro sin volver al listado.
 *
 * En la página de un cliente cambia de caso; en la portada, recorre los paneles de clientes.
 * Las flechas ← → del teclado hacen lo mismo en la página de un cliente.
 */
const icon = path => `<svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 18 18" width="18"><path d="${path}"/></svg>`;

export function startSwitcher({ projects, prefix, panels, reducedMotion }) {
  const onHome = panels.length > 0;
  const items = onHome
    ? panels.map(panel => ({ panel, ...projects.find(project => project.id === panel.dataset.client) }))
    : projects;
  const slug = new URLSearchParams(window.location.search).get('slug');
  let current = onHome ? 0 : items.findIndex(item => item.id === slug?.trim().toLowerCase());
  if (current < 0 || items.length < 2) return;

  const nav = document.createElement('nav');
  nav.className = 'switcher is-away';
  nav.setAttribute('aria-label', 'Cambiar de proyecto');
  nav.innerHTML = `
    <div class="switcher__list" id="switcher-list" hidden>
      ${items.map(item => `<a class="brand--${item.id}" href="${prefix}${item.slug}">${item.name}</a>`).join('')}
    </div>
    <div class="switcher__bar">
      <a class="switcher__step" data-step="-1">${icon('M11 4L6 9l5 5')}</a>
      <button aria-controls="switcher-list" aria-expanded="false" class="switcher__now" type="button"><span></span>${icon('M4 11l5-5 5 5')}</button>
      <a class="switcher__step" data-step="1">${icon('M7 4l5 5-5 5')}</a>
    </div>`;
  document.body.append(nav);

  const list = nav.querySelector('.switcher__list');
  const links = [...list.children];
  const now = nav.querySelector('.switcher__now');
  const steps = [...nav.querySelectorAll('.switcher__step')];
  const wrap = index => (index + items.length) % items.length;

  const render = () => {
    now.firstElementChild.textContent = items[current].name;
    now.setAttribute('aria-label', `${items[current].name}, proyecto ${current + 1} de ${items.length}. Ver todos`);
    links.forEach((link, i) => (i === current ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
    steps.forEach(link => {
      const target = items[wrap(current + Number(link.dataset.step))];
      link.href = `${prefix}${target.slug}`;
      link.setAttribute('aria-label', `${link.dataset.step === '1' ? 'Siguiente' : 'Anterior'}: ${target.name}`);
      link.title = target.name;
    });
  };
  const toggle = open => {
    list.hidden = !open;
    now.setAttribute('aria-expanded', String(open));
  };

  now.addEventListener('click', () => toggle(list.hidden));
  document.addEventListener('click', event => { if (!nav.contains(event.target)) toggle(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !list.hidden) { toggle(false); now.focus(); }
  });

  if (onHome) {
    // Aquí no se cambia de página: se baja o se sube hasta el panel elegido.
    const go = index => {
      const box = items[index].panel.getBoundingClientRect();
      window.scrollTo({
        top: window.scrollY + box.top - Math.max(0, (window.innerHeight - box.height) / 2),
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
      toggle(false);
    };
    const plain = event => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    links.forEach((link, i) => link.addEventListener('click', event => { if (plain(event)) { event.preventDefault(); go(i); } }));
    steps.forEach(link => link.addEventListener('click', event => {
      if (plain(event)) { event.preventDefault(); go(wrap(current + Number(link.dataset.step))); }
    }));
    const middle = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      current = panels.indexOf(entry.target);
      render();
    }), { rootMargin: '-50% 0px -50% 0px' });
    panels.forEach(panel => middle.observe(panel));
    new IntersectionObserver(([entry]) => {
      nav.classList.toggle('is-away', !entry.isIntersecting);
      if (!entry.isIntersecting) toggle(false);
    }, { rootMargin: '-50% 0px -50% 0px' }).observe(panels[0].parentElement);
  } else {
    document.addEventListener('keydown', event => {
      const step = { ArrowLeft: 0, ArrowRight: 1 }[event.key];
      if (step === undefined || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (event.target.closest?.('input, textarea, select, video, audio, [contenteditable]')) return;
      window.location.href = steps[step].href;
    });
    // Al final de la página ya están el anterior y el siguiente en grande.
    const end = document.querySelector('[data-page-navigation]');
    const away = new Set();
    const watch = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => away[isIntersecting ? 'add' : 'delete'](target));
      nav.classList.toggle('is-away', away.size > 0);
      if (away.size) toggle(false);
    }, { rootMargin: '0px 0px -80px 0px' });
    [end, document.querySelector('.site-footer')].filter(Boolean).forEach(node => watch.observe(node));
  }
  render();
}
