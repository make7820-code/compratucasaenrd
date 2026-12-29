// Vista previa (WhatsApp, Facebook, etc.) con la primera foto del vehículo.
// Va en la raíz del proyecto. Los visitantes normales ven la página como siempre.
export const config = { matcher: ['/detalle-vehiculo.html', '/detalle-vehiculo', '/agente-vehiculos.html', '/agente-vehiculos', '/agente.html', '/agente', '/og-foto'] };

const PROYECTO = 'compratucasaenrd-11e1a';
const API_KEY = 'AIzaSyDJjporsjk6QnY5HaHAU-8QfeCJvDsayyc'; // clave pública de la web
const ROBOTS = /whatsapp|facebookexternalhit|facebot|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|skypeuripreview|pinterest|googlebot|bingbot/i;

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const texto = (c) => c?.stringValue ?? c?.integerValue ?? c?.doubleValue ?? '';

async function leer(coleccion, id) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id || '')) return null;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/${coleccion}/${id}?key=${API_KEY}`);
  if (!r.ok) return null;
  return (await r.json()).fields || {};
}

async function leerVehiculo(id) {
  const f = await leer('vehiculos', id);
  return f?.archivada?.booleanValue === true ? null : f;
}

const primeraFoto = (f) => (f.imagenes?.arrayValue?.values || [])
  .map((x) => x.stringValue || '')
  .find((u) => /^(https?:\/\/|data:image\/)/i.test(u));

export default async function middleware(request) {
  const url = new URL(request.url);
  const esFoto = url.pathname === '/og-foto';
  if (!esFoto && !ROBOTS.test(request.headers.get('user-agent') || '')) return; // persona: sigue normal

  const uid = url.searchParams.get('uid'); // perfil de agente
  const id = url.searchParams.get('id');
  const esAgente = esFoto ? !!uid : url.pathname.startsWith('/agente');
  const f = await (esAgente ? leer('usuarios', uid) : leerVehiculo(id)).catch(() => null);
  let foto = f && (esAgente ? f.fotoPerfil?.stringValue : primeraFoto(f));
  if (!/^(https?:\/\/|data:image\/)/i.test(foto || '')) foto = null;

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

  if (esAgente) {
    const casas = url.pathname.startsWith('/agente.') || url.pathname === '/agente';
    const agente = texto(f.nombres) || texto(f.nombreUsuario) || 'Agente';
    const sitio = casas ? 'Compra tu casa en RD' : 'Compra tu coche en RD';
    return vista(url, `${agente} - ${sitio}`,
      casas ? 'Mira las propiedades de este agente' : 'Mira los vehículos de este agente',
      `${url.origin}/og-foto?uid=${encodeURIComponent(uid)}`);
  }
  const titulo = texto(f.titulo) || ['marca', 'modelo', 'version', 'anio'].map((k) => texto(f[k])).filter(Boolean).join(' ') || 'Vehículo';
  const soloAlquiler = /alquiler/i.test(texto(f.oferta)) && !/venta/i.test(texto(f.oferta));
  const monto = Number(String((soloAlquiler && texto(f.precioAlquiler)) || texto(f.precio)).replace(/[^0-9.]/g, ''));
  const moneda = texto((soloAlquiler && f.monedaAlquiler) || f.moneda).toUpperCase() === 'USD' ? 'US$' : 'RD$';
  const precio = monto ? `${moneda} ${monto.toLocaleString('en-US')}` : 'Precio a consultar';
  const lugar = texto(f.ubicacion) || [texto(f.sector), texto(f.provincia)].filter(Boolean).join(', ');
  return vista(url, `${titulo} - ${precio}`, [lugar, 'Compra tu coche en RD'].filter(Boolean).join(' · '),
    `${url.origin}/og-foto?id=${encodeURIComponent(id)}`);
}

// Página mínima que leen WhatsApp y las redes
function vista(url, encabezado, descripcion, enlaceFoto) {
  const nombre = esc(encabezado);
  const desc = esc(descripcion);
  const imagen = esc(enlaceFoto);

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
