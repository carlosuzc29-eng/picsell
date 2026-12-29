/**
 * Formulario «Iniciar proyecto»: tres pasos casi sin escribir y un mensaje de WhatsApp
 * que se va redactando a la vista. No guarda ni envía nada: solo abre WhatsApp.
 *
 * Enlazar con ?servicio=<id de la opción sin "req-"> la trae ya marcada.
 */
(() => {
  'use strict';

  const form = document.querySelector('#project-form');
  if (!form) return;
  const all = (selector, scope = form) => [...scope.querySelectorAll(selector)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = all('.form-step');
  const success = form.querySelector('.form-success');
  const bar = document.querySelector('[data-form-bar]');
  const count = document.querySelector('[data-form-count]');
  const live = document.querySelector('#form-progress-live');
  const preview = document.querySelector('[data-form-preview]');
  const goals = form.querySelector('[data-goals]');
  let current = 0;

  // Situaciones frecuentes según lo que se marcó en el primer paso.
  const GOALS = {
    'Estrategia': ['No tengo claro qué comunicar', 'Quiero diferenciarme de mi competencia'],
    'Gestión de redes': ['No tengo tiempo para publicar', 'Mi perfil está descuidado'],
    'Fotos y videos': ['Mis fotos y videos no muestran bien lo que vendo', 'Voy a lanzar un producto'],
    'Diseño': ['Mis publicaciones no parecen de la misma marca', 'Quiero renovar mi imagen'],
    'Anuncios': ['Quiero llegar a gente que no me conoce', 'Ya hice anuncios y no me funcionaron'],
    'Orientación': ['Quiero vender más', 'Estoy empezando mi negocio']
  };

  /* ---- Mensaje ---- */
  const list = items => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`);
  const lower = text => text.charAt(0).toLowerCase() + text.slice(1);
  const buildMessage = () => {
    const data = new FormData(form);
    const text = name => String(data.get(name) || '').trim();
    const needs = data.getAll('needs');
    const [name, business, sector, detail, date] = ['name', 'business_name', 'sector', 'detail', 'date'].map(text);
    const unsure = needs.includes('Orientación');
    const services = needs.filter(need => need !== 'Orientación').map(lower);
    const lines = [`Hola, Picsell.${name ? ` Soy ${name}${business ? `, de ${business}` : ''}.` : business ? ` Escribo de ${business}.` : ''}`];
    if (sector) lines.push(`Sector: ${sector}.`);
    if (services.length) lines.push(`Me interesa: ${list(services)}.`);
    if (unsure) lines.push(services.length ? 'También me gustaría que me orienten.' : 'Todavía no sé qué servicio necesito y me gustaría que me orienten.');
    const picked = data.getAll('goals');
    if (picked.length) lines.push(['Mi situación:', ...picked.map(goal => `• ${goal}`)].join('\n'));
    if (detail) lines.push(detail);
    if (date) lines.push(`¿Cuándo? ${date}.`);
    return lines.join('\n\n');
  };
  const refresh = () => { preview.textContent = buildMessage(); };

  const renderGoals = () => {
    const kept = new Set(all('input[name="goals"]:checked').map(input => input.value));
    const needs = all('input[name="needs"]:checked').map(input => input.value);
    const options = needs.flatMap(need => GOALS[need] || []);
    goals.replaceChildren(...options.map((option, index) => {
      const box = document.createElement('div');
      box.className = 'chip';
      const input = Object.assign(document.createElement('input'), { type: 'checkbox', name: 'goals', value: option, id: `goal-${index}`, checked: kept.has(option) });
      const label = Object.assign(document.createElement('label'), { htmlFor: input.id, textContent: option });
      box.append(input, label);
      return box;
    }));
  };

  /* ---- Pasos ---- */
  const showProgress = index => {
    bar.style.transform = `scaleX(${(index + 1) / steps.length})`;
    count.textContent = `Paso ${index + 1} de ${steps.length}`;
  };
  const enter = (node, direction) => {
    if (reduced.matches) return;
    node.animate([{ opacity: 0, transform: `translateX(${direction * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  };
  // Solo si el inicio del paso quedó fuera de la vista.
  const showStart = () => {
    if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  const go = (index, focus = true) => {
    const direction = index >= current ? 1 : -1;
    current = index;
    success.classList.remove('is-visible');
    steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
    showProgress(index);
    enter(steps[index], direction);
    const heading = steps[index].querySelector('h2');
    live.textContent = `Paso ${index + 1} de ${steps.length}: ${heading.textContent}`;
    if (focus) heading.focus({ preventScroll: true });
    showStart();
  };

  const fail = (box, input, message) => {
    box.querySelector('.field-error').textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return false;
  };
  const validate = () => {
    const step = steps[current];
    const group = step.querySelector('[data-required-group]');
    if (group && !group.querySelector('input:checked')) return fail(group, group.querySelector('input'), 'Marca al menos una opción. Si dudas, elige «No lo sé todavía».');
    const field = all('[required]', step).find(input => !input.value.trim());
    return field ? fail(field.closest('.field'), field, 'Escribe tu nombre para saber con quién hablamos.') : true;
  };
  const next = () => {
    if (!validate()) return;
    if (current === 0) renderGoals();
    go(current + 1);
  };

  all('[data-next]').forEach(button => button.addEventListener('click', next));
  all('[data-prev]').forEach(button => button.addEventListener('click', () => go(current - 1)));
  form.querySelector('[data-edit]').addEventListener('click', () => go(0));
  form.addEventListener('input', event => {
    const box = event.target.closest('[data-required-group], .field');
    const error = box?.querySelector('.field-error');
    if (error) error.textContent = '';
    all('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
    if (event.target.name === 'needs') renderGoals();
    refresh();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current < steps.length - 1) { next(); return; } // Intro dentro de un campo
    if (!validate() || new FormData(form).get('_honey')) return;
    const url = `https://wa.me/${form.dataset.whatsappNumber}?text=${encodeURIComponent(buildMessage())}`;
    form.querySelector('#whatsapp-fallback').href = url;
    steps[current].classList.remove('is-active');
    success.classList.add('is-visible');
    enter(success, 1);
    success.querySelector('h2').focus({ preventScroll: true });
    showStart();
    const opened = window.open(url, '_blank');
    if (opened) opened.opener = null;
    else window.location.href = url; // ventana nueva bloqueada: se abre aquí mismo
  });

  const wanted = new URLSearchParams(window.location.search).get('servicio');
  const preset = wanted && all('input[name="needs"]').find(input => input.id === `req-${wanted}`);
  if (preset) preset.checked = true;
  renderGoals();
  refresh();
  showProgress(0);
})();
