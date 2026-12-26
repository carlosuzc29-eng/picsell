/**
 * Piezas de la galería de cada cliente: imagen, video o publicación de Instagram.
 * Se crean con nodos del DOM (no con HTML en texto) para que ningún dato
 * externo pueda inyectar código.
 */
import { resolveUrl } from './content-service.js';

const el = (tag, className, props = {}) => {
  const node = Object.assign(document.createElement(tag), props);
  if (className) node.className = className;
  return node;
};

/** "9:16", "9/16" o 0.56 -> 0.5625. */
export function parseRatio(value, fallback = 0.8) {
  const match = String(value ?? '').match(/^\s*([\d.]+)\s*(?:[:/x]\s*([\d.]+))?\s*$/);
  const ratio = match ? Number(match[1]) / Number(match[2] || 1) : 0;
  return ratio > 0 && Number.isFinite(ratio) ? ratio : fallback;
}

/** URL de inserción de una publicación o reel, o '' si el enlace no lo es. */
export function instagramEmbedUrl(value) {
  const match = String(value || '').match(/^https?:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/i);
  return match ? `https://www.instagram.com/${match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase()}/${match[2]}/embed/` : '';
}

/** URL de inserción del perfil (muestra sus últimas publicaciones). */
export function instagramProfileEmbedUrl(value) {
  const match = String(value || '').match(/^https?:\/\/(?:www\.)?instagram\.com\/([\w.]+)\/?(?:[?#]|$)/i);
  return match ? `https://www.instagram.com/${match[1]}/embed/` : '';
}

export function createInstagramFrame(src, title) {
  return el('iframe', 'instagram-frame', { src, title, loading: 'lazy', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' });
}

function createVideo(pub, src, label) {
  const frame = el('div', 'media-frame media-frame--video');
  const video = el('video', '', { src, preload: 'none', playsInline: true, loop: true });
  video.setAttribute('aria-label', label);
  const poster = resolveUrl(pub.posterUrl || pub.thumbnailUrl);
  if (poster) video.poster = poster;
  else video.preload = 'metadata';

  const button = el('button', 'media-frame__play-btn', { type: 'button' });
  button.setAttribute('aria-label', `Reproducir: ${label}`);
  button.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  button.addEventListener('click', () => {
    video.play().catch(error => console.warn('No se pudo reproducir el video', error));
    video.focus();
  });

  video.addEventListener('play', () => {
    document.querySelectorAll('.media-frame video').forEach(other => { if (other !== video) other.pause(); });
    video.controls = true;
    frame.classList.add('is-playing');
  });
  // Al salir de pantalla se pausa; los controles nativos permiten continuar.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) video.pause(); }).observe(video);
  }
  frame.append(video, button);
  return frame;
}

/** Devuelve un <figure> listo para insertar, o null si la pieza no tiene medio. */
export function createGalleryItem(pub, client) {
  const label = pub.altText || pub.title || `Pieza para ${client.name}`;
  const videoSrc = resolveUrl(pub.videoUrl);
  const imageSrc = resolveUrl(pub.imageUrl || pub.posterUrl || pub.thumbnailUrl);
  const embed = instagramEmbedUrl(pub.instagramUrl);
  const figure = el('figure', 'gallery-item');
  let ratio = parseRatio(pub.aspectRatio);

  if (videoSrc) {
    figure.append(createVideo(pub, videoSrc, label));
  } else if (imageSrc) {
    const frame = el(embed ? 'a' : 'div', 'media-frame');
    if (embed) Object.assign(frame, { href: pub.instagramUrl, target: '_blank', rel: 'noopener noreferrer' });
    const image = el('img', '', { src: imageSrc, alt: label, loading: 'lazy', decoding: 'async' });
    image.addEventListener('error', () => figure.remove());
    frame.append(image);
    figure.append(frame);
  } else if (embed) {
    figure.classList.add('gallery-item--instagram');
    ratio = 0.66;
    figure.append(createInstagramFrame(embed, `Publicación de ${client.name} en Instagram`));
  } else {
    return null;
  }
  figure.style.setProperty('--ratio', ratio.toFixed(4));
  return figure;
}
