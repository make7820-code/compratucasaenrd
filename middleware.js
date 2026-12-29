// Vista previa (WhatsApp, Facebook, etc.) con la primera foto del vehículo.
// Va en la raíz del proyecto. Los visitantes normales ven la página como siempre.
export const config = { matcher: '/((?!assets/|api/).*)' };

const PROYECTO = 'compratucasaenrd-11e1a';
const API_KEY = 'AIzaSyDJjporsjk6QnY5HaHAU-8QfeCJvDsayyc'; // clave pública de la web
const ROBOTS = /whatsapp|facebookexternalhit|facebot|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|skypeuripreview|pinterest/i;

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

  const ruta = url.pathname.replace(/^\//, '').replace(/\.html$/, '');
  // Solo páginas: los archivos (.js, .css, imágenes) pasan sin tocarse
  if (!esFoto && ruta.includes('.')) return;
  const uid = url.searchParams.get('uid'); // perfil de agente
  const id = url.searchParams.get('id');
  const esAgente = esFoto ? !!uid : ruta === 'agente' || ruta === 'agente-vehiculos';
  const esDetalle = esFoto ? !esAgente : ruta === 'detalle-vehiculo';
  const f = esAgente ? await leer('usuarios', uid).catch(() => null)
    : esDetalle ? await leerVehiculo(id).catch(() => null) : null;
  let foto = f && (esAgente ? f.fotoPerfil?.stringValue : primeraFoto(f));
  if (!/^(https?:\/\/|data:image\/)/i.test(foto || '')) foto = null;

  if (esFoto) {
    if (!foto) return Response.redirect(new URL('/assets/mi-carro.png', url), 302) /* sin foto */;
    if (!foto.startsWith('data:')) return Response.redirect(foto, 302);
    // Foto guardada como texto: se convierte en imagen
    const m = foto.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,(.+)$/is);
    if (!m) return new Response('Formato no válido', { status: 404 });
    const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    return new Response(bytes, { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=3600' } });
  }

  if (!f) return general(url, ruta);

  if (esAgente) {
    const casas = ruta === 'agente';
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

// Resto de las páginas: el logo de la sección (casas o carros)
function general(url, ruta) {
  const carros = /vehiculo|carro/i.test(ruta);
  const sitio = carros ? 'Compra tu coche en RD' : 'Compra tu casa en RD';
  const pagina = ruta.replace(/-vehiculos?$/, '').replace(/-/g, ' ').replace('vehiculo', 'vehículo').replace('detalle', 'Vehículo');
  const titulo = !pagina || /^(index|inicio)$/.test(pagina) ? sitio
    : `${pagina[0].toUpperCase()}${pagina.slice(1)} | ${sitio}`;
  return vista(url, titulo,
    carros ? 'Compra, vende o alquila vehículos en República Dominicana' : 'Compra, vende o alquila propiedades en República Dominicana',
    `${url.origin}/assets/${carros ? 'mi-carro.png' : 'logo%20aplicacion.jpg'}`);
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
