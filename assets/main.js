(() => {
  'use strict';

  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const siteRoot = new URL('../', document.currentScript.src);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Centralized Data Configuration */
  const siteConfig = {
    agencyName: "Picsell",
    whatsappDisplay: "+58 414-703-5317",
    whatsappE164: "584147035317",
    whatsappUrl: "https://wa.me/584147035317",
    phoneHref: "tel:+584147035317",
    location: "Mérida, Venezuela",
    instagram: "https://www.instagram.com/nexo_ac/"
  };

  const projects = [
    {
      id: "burger-house",
      slug: "proyectos/detalle.html?slug=burger-house",
      name: "Burger House",
      category: "Gastronomía",
      summary: "Una personalidad rebelde para una dark kitchen que necesitaba diferenciarse en una categoría llena de mensajes similares.",
      services: "Estrategia · Gestión de redes sociales · Producción audiovisual · Publicidad digital",
      cover: "assets/img/cover-burger-house.jpg",
      alt: "Fotografía de producto desarrollada para Burger House.",
      tags: ["gastronomia", "estrategia", "social", "contenido", "publicidad"],
      featured: true,
      active: true,
      order: 1
    },
    {
      id: "la-guajira-food",
      slug: "proyectos/detalle.html?slug=la-guajira-food",
      name: "La Guajira Food",
      category: "Gastronomía",
      summary: "Cachapas y tequeños por delivery en Mérida, contados desde el maíz, la plancha y el queso.",
      services: "Gestión de redes · Producción de contenido · Diseño · Meta Ads",
      cover: "assets/img/cover-la-guajira-food.jpg",
      alt: "Piezas creadas para La Guajira Food.",
      tags: ["gastronomia", "social", "contenido", "diseño", "publicidad"],
      featured: true,
      active: true,
      order: 2
    },
    {
      id: "moffyns",
      slug: "proyectos/detalle.html?slug=moffyns",
      name: "Moffyns",
      category: "Café & gastronomía",
      summary: "Una oferta gastronómica amplia organizada alrededor de productos, momentos y experiencias capaces de llevar personas a sus sedes.",
      services: "Estrategia · Producción de contenido · Diseño e identidad · Redes sociales",
      cover: "assets/img/cover-moffyns.jpg",
      alt: "Contenido audiovisual producido para Moffyns.",
      tags: ["gastronomia", "estrategia", "social", "contenido", "diseño"],
      featured: true,
      active: true,
      order: 3
    },
    {
      id: "milkarf",
      slug: "proyectos/detalle.html?slug=milkarf",
      name: "Milkarf",
      category: "Producto",
      summary: "La construcción de una presencia digital desde cero para presentar una categoría, educar al público y generar confianza en el producto.",
      services: "Estrategia de lanzamiento · Producción de contenido · Redes sociales",
      cover: "assets/img/cover-milkarf.jpg",
      alt: "Diseño educativo creado para la estrategia digital de Milkarf.",
      tags: ["salud", "productos", "estrategia", "contenido", "diseño"],
      featured: true,
      active: true,
      order: 4
    },
    {
      id: "impreco",
      slug: "proyectos/detalle.html?slug=impreco",
      name: "Impreco",
      category: "Empaques",
      summary: "Productos, materiales y soluciones de empaque convertidos en un catálogo digital claro, visual y comercial.",
      services: "Diseño y dirección creativa · Comunicación digital · Gestión de redes",
      cover: "assets/img/cover-impreco.jpg",
      alt: "Catálogo digital y comunicación comercial creada para Impreco.",
      tags: ["servicios", "productos", "estrategia", "social", "diseño", "contenido"],
      featured: true,
      active: true,
      order: 5
    },
    {
      id: "paolafisiofit",
      slug: "proyectos/detalle.html?slug=paolafisiofit",
      name: "Paolafisiofit",
      category: "Salud",
      summary: "Conocimiento profesional traducido en una comunicación educativa, preventiva y cercana para fortalecer una marca personal de fisioterapia.",
      services: "Estrategia de posicionamiento · Diseño visual · Gestión de contenido",
      cover: "assets/img/cover-paolafisiofit.jpg",
      alt: "Contenido educativo y preventivo creado para Paolafisiofit.",
      tags: ["salud", "estrategia", "social", "diseño", "contenido"],
      featured: true,
      active: true,
      order: 6
    },
    {
      id: "will-auto-service",
      slug: "proyectos/detalle.html?slug=will-auto-service",
      name: "Will Autoservice",
      category: "Automotriz",
      summary: "Una comunicación automotriz basada en diagnóstico, evidencia y transparencia para construir confianza antes de que el cliente llegue al taller.",
      services: "Estrategia digital · Producción de contenido · Publicidad en Meta Ads",
      cover: "assets/img/cover-will-auto-service.jpg",
      alt: "Estrategia y contenido automotriz desarrollado para Will Autoservice.",
      tags: ["automotriz", "estrategia", "social", "contenido", "publicidad"],
      featured: true,
      active: true,
      order: 7
    }
  ];

  /* 
   * Array de Equipo (`teamMembers`)
   * Esquema para perfiles dinámicos y escalabilidad (`active: false` por defecto hasta agregar fotografías reales):
   * {
   *   id: 'string', name: 'string', role: 'string', shortBio: 'string', fullBio: 'string',
   *   image: 'path', alt: 'string', specialty: 'string', instagram: 'url', linkedin: 'url',
   *   email: 'string', featured: boolean, active: boolean, order: number
   * }
   */
  const teamMembers = [
    {
      id: "direccion",
      name: "Dirección General & Estrategia",
      role: "Estrategia & Consultoría de Marca",
      shortBio: "Liderazgo multidisciplinario enfocado en conectar la creatividad con objetivos comerciales reales.",
      fullBio: "Nuestra dirección general coordina cada etapa del proceso creativo, asegurando que la investigación de mercado, la identidad visual y las campañas digitales trabajen en perfecta sintonía para impulsar el crecimiento comercial de tu marca.",
      image: "assets/img/team/member-placeholder-1.jpg",
      alt: "Dirección General & Estrategia en Picsell",
      specialty: "Posicionamiento y Arquitectura de Marca",
      featured: true,
      active: false,
      order: 1
    },
    {
      id: "direccion-creativa",
      name: "Dirección Creativa & Copywriting",
      role: "Creatividad & Conceptos",
      shortBio: "Desarrollo conceptual, guiones audiovisuales y redacción publicitaria de alto impacto.",
      fullBio: "Especializados en conceptualización publicitaria y tono de voz, transformamos los valores de tu marca en historias memorables y mensajes persuasivos que capturan la atención en entornos digitales competitivos.",
      image: "assets/img/team/member-placeholder-2.jpg",
      alt: "Dirección Creativa en Picsell",
      specialty: "Redacción Publicitaria y Guión",
      featured: true,
      active: false,
      order: 2
    },
    {
      id: "produccion-audiovisual",
      name: "Producción Audiovisual & Motion",
      role: "Rodaje, Edición & Postproducción",
      shortBio: "Creación fotográfica y audiovisual nativa para redes sociales y piezas publicitarias.",
      fullBio: "Desde la dirección de fotografía y rodaje en set hasta la edición dinámica y motion graphics, nuestro equipo audiovisual produce contenido estético, ágil y diseñado específicamente para generar retención y conversión.",
      image: "assets/img/team/member-placeholder-3.jpg",
      alt: "Producción Audiovisual en Picsell",
      specialty: "Dirección Fotográfica y Edición",
      featured: true,
      active: false,
      order: 3
    },
    {
      id: "diseno-identidad",
      name: "Diseño & Experiencia de Usuario",
      role: "Identidad Visual & UI/UX",
      shortBio: "Sistemas visuales, empaques, dirección de arte digital e interfaces web eficientes.",
      fullBio: "Diseñamos identidades visuales sólidas y plataformas digitales institucionales. Cada decisión de color, tipografía y composición está pensada para reflejar la jerarquía y el posicionamiento premium de tu empresa.",
      image: "assets/img/team/member-placeholder-4.jpg",
      alt: "Diseño e Identidad en Picsell",
      specialty: "Dirección de Arte y UI/UX",
      featured: true,
      active: false,
      order: 4
    },
    {
      id: "publicidad-digital",
      name: "Performance & Publicidad Digital",
      role: "Meta Ads & Google Ads",
      shortBio: "Planificación de medios digitales, optimización de pauta y analítica orientada al ROI.",
      fullBio: "Gestionamos presupuestos publicitarios con un enfoque analítico riguroso. Segmentamos audiencias estratégicas en Meta Ads y Google Ads para transformar cada pieza creativa en clientes potenciales calificados.",
      image: "assets/img/team/member-placeholder-5.jpg",
      alt: "Publicidad Digital en Picsell",
      specialty: "Tráfico de Pago y Analítica Digital",
      featured: true,
      active: false,
      order: 5
    }
  ];

  const getPrefix = () => {
    const page = document.body.dataset.page || '';
    return page.startsWith('proyectos/') ? '../' : '';
  };

  const formatNum = (num) => String(num).padStart(2, '0');

  /* Agrupa el trabajo de scroll en un solo cálculo por fotograma */
  const onScroll = callback => {
    let queued = false;
    const run = () => { queued = false; callback(); };
    const request = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(run);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    callback();
  };

  /* Videos de portada: cargan y se reproducen solo mientras están en pantalla */
  const videoObserver = 'IntersectionObserver' in window && !reducedMotion
    ? new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) target.play().catch(() => {});
        else target.pause();
      }), { threshold: 0.25 })
    : null;
  const watchVideos = scope => qsa('[data-lazy-video]', scope).filter(video => !video.closest('[data-client]')).forEach(video => videoObserver?.observe(video));
  watchVideos(document);

  /* Rueda de ratón: cada muesca se convierte en un avance continuo con inercia.
     El trackpad y el dedo ya son fluidos de por sí y se dejan como están. */
  if (!reducedMotion) {
    let goal = 0;
    let place = 0;
    let gliding = 0;
    let before = 0;
    const halt = () => { window.cancelAnimationFrame(gliding); gliding = 0; };
    const glide = now => {
      const elapsed = Math.min(now - before, 50);
      before = now;
      place += (goal - place) * (1 - Math.exp(-elapsed / 110));
      const done = Math.abs(goal - place) < 0.4;
      if (done) place = goal;
      window.scrollTo({ top: place, behavior: 'instant' });
      gliding = done ? 0 : window.requestAnimationFrame(glide);
    };
    const isNotch = ({ deltaMode, deltaX, deltaY, wheelDeltaY }) => deltaMode === 0 && !deltaX && deltaY
      && wheelDeltaY % 120 === 0 && Math.abs(wheelDeltaY + deltaY * 3) > 1;
    const scrollsInside = node => {
      for (let el = node; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el !== document.documentElement;
      }
      return false;
    };
    window.addEventListener('wheel', event => {
      if (event.defaultPrevented || event.ctrlKey || event.shiftKey) return;
      if (!isNotch(event)) { halt(); return; }
      if (document.body.classList.contains('is-locked') || scrollsInside(event.target)) return;
      event.preventDefault();
      if (!gliding) { place = goal = window.scrollY; before = performance.now(); }
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      goal = Math.min(limit, Math.max(0, goal + event.deltaY));
      if (!gliding) gliding = window.requestAnimationFrame(glide);
    }, { passive: false });
    ['pointerdown', 'keydown', 'touchstart'].forEach(type => window.addEventListener(type, halt, { passive: true }));
  }

  /* Al apuntar a un enlace interno, su página se va pidiendo: el cambio es casi inmediato */
  const fetched = new Set([window.location.href.split('#')[0]]);
  const warmPage = event => {
    const link = event.target.closest?.('a[href]');
    if (!link || link.origin !== window.location.origin) return;
    const href = link.href.split('#')[0];
    if (fetched.has(href)) return;
    fetched.add(href);
    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.href = href;
    document.head.append(hint);
  };
  document.addEventListener('pointerover', warmPage, { passive: true });
  document.addEventListener('focusin', warmPage);

  /* Cabecera: se aparta al bajar y vuelve en cuanto se sube */
  const header = qs('.site-header');
  let lastScroll = window.scrollY;
  onScroll(() => {
    const y = Math.max(0, window.scrollY);
    if (Math.abs(y - lastScroll) < 6) return;
    header?.classList.toggle('is-hidden', y > lastScroll && y > 160);
    header?.classList.toggle('is-scrolled', y > 24);
    lastScroll = y;
  });
  header?.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  /* Mobile menu */
  const navToggle = qs('.nav-toggle');
  const mobileMenu = qs('.mobile-menu');
  const mainLandmark = qs('main');
  const footerLandmark = qs('footer');
  const closeMenu = () => {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.textContent = 'Menú';
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    mainLandmark?.removeAttribute('inert');
    footerLandmark?.removeAttribute('inert');
  };
  const openMenu = () => {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.textContent = 'Cerrar';
    mobileMenu.classList.add('is-open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    mainLandmark?.setAttribute('inert', '');
    footerLandmark?.setAttribute('inert', '');
    qs('a', mobileMenu)?.focus();
  };
  navToggle?.addEventListener('click', () => {
    navToggle.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu();
  });
  qsa('a', mobileMenu || document).forEach(link => link.addEventListener('click', closeMenu));

  /* Reveal animations */
  const revealNodes = qsa('[data-reveal]');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealNodes.forEach(node => node.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        // También lo que quedó por encima: con scroll rápido no debe seguir invisible.
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    revealNodes.forEach(node => revealObserver.observe(node));
  }

  const loadSound = () => import(new URL('assets/js/sound.js', siteRoot).href);

  /* Portada: las piezas de cada cliente rotan; el selector muestra cuánto falta */
  const show = qs('[data-show]');
  if (show) {
    const SHOW_TIME = 6000;
    const sets = qsa('[data-show-set]', show);
    const tabs = qsa('[data-show-tab]');
    const bars = tabs.map(tab => qs('i', tab));
    const pauseButton = qs('[data-show-pause]');
    const halo = qs('[data-hero-stage]');
    let current = 0;
    let elapsed = 0;
    let previous = 0;
    let onScreen = true;
    let hovering = false;
    let paused = reducedMotion;

    let sound = null;
    const syncVideo = () => {
      const running = onScreen && !paused;
      sets.forEach((set, index) => {
        const video = qs('video', set);
        if (index === current && running) {
          video.play().catch(() => {});
          sound?.speak(show, video);
        } else if (!running || !set.classList.contains('is-leaving')) {
          video.pause(); // la que sale sigue en marcha mientras se desliza
        }
      });
      if (!running) sound?.quiet(show);
    };
    const select = index => {
      if (index !== current) {
        const old = sets[current];
        sets.forEach(set => set.classList.toggle('is-leaving', set === old));
        current = index;
        window.setTimeout(() => {
          if (sets[current] === old) return;
          const video = qs('video', old);
          video.pause();
          if (video.readyState) video.currentTime = 0;
        }, 1240);
      }
      elapsed = 0;
      sets.forEach((set, i) => { set.classList.toggle('is-active', i === current); set.inert = i !== current; });
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === current)));
      bars.forEach((bar, i) => { bar.style.transform = `scaleX(${i === current && paused ? 1 : 0})`; });
      if (halo) halo.dataset.tint = tabs[current].dataset.tint;
      syncVideo();
      // La siguiente entra ya cargada.
      const next = sets[(current + 1) % sets.length];
      qsa('img', next).forEach(img => { img.loading = 'eager'; });
      if (!paused) qs('video', next).preload = 'auto';
    };
    const setPaused = value => {
      paused = value;
      pauseButton.classList.toggle('is-paused', paused);
      pauseButton.setAttribute('aria-label', paused ? 'Reanudar la rotación de clientes' : 'Pausar la rotación de clientes');
      document.documentElement.classList.toggle('is-paused', paused);
      select(current);
    };
    const tick = now => {
      const step = previous ? Math.min(now - previous, 100) : 0;
      previous = now;
      if (!paused && onScreen) {
        if (!hovering) elapsed += step;
        // Con sonido, cada cliente se queda hasta que su clip termina.
        const length = sound?.soundOn() ? qs('video', sets[current]).duration * 1000 - 1200 : 0;
        const time = Math.max(SHOW_TIME, length || 0);
        bars[current].style.transform = `scaleX(${Math.min(elapsed / time, 1)})`;
        if (elapsed >= time) select((current + 1) % sets.length);
        window.requestAnimationFrame(tick);
      } else {
        previous = 0;
      }
    };
    const wake = () => { if (!previous) window.requestAnimationFrame(tick); };

    tabs.forEach((tab, index) => tab.addEventListener('click', () => {
      select(index);
      const row = tab.parentElement; // en móvil el selector se desliza hasta el elegido
      row.scrollTo({ left: tab.offsetLeft - row.offsetLeft - 22, behavior: reducedMotion ? 'auto' : 'smooth' });
    }));
    pauseButton.addEventListener('click', () => { setPaused(!paused); wake(); });
    show.addEventListener('pointerenter', event => { hovering = event.pointerType === 'mouse'; });
    show.addEventListener('pointerleave', () => { hovering = false; });
    show.addEventListener('focusin', () => { hovering = true; });
    show.addEventListener('focusout', () => { hovering = false; });
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncVideo();
      if (onScreen) wake();
    }, { threshold: 0.15 }).observe(show);
    setPaused(paused);
    if (!reducedMotion) {
      loadSound().then(module => {
        sound = module;
        pauseButton.before(sound.createSoundButton('show-pause', () => { if (paused) { setPaused(false); wake(); } }));
        syncVideo();
      }).catch(() => {});
    }
  }

  /* Clientes: cada panel se apila sobre el anterior, que retrocede.
     Los valores persiguen al scroll con suavidad, así un golpe de rueda no se nota a saltos. */
  const clients = qsa('[data-client]').map(item => ({
    item,
    panel: qs('.client__panel', item),
    main: qs('.pieces__main', item),
    side: qs('.pieces__side', item),
    video: qs('video', item),
    enter: null,
    covered: null
  }));
  const stacking = window.matchMedia('(min-width: 861px) and (min-height: 620px)');
  if (clients.length && !reducedMotion) {
    clients.forEach(client => {
      client.shade = document.createElement('span');
      client.shade.className = 'client__shade';
      client.panel.append(client.shade);
    });

    // Solo se reproduce el panel que se está viendo; los tapados descansan.
    let playing = null;
    const start = client => (client.rotator ? client.rotator.start() : client.video.play().catch(() => {}));
    const stop = client => (client.rotator ? client.rotator.stop() : client.video.pause());
    const playOnly = next => {
      if (next === playing) return;
      if (playing) stop(playing);
      playing = next;
      if (playing) start(playing);
    };

    const clamp01 = value => Math.min(1, Math.max(0, value));
    let vh = 0;
    let stick = 0;
    let step = 1;
    const measure = () => {
      vh = window.innerHeight;
      stick = parseFloat(getComputedStyle(clients[0].item).top) || 0;
      step = clients[0].item.offsetHeight || 1;
    };
    const paint = ({ panel, main, side, shade, enter, covered }) => {
      panel.style.transform = covered ? `scale(${(1 - covered * 0.06).toFixed(4)})` : '';
      shade.style.opacity = (covered * 0.32).toFixed(3);
      main.style.transform = enter ? `translate3d(0, ${(enter * 40).toFixed(1)}px, 0)` : '';
      side.style.transform = enter ? `translate3d(0, ${(enter * 120).toFixed(1)}px, 0)` : '';
    };

    let frame = 0;
    let before = 0;
    const update = now => {
      frame = 0;
      const ease = before ? 1 - Math.exp(-Math.min(now - before, 50) / 85) : 0.18;
      before = now;
      const tops = clients.map(({ item }) => item.getBoundingClientRect().top);
      let moving = false;
      clients.forEach((client, index) => {
        const enter = stacking.matches ? clamp01((tops[index] - stick) / (vh - stick)) : 0;
        const covered = stacking.matches && index < clients.length - 1 ? clamp01(1 - (tops[index + 1] - stick) / step) : 0;
        if (enter === client.enter && covered === client.covered) return;
        // Fuera de la vista no hace falta suavizar.
        const away = client.enter === null || tops[index] > vh * 1.3 || tops[index] < -step;
        const follow = (from, to) => (away || Math.abs(to - from) < 0.0015 ? to : from + (to - from) * ease);
        client.enter = follow(client.enter, enter);
        client.covered = follow(client.covered, covered);
        if (client.enter !== enter || client.covered !== covered) moving = true;
        paint(client);
      });

      const front = tops.filter(top => top < vh * 0.6).length - 1;
      const inView = front >= 0 && tops[front] + clients[front].item.offsetHeight > vh * 0.2;
      playOnly(inView ? clients[front] : null);
      if (inView && clients[front + 1] && !clients[front + 1].warm) {
        clients[front + 1].warm = true;
        clients[front + 1].video.preload = 'auto';
      }

      if (moving) frame = window.requestAnimationFrame(update);
      else before = 0;
    };
    const wakeClients = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener('scroll', wakeClients, { passive: true });
    window.addEventListener('resize', () => { measure(); wakeClients(); }, { passive: true });
    measure();
    wakeClients();

    const stack = clients[0].item.parentElement;
    new IntersectionObserver(([entry]) => stack.classList.toggle('is-near', entry.isIntersecting), { rootMargin: '50% 0px' }).observe(stack);

    // Las piezas de cada panel rotan mientras está delante. Se prepara al acercarse.
    new IntersectionObserver(async ([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const { loadShowcase, createRotator, createControls } = await import(new URL('assets/js/rotator.js', siteRoot).href);
      const showcase = await loadShowcase();
      const setAllPaused = value => clients.forEach(({ rotator, controls }) => { rotator?.setPaused(value); controls?.setPaused(value); });
      clients.forEach(client => {
        const data = showcase[client.item.dataset.client];
        if (!data?.videos?.length) return;
        client.rotator = createRotator({ main: client.main, sides: [...client.side.children], data });
        client.controls = createControls({ name: qs('.client__name', client.item).textContent, onPause: setAllPaused, onNext: client.rotator.next });
        qs('.client__actions', client.item).append(client.controls.box);
        const pieces = client.main.parentElement;
        pieces.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') client.rotator.hold(true); });
        pieces.addEventListener('pointerleave', () => client.rotator.hold(false));
      });
      if (playing) start(playing);
    }, { rootMargin: '100% 0px' }).observe(clients[0].item.parentElement);
  }

  /* Archivo: cada reel se reproduce al pasar el cursor */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion) {
    qsa('[data-hover-video]').forEach(video => {
      const card = video.closest('a') || video;
      card.addEventListener('pointerenter', () => {
        video.play().catch(() => {});
        loadSound().then(sound => { if (!video.paused) sound.speak(card, video); }).catch(() => {});
      });
      card.addEventListener('pointerleave', () => {
        video.pause();
        loadSound().then(sound => sound.quiet(card)).catch(() => {});
      });
    });
  }

  /* Showreel modal */
  const modal = qs('#showreel-modal');
  const modalOpen = qs('[data-open-showreel]');
  const modalClose = qs('[data-close-showreel]');
  let lastFocused = null;
  const closeModal = () => {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    lastFocused?.focus();
  };
  const openModal = () => {
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    modalClose?.focus();
  };
  modalOpen?.addEventListener('click', openModal);
  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  modal?.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(el => !el.hasAttribute('disabled'));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* Project filters */
  const filterButtons = qsa('[data-filter]');
  const filterCards = qsa('[data-project-tags]');
  const filterEmpty = qs('.filter-empty');
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      const applyFilter = () => {
        filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        let visible = 0;
        filterCards.forEach(card => {
          const tags = (card.dataset.projectTags || '').split(' ');
          const show = filter === 'all' || tags.includes(filter);
          card.classList.toggle('is-hidden', !show);
          if (show) visible += 1;
        });
        filterEmpty?.classList.toggle('is-visible', visible === 0);
      };
      if (document.startViewTransition && !reducedMotion) {
        // Cada tarjeta viaja a su nuevo lugar en vez de saltar.
        filterCards.forEach((card, index) => { card.style.viewTransitionName = `caso-${index}`; });
        document.startViewTransition(applyFilter).finished.finally(() => {
          filterCards.forEach(card => { card.style.viewTransitionName = ''; });
        });
      } else {
        applyFilter();
      }
    });
  });

  /* Multi-step project form with enhanced security & validation */
  const form = qs('#project-form');
  if (form) {
    const formInitTime = performance.now();
    const steps = qsa('.form-step', form);
    const progressBars = qsa('.form-progress__bar');
    const success = qs('.form-success', form);
    let current = 0;

    const setStep = index => {
      current = Math.max(0, Math.min(steps.length - 1, index));
      steps.forEach((step, i) => step.classList.toggle('is-active', i === current));
      progressBars.forEach((bar, i) => bar.classList.toggle('is-active', i <= current));
      const heading = qs('h2', steps[current]);
      const liveRegion = qs('#form-progress-live');
      if (liveRegion && heading) {
        liveRegion.textContent = `Paso ${current + 1} de ${steps.length}: ${heading.textContent}`;
      }
      heading?.focus?.();
      window.scrollTo({ top: Math.max(0, form.offsetTop - 110), behavior: reducedMotion ? 'auto' : 'smooth' });
    };

    const validateStep = () => {
      const step = steps[current];
      let valid = true;
      const groups = qsa('[data-required-group]', step);
      groups.forEach(group => {
        const checked = qs('input:checked', group);
        const error = qs('.field-error', group);
        if (!checked) {
          valid = false;
          if (error) error.textContent = 'Selecciona al menos una opción.';
        } else if (error) error.textContent = '';
      });
      qsa('[required]', step).forEach(field => {
        const error = field.closest('.field')?.querySelector('.field-error');
        if (!field.checkValidity()) {
          valid = false;
          field.setAttribute('aria-invalid', 'true');
          if (error) error.textContent = field.validationMessage || 'Completa este campo.';
        } else {
          field.removeAttribute('aria-invalid');
          if (error) error.textContent = '';
        }
      });
      return valid;
    };

    const populateSummary = () => {
      const data = new FormData(form);
      const getAll = name => data.getAll(name).filter(Boolean).join(', ') || 'No indicado';
      const set = (id, value) => { const node = qs(id); if (node) node.textContent = value || 'No indicado'; };
      set('#summary-build', getAll('build'));
      set('#summary-challenge', getAll('challenge'));
      set('#summary-business', data.get('business'));
      set('#summary-services', getAll('services'));
      set('#summary-date', data.get('date'));
      set('#summary-contact', `${data.get('name') || ''} · ${data.get('email') || ''}`);
    };

    qsa('[data-next]', form).forEach(button => button.addEventListener('click', () => {
      if (!validateStep()) return;
      if (current === steps.length - 2) populateSummary();
      setStep(current + 1);
    }));
    qsa('[data-prev]', form).forEach(button => button.addEventListener('click', () => setStep(current - 1)));

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validateStep()) return;

      const data = new FormData(form);
      /* Honeypot check for spam bots */
      if (data.get('_honey')) return;
      /* Minimum timestamp check (prevents automated instant submission) */
      if (performance.now() - formInitTime < 2800) {
        alert('Por favor tómate un momento para verificar tu información antes de enviar.');
        return;
      }

      const getAll = name => data.getAll(name).filter(Boolean).join(', ') || 'No indicado';
      const lines = [
        'Hola Picsell, quiero iniciar un proyecto.',
        '',
        `Necesidad principal: ${getAll('needs')}`,
        `Negocio: ${data.get('business_name') || 'No indicado'}`,
        `Sector: ${data.get('business_sector') || 'No indicado'}`,
        `Reto: ${data.get('challenge') || 'No indicado'}`,
        `Fecha estimada: ${data.get('date') || 'No indicada'}`,
        '',
        `Nombre: ${data.get('name') || 'No indicado'}`,
        `Correo: ${data.get('email') || 'No indicado'}`,
        `Teléfono: ${data.get('phone') || 'No indicado'}`
      ];
      const whatsappNumber = siteConfig.whatsappE164 || form.dataset.whatsappNumber || '584147035317';
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
      const fallback = qs('#whatsapp-fallback');
      if (fallback) fallback.href = whatsappUrl;

      const submitBtn = qs('button[type="submit"]', form);
      if (submitBtn) {
        submitBtn.disabled = true;
        window.setTimeout(() => { submitBtn.disabled = false; }, 6000);
      }

      steps[current].classList.remove('is-active');
      success?.classList.add('is-visible');
      progressBars.forEach(bar => bar.classList.add('is-active'));

      const opened = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      if (!opened && fallback) fallback.focus();
      form.reset();
    });
  }

  /* Dynamic Rendering: Team (`renderTeam`) */
  const renderTeam = () => {
    const teamContainer = qs('[data-render-team]');
    if (!teamContainer) return;
    const activeMembers = teamMembers.filter(m => m.active && m.name && m.role && m.image);
    
    if (activeMembers.length > 0) {
      teamContainer.innerHTML = `
        <div class="team-grid">
          ${activeMembers.map(m => `
            <article class="team-card">
              <figure class="team-card__image">
                <img src="${getPrefix()}${m.image}" alt="${m.alt || m.name}" loading="lazy" decoding="async">
              </figure>
              <div class="team-card__content">
                <h3 class="team-card__name">${m.name}</h3>
                <span class="team-card__role">${m.role}</span>
                ${m.shortBio || m.bio ? `<p class="team-card__bio">${m.shortBio || m.bio}</p>` : ''}
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } else {
      /* Introducción general y áreas principales cuando aún no hay perfiles individuales cargados */
      teamContainer.innerHTML = `
        <div class="team-intro-layout">
          <div class="team-intro__text">
            <h3 class="display-md">Cinco áreas que trabajan juntas.</h3>
            <p class="lead">Todas participan en cada proyecto y todas conocen tu negocio.</p>
          </div>
          <div class="team-areas-grid">
            <div class="team-area">
              <h3>Estrategia y Dirección</h3>
              <p>Investiga tu mercado y define qué decir, a quién y cómo.</p>
            </div>
            <div class="team-area">
              <h3>Creatividad y Copywriting</h3>
              <p>Escribe ideas de campaña, guiones, textos y anuncios.</p>
            </div>
            <div class="team-area">
              <h3>Producción Audiovisual</h3>
              <p>Graba, fotografía, edita y anima el contenido.</p>
            </div>
            <div class="team-area">
              <h3>Diseño e Identidad</h3>
              <p>Diseña publicaciones, carruseles, historias y anuncios.</p>
            </div>
            <div class="team-area">
              <h3>Publicidad Digital</h3>
              <p>Configura y sigue las campañas en Instagram y Facebook.</p>
            </div>
          </div>
        </div>
      `;
    }
  };
  renderTeam();

  /* Perfil real de Instagram (últimas publicaciones) */
  const renderInstagramFeed = () => {
    const handle = siteConfig.instagram.replace(/\/$/, '').split('/').pop();
    qsa('[data-render-instagram-feed]').forEach(container => {
      container.innerHTML = `
        <div class="instagram-live">
          <div class="instagram-live__copy">
            <h2 class="display-md">Lo último en nuestro Instagram.</h2>
            <p class="lead">Trabajos recientes, grabaciones y detrás de cámaras.</p>
            <a href="${siteConfig.instagram}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost">Seguir en Instagram</a>
          </div>
          <div class="instagram-live__frame">
            <iframe class="instagram-frame" src="https://www.instagram.com/${handle}/embed/" title="Últimas publicaciones de Picsell en Instagram" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>
          </div>
        </div>`;
    });
  };
  renderInstagramFeed();

  /* Page Navigation & Back Button (`initPageNavigation`) */
  const initPageNavigation = () => {
    qsa('.btn-back').forEach(link => link.addEventListener('click', event => {
      let sameSite = false;
      try { sameSite = new URL(document.referrer).origin === window.location.origin; } catch (_) {}
      if (!sameSite || window.history.length < 2) return; // sigue el enlace normal
      event.preventDefault();
      window.history.back();
    }));

    const navContainer = qs('[data-page-navigation]');
    if (!navContainer) return;

    const pageType = navContainer.getAttribute('data-page-navigation');
    const prefix = getPrefix();

    if (pageType === 'case-study') {
      const activeProjects = projects.filter(p => p.active !== false);
      const currentSlug = new URLSearchParams(window.location.search).get('slug');
      const currentIndex = activeProjects.findIndex(p => p.id === currentSlug);
      if (currentIndex !== -1 && activeProjects.length > 1) {
        const prevIndex = (currentIndex - 1 + activeProjects.length) % activeProjects.length;
        const nextIndex = (currentIndex + 1) % activeProjects.length;
        const prevProject = activeProjects[prevIndex];
        const nextProject = activeProjects[nextIndex];

        navContainer.innerHTML = `
          <nav aria-label="Navegación entre proyectos" class="page-navigation">
            <a href="${prefix}${prevProject.slug}" class="page-nav__link page-nav__link--prev">
              <span class="page-nav__label">Proyecto anterior</span>
              <span class="page-nav__title">
                ${prevProject.name}
              </span>
            </a>
            <a href="${prefix}${nextProject.slug}" class="page-nav__link page-nav__link--next">
              <span class="page-nav__label">Siguiente proyecto</span>
              <span class="page-nav__title">
                ${nextProject.name}
              </span>
            </a>
          </nav>
        `;
      }
    } else if (pageType === 'internal') {
      const pages = [
        { name: 'Inicio', url: `${prefix}index.html`, desc: 'Portafolio & Propuesta' },
        { name: 'Proyectos', url: `${prefix}proyectos/index.html`, desc: 'Catálogo de casos' },
        { name: 'Estudio', url: `${prefix}estudio.html`, desc: 'Metodología & Equipo' },
        { name: 'Servicios', url: `${prefix}servicios.html`, desc: 'Capacidades creativas' },
        { name: 'Iniciar Proyecto', url: `${prefix}iniciar-proyecto.html`, desc: 'Consulta & Cotización' },
        { name: 'Privacidad', url: `${prefix}legal.html`, desc: 'Información legal' }
      ];
      const currentPath = window.location.pathname.split('/').pop() || 'estudio.html';
      const isProyectosDir = window.location.pathname.includes('proyectos/');
      const currentIndex = pages.findIndex(p => {
        if (isProyectosDir) return p.name === 'Proyectos';
        if (currentPath === 'index.html' || currentPath === '') return p.name === 'Inicio';
        return p.url.endsWith(currentPath);
      });
      if (currentIndex !== -1 && pages.length > 1) {
        const prevIndex = (currentIndex - 1 + pages.length) % pages.length;
        const nextIndex = (currentIndex + 1) % pages.length;
        const prevPage = pages[prevIndex];
        const nextPage = pages[nextIndex];

        navContainer.innerHTML = `
          <nav aria-label="Navegación del sitio" class="page-navigation">
            <a href="${prevPage.url}" class="page-nav__link page-nav__link--prev">
              <span class="page-nav__label">Sección anterior</span>
              <span class="page-nav__title">
                ${prevPage.name}
              </span>
            </a>
            <a href="${nextPage.url}" class="page-nav__link page-nav__link--next">
              <span class="page-nav__label">Siguiente sección</span>
              <span class="page-nav__title">
                ${nextPage.name}
              </span>
            </a>
          </nav>
        `;
      }
    }
  };
  initPageNavigation();

  /* Floating WhatsApp Button (`initFloatingWhatsApp`) */
  const initFloatingWhatsApp = () => {
    const floatingBtn = qs('.floating-whatsapp');
    if (!floatingBtn) return;
    const footer = qs('.site-footer');
    const finalCtaNode = qs('.final-cta');

    const updateFloating = () => {
      const scrollY = window.scrollY;
      const triggerTop = window.innerHeight * 0.22;
      let hideNearBottom = false;
      
      if (footer) {
        const footerRect = footer.getBoundingClientRect();
        if (footerRect.top < window.innerHeight + 80) hideNearBottom = true;
      }
      if (finalCtaNode) {
        const ctaRect = finalCtaNode.getBoundingClientRect();
        if (ctaRect.top < window.innerHeight - 20 && ctaRect.bottom > 0) hideNearBottom = true;
      }

      const shouldShow = scrollY > triggerTop && !hideNearBottom;
      floatingBtn.classList.toggle('is-visible', shouldShow);
    };

    onScroll(updateFloating);
  };
  initFloatingWhatsApp();

  /* Servicios: un panel abierto a la vez, con una pieza real al lado */
  const serviceRows = qsa('.service-row');
  const serviceShots = qsa('[data-service-shot]');
  serviceRows.forEach((row, index) => {
    qs('.service-row__trigger', row).addEventListener('click', () => {
      const open = !row.classList.contains('is-open');
      serviceRows.forEach(other => {
        const active = open && other === row;
        other.classList.toggle('is-open', active);
        qs('.service-row__trigger', other).setAttribute('aria-expanded', String(active));
      });
      if (open) {
        serviceShots.forEach((shot, i) => {
          shot.classList.toggle('is-leaving', shot.classList.contains('is-active') && i !== index);
          shot.classList.toggle('is-active', i === index);
        });
      }
    });
  });

  /* Archivo: arrastre con inercia en escritorio; en táctil manda el scroll nativo */
  const archive = qs('.archive__viewport');
  if (archive) {
    let startX = 0;
    let startScroll = 0;
    let lastX = 0;
    let lastTime = 0;
    let speed = 0;
    let glide = 0;
    let pressed = false;
    let moved = false;
    archive.addEventListener('dragstart', event => event.preventDefault());
    archive.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      window.cancelAnimationFrame(glide);
      pressed = true;
      moved = false;
      speed = 0;
      startX = lastX = event.clientX;
      lastTime = event.timeStamp;
      startScroll = archive.scrollLeft;
    });
    window.addEventListener('pointermove', event => {
      if (!pressed) return;
      const distance = event.clientX - startX;
      if (Math.abs(distance) > 5 && !moved) { moved = true; archive.classList.add('is-dragging'); }
      if (!moved) return;
      archive.scrollLeft = startScroll - distance;
      const elapsed = Math.max(event.timeStamp - lastTime, 1);
      speed = speed * 0.6 + ((lastX - event.clientX) / elapsed) * 0.4;
      lastX = event.clientX;
      lastTime = event.timeStamp;
    });
    const release = event => {
      if (!pressed) return;
      pressed = false;
      archive.classList.remove('is-dragging');
      if (!moved || reducedMotion || event.timeStamp - lastTime > 80) return;
      let previous = performance.now();
      const step = now => {
        const elapsed = Math.min(now - previous, 32);
        previous = now;
        archive.scrollLeft += speed * elapsed;
        speed *= Math.exp(-elapsed / 325);
        if (Math.abs(speed) > 0.02) glide = window.requestAnimationFrame(step);
      };
      glide = window.requestAnimationFrame(step);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    // Soltar tras arrastrar no debe abrir el enlace.
    archive.addEventListener('click', event => {
      if (moved) { event.preventDefault(); moved = false; }
    }, true);
    archive.addEventListener('wheel', () => window.cancelAnimationFrame(glide), { passive: true });
  }

  /* Global keyboard behavior */
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeModal();
      closeMenu();
    }
  });

  /* Current year */
  qsa('[data-year]').forEach(node => { node.textContent = new Date().getFullYear(); });
})();
