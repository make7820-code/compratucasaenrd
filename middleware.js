// Vista previa (WhatsApp, Facebook, etc.) con la primera foto del vehículo.
// Va en la raíz del proyecto. Los visitantes normales ven la página como siempre.
export const config = { matcher: ['/detalle-vehiculo.html', '/detalle-vehiculo', '/og-foto'] };

const PROYECTO = 'compratucasaenrd-11e1a';
const API_KEY = 'AIzaSyDJjporsjk6QnY5HaHAU-8QfeCJvDsayyc'; // clave pública de la web
const ROBOTS = /whatsapp|facebookexternalhit|facebot|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|skypeuripreview|pinterest|googlebot|bingbot/i;

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const texto = (c) => c?.stringValue ?? c?.integerValue ?? c?.doubleValue ?? '';

async function leerVehiculo(id) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id || '')) return null;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/vehiculos/${id}?key=${API_KEY}`);
  if (!r.ok) return null;
  const f = (await r.json()).fields || {};
  return f.archivada?.booleanValue === true ? null : f;
}

const primeraFoto = (f) => (f.imagenes?.arrayValue?.values || [])
  .map((x) => x.stringValue || '')
  .find((u) => /^(https?:\/\/|data:image\/)/i.test(u));

export default async function middleware(request) {
  const url = new URL(request.url);
  const esFoto = url.pathname === '/og-foto';
  if (!esFoto && !ROBOTS.test(request.headers.get('user-agent') || '')) return; // persona: sigue normal

  const id = url.searchParams.get('id');
  const f = await leerVehiculo(id).catch(() => null);
  const foto = f && primeraFoto(f);

  if (esFoto) {
    if (!foto) return Response.redirect(new URL('/assets/mi-carro.png', url), 302);
    if (!foto.startsWith('data:')) return Response.redirect(foto, 302);
    // Foto guardada como texto: se convierte en imagen
    const m = foto.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,(.+)$/is);
    if (!m) return new Response('Formato no válido', { status: 404 });
    const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    return new Response(bytes, { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=3600' } });
  }

  if (!f) return;
  const titulo = texto(f.titulo) || ['marca', 'modelo', 'version', 'anio'].map((k) => texto(f[k])).filter(Boolean).join(' ') || 'Vehículo';
  const soloAlquiler = /alquiler/i.test(texto(f.oferta)) && !/venta/i.test(texto(f.oferta));
  const monto = Number(String((soloAlquiler && texto(f.precioAlquiler)) || texto(f.precio)).replace(/[^0-9.]/g, ''));
  const moneda = texto((soloAlquiler && f.monedaAlquiler) || f.moneda).toUpperCase() === 'USD' ? 'US$' : 'RD$';
  const precio = monto ? `${moneda} ${monto.toLocaleString('en-US')}` : 'Precio a consultar';
  const lugar = texto(f.ubicacion) || [texto(f.sector), texto(f.provincia)].filter(Boolean).join(', ');
  const nombre = esc(`${titulo} - ${precio}`);
  const desc = esc([lugar, 'Compra tu coche en RD'].filter(Boolean).join(' · '));
  const imagen = esc(`${url.origin}/og-foto?id=${id}`);

  return new Response(`<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>${nombre}</title>
<meta property="og:type" content="website">
<meta property="og:title" content="${nombre}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${imagen}">
<meta property="og:url" content="${esc(url.href)}">
<meta name="twitter:card" content="summary_large_image">
</head><body><h1>${nombre}</h1><img src="${imagen}" alt="${nombre}"></body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
