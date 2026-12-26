/**
 * Fuente única de datos de los clientes.
 *
 * 1. Datos locales: assets/data/default-content.json (textos) y
 *    assets/data/media-manifest.json (archivos de assets/media/<cliente>/).
 * 2. Firestore por REST. No se carga el SDK de Firebase: la web solo lee
 *    contenido público y así se ahorran cientos de KB por visita.
 *
 * Si Firestore falla o tarda, la página sigue funcionando con lo local.
 */
import { firebaseConfig } from './firebase-config.js';

const SITE_ROOT = new URL('../../', import.meta.url);
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;
const REMOTE_TIMEOUT_MS = 10000;

/** Convierte rutas del sitio en URL válidas y descarta esquemas no seguros. */
export function resolveUrl(value) {
  if (!value || typeof value !== 'string') return '';
  // Los datos antiguos pueden guardar rutas absolutas del repositorio (/NEXO-AC/... o /picsell/...).
  const path = value.trim().replace(/^\/(?:NEXO-AC|picsell)\//i, '').replace(/^\/(?!\/)/, '');
  try {
    const url = new URL(path, SITE_ROOT);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Solo Firestore tiene límite de tiempo: lo local es imprescindible. */
async function fetchRemote(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS);
  try {
    return await fetchJson(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const loadLocal = path => fetchJson(new URL(path, SITE_ROOT)).catch(error => {
  console.warn(`No se pudo leer ${path}`, error);
  return null;
});

/* Firestore REST devuelve valores tipados: { stringValue: "..." } */
function decodeValue(value) {
  const [type, raw] = Object.entries(value)[0];
  if (type === 'arrayValue') return (raw.values || []).map(decodeValue);
  if (type === 'mapValue') return decodeFields(raw.fields);
  if (type === 'integerValue' || type === 'doubleValue') return Number(raw);
  if (type === 'nullValue') return null;
  return raw;
}
const decodeFields = (fields = {}) =>
  Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
const decodeDoc = document => ({ id: document.name.split('/').pop(), ...decodeFields(document.fields) });

const byOrder = (a, b) => (Number(a.order) || 0) - (Number(b.order) || 0);

/** Textos y archivos locales de un cliente. */
export async function getLocalClient(slug) {
  const [content, manifest] = await Promise.all([
    loadLocal('assets/data/default-content.json'),
    loadLocal('assets/data/media-manifest.json')
  ]);
  const client = (content?.clients || []).find(item => item.slug === slug && item.status === 'published') || null;
  return { client, publications: manifest?.[slug] || [] };
}

/** Ficha publicada en Firestore, o null si no existe o no responde. */
export async function getRemoteClient(slug) {
  try {
    const client = decodeDoc(await fetchRemote(`${FIRESTORE}/clients/${encodeURIComponent(slug)}`));
    return client.status === 'published' ? client : null;
  } catch (error) {
    console.warn('Ficha no disponible en Firestore; se usa la local.', error);
    return null;
  }
}

/**
 * Publicaciones publicadas en Firestore.
 * El filtro por status es obligatorio: las reglas de seguridad rechazan
 * (403) cualquier consulta que pudiera devolver borradores.
 */
export async function getRemotePublications(slug) {
  try {
    const rows = await fetchRemote(`${FIRESTORE}/clients/${encodeURIComponent(slug)}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'publications' }],
          where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } }
        }
      })
    });
    return rows.filter(row => row.document).map(row => decodeDoc(row.document))
      .filter(pub => !pub.placements?.length || pub.placements.includes('clientGallery'))
      .sort(byOrder);
  } catch (error) {
    console.warn('Publicaciones no disponibles en Firestore.', error);
    return [];
  }
}

/**
 * Los campos vacíos de Firestore no pisan los datos locales. Tampoco una ficha
 * que nadie ha editado desde la carga inicial: ahí el texto local es más nuevo.
 */
export function mergeClient(local, remote) {
  if (!local || !remote) return remote || local;
  if (remote.createdAt && remote.createdAt === remote.updatedAt) return local;
  const filled = Object.entries(remote).filter(([, value]) => value !== '' && value != null && !(Array.isArray(value) && !value.length));
  return { ...local, ...Object.fromEntries(filled) };
}
