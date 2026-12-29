/** Página de cada cliente: proyectos/detalle.html?slug=<cliente> */
import { getLocalClient, getRemoteClient, getRemotePublications, mergeClient, resolveUrl } from './content-service.js';
import { createControls, createImage, createRotator, createVideo, loadShowcase } from './rotator.js';
import { createGalleryItem, createInstagramFrame, instagramEmbedUrl, instagramProfileEmbedUrl } from './media-frame.js';

const byId = id => document.getElementById(id);
const slug = (new URLSearchParams(window.location.search).get('slug') || '').trim().toLowerCase();
const shown = new Set();

function showState(state) {
  byId('loading-state').hidden = state !== 'loading';
  byId('error-state').hidden = state !== 'error';
  byId('client-content').hidden = state !== 'ready';
}

function setText(id, text) {
  const node = byId(id);
  node.textContent = text || '';
  node.hidden = !text;
}

function renderClient(client) {
  const summary = client.shortDescription || client.summary;
  const sector = client.industry || client.category;
  document.title = `${client.name} | Caso de estudio | Picsell`;
  document.querySelector('meta[name="description"]').content = summary || document.title;
  byId('canonical-link').href = `${window.location.origin}${window.location.pathname}?slug=${slug}`;

  // Solo las marcas con logo en styles.css (--logo) muestran el espacio.
  const logo = byId('client-logo');
  logo.classList.add(`client-logo--${slug}`);
  logo.hidden = !getComputedStyle(logo).getPropertyValue('--logo').trim();

  setText('breadcrumb-name', client.name);
  setText('client-title', client.name);
  setText('client-category-label', ['Caso de estudio', client.category].filter(Boolean).join(' · '));
  setText('meta-services', client.services?.length ? `Servicios: ${client.services.join(' · ')}` : '');
  setText('meta-sector', sector ? `Sector: ${sector}` : '');
  setText('meta-location', client.location ? `Ubicación: ${client.location}` : '');
  setText('client-summary', summary);
  setText('client-work', client.longDescription || client.workDeveloped || client.challenge);
}

/** Muestra una portada solo cuando ya cargó: nunca aparece una imagen rota. */
function renderCover(source, client) {
  const url = resolveUrl(source);
  const cover = byId('client-cover-img');
  if (!url || cover.src === url) return;
  const image = new Image();
  image.onload = () => {
    cover.src = url;
    cover.alt = `Portada del proyecto ${client.name}`;
    cover.hidden = false;
  };
  image.src = url;
}

/** Las piezas del cliente rotando sobre su color. Devuelve false si no tiene piezas preparadas. */
async function renderRotator(client) {
  const data = (await loadShowcase())[slug];
  if (!data?.videos?.length || data.pieces.length < 5) return false;
  const holder = document.querySelector('.case-hero__cover');
  const span = (className, ...children) => {
    const node = document.createElement('span');
    node.className = className;
    node.append(...children);
    return node;
  };
  // Al empezar, ninguna pieza repite el reel del centro.
  const first = data.pieces.filter(piece => piece.video !== 0).slice(0, 4);
  const slots = first.map(piece => span('slot', createImage(piece)));
  const main = span('pieces__main', createVideo(data.videos[0]));
  const extra = span('pieces__side pieces__side--extra', ...slots.slice(2));
  const pieces = span('pieces', extra, main, span('pieces__side', ...slots.slice(0, 2)));
  // La columna extra no se ve en móvil: allí no participa en la rotación.
  const wide = !window.matchMedia('(max-width: 860px)').matches;
  const rotator = createRotator({ main, sides: wide ? [slots[0], slots[2], slots[1], slots[3]] : slots.slice(0, 2), data });
  const controls = createControls({
    name: client.name,
    onPause: value => { rotator.setPaused(value); controls.setPaused(value); },
    onNext: rotator.next
  });
  pieces.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') rotator.hold(true); });
  pieces.addEventListener('pointerleave', () => rotator.hold(false));
  holder.classList.add('case-hero__cover--rotator', `brand--${slug}`);
  holder.replaceChildren(pieces, controls.box);
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? rotator.start() : rotator.stop()), { threshold: 0.2 }).observe(holder);
  return true;
}

function addPublications(publications, client) {
  const container = byId('publications-container');
  publications.forEach(pub => {
    const key = resolveUrl(pub.videoUrl || pub.imageUrl) || instagramEmbedUrl(pub.instagramUrl);
    if (!key || shown.has(key)) return;
    const item = createGalleryItem(pub, client);
    if (!item) return;
    shown.add(key);
    container.append(item);
  });
  byId('publications-section').hidden = !container.childElementCount;
}

function renderInstagram(client) {
  const profile = client.instagramUrl || client.instagramProfileUrl;
  const embed = instagramProfileEmbedUrl(profile);
  const section = byId('instagram-section');
  section.hidden = !embed;
  if (!embed) return;
  byId('instagram-link').href = profile.split('?')[0];
  const holder = byId('instagram-profile');
  if (holder.firstElementChild?.src === embed) return;
  // El enlace cubre el marco: sin él, Instagram se queda con el scroll al pasar por encima.
  const link = Object.assign(document.createElement('a'), { className: 'instagram-live__link', href: profile.split('?')[0], target: '_blank', rel: 'noopener noreferrer' });
  link.setAttribute('aria-label', `Abrir ${client.name} en Instagram`);
  holder.replaceChildren(createInstagramFrame(embed, `Últimas publicaciones de ${client.name} en Instagram`), link);
}

async function init() {
  if (!/^[a-z0-9-]+$/.test(slug)) return showState('error');

  // Se piden a la vez, pero lo local se pinta sin esperar a Firestore.
  const remoteClientRequest = getRemoteClient(slug);
  const remotePublicationsRequest = getRemotePublications(slug);

  const local = await getLocalClient(slug);
  if (local.client) {
    renderClient(local.client);
    addPublications(local.publications, local.client);
    renderInstagram(local.client);
    showState('ready');
  }
  const rotating = local.client ? await renderRotator(local.client) : false;
  if (local.client && !rotating) renderCover(local.client.coverImage, local.client);

  const remote = await remoteClientRequest;
  const client = mergeClient(local.client, remote);
  if (!client) return showState('error');
  renderClient(client);
  // La carga inicial de Firestore apunta a assets/img/projects/, carpeta que nunca existió.
  if (remote && !rotating && !/\/assets\/img\/projects\//.test(remote.coverImageUrl)) renderCover(remote.coverImageUrl, client);
  if (!local.client) addPublications(local.publications, client);
  renderInstagram(client);
  showState('ready');
  addPublications(await remotePublicationsRequest, client);
}

init().catch(error => {
  console.error('No se pudo cargar el proyecto', error);
  if (byId('client-content').hidden) showState('error');
});
