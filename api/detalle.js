// Sirve detalle.html con etiquetas Open Graph de la propiedad (miniatura en WhatsApp, Facebook, etc.)
// Los usuarios ven exactamente la misma página de siempre: el HTML se inyecta y el resto lo hace tu JS.
const fs = require('fs');
const path = require('path');

const PROJECT_ID = 'compratucasaenrd-11e1a';
const SITE = 'https://www.compratucasard.com';
const IMAGEN_POR_DEFECTO = SITE + '/assets/mi-logo.png';

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Convierte el formato REST de Firestore ({stringValue: ...}) a valores normales
function leerValor(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(leerValor);
  if ('mapValue' in v) return leerCampos(v.mapValue.fields || {});
  return null;
}
function leerCampos(fields) {
  const o = {};
  for (const k of Object.keys(fields)) o[k] = leerValor(fields[k]);
  return o;
}

async function obtenerPropiedad(id) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/propiedades/${encodeURIComponent(id)}`;
  const r = await fetch(url);
  if (!r.ok) return null;
  const doc = await r.json();
  const p = leerCampos(doc.fields || {});
  return p.archivada === true ? null : p;
}

// Mismo criterio de precio que detalle.html
function formatearPrecio(p) {
  const raw = p.precio || p.price || '';
  const moneda = String(p.moneda || p.currency || '').toUpperCase();
  const dolar = moneda === 'USD' || moneda === 'US$' || String(raw).toUpperCase().includes('USD') ||
    String(raw).includes('US$') || String(raw).trim().startsWith('$');
  const n = parseFloat(String(raw).replace(/[^0-9]/g, '')) || 0;
  if (!n) return '';
  return (dolar ? '$ ' : 'RD$ ') + n.toLocaleString('es-DO');
}

function construirMeta(p, id) {
  const tipo = p.tipo || p.type || 'Propiedad';
  const operacion = p.operacion || p.offer || 'Venta';
  const ubic = String(p.ubicacion || p.location || '').replace(/\s+-\s+.*$/, '').replace(/\s+/g, ' ').trim();
  const precio = formatearPrecio(p);
  const titulo = p.titulo || p.title || p.nombre || `${tipo} en ${operacion}`;

  const ogTitle = [titulo, precio].filter(Boolean).join(' · ');
  const ogDesc = [`${tipo} en ${operacion.toLowerCase()}`, ubic].filter(Boolean).join(' · ') +
    '. Mira fotos, video y ubicación en Compra tu casa en RD.';

  const imgs = Array.isArray(p.imagenes) ? p.imagenes.filter(Boolean) : [];
  const imagen = imgs[0] || p.image || IMAGEN_POR_DEFECTO;

  return `
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Compra tu casa en RD">
    <meta property="og:title" content="${esc(ogTitle)}">
    <meta property="og:description" content="${esc(ogDesc)}">
    <meta property="og:image" content="${esc(imagen)}">
    <meta property="og:image:alt" content="${esc(titulo)}">
    <meta property="og:url" content="${esc(`${SITE}/detalle.html?id=${id}`)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(ogTitle)}">
    <meta name="twitter:description" content="${esc(ogDesc)}">
    <meta name="twitter:image" content="${esc(imagen)}">
    <meta name="description" content="${esc(ogDesc)}">`;
}

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '').trim();
  let html = fs.readFileSync(path.join(process.cwd(), 'detalle.html'), 'utf8');

  if (/^[A-Za-z0-9_-]{5,60}$/.test(id)) {
    try {
      const prop = await obtenerPropiedad(id);
      if (prop) {
        const meta = construirMeta(prop, id);
        const titulo = prop.titulo || prop.title || prop.nombre;
        if (titulo) html = html.replace(/<title>[^<]*<\/title>/i, `<title>${esc(titulo)} | Compra tu casa en RD</title>`);
        html = html.replace(/<\/title>/i, '</title>' + meta);
      }
    } catch (e) {
      // Si algo falla, se sirve la página normal sin miniatura
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).send(html);
};
