// Círculos de historias en la barra de arriba. Lo carga presencia.js
import { auth, db, collection, query, where, onSnapshot, doc, getDoc } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { orderBy, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const caja = document.createElement('div');
caja.style.cssText = 'display:inline-flex; align-items:center; margin:0 8px; vertical-align:middle;';
let detener = null;
let puedePublicar = false;
let actuales = [];
const ROLES = ['agente', 'agentepro', 'admin', 'superadmin'];
const URL_PUBLICAR = '/historias.html?publicar=1';

let ventana = null;
function abrirVentana(url) {
  cerrarVentana();
  ventana = document.createElement('iframe');
  ventana.src = url;
  ventana.title = 'Historias';
  ventana.allow = 'autoplay';
  ventana.style.cssText = 'position:fixed; inset:0; width:100%; height:100%; border:0; z-index:100000; background:transparent; color-scheme:normal;';
  document.body.append(ventana);
}
function cerrarVentana() { ventana?.remove(); ventana = null; }
window.addEventListener('message', e => {
  if (e.origin === location.origin && e.data === 'cerrar-historias') cerrarVentana();
});

function circulo(historia, indice) {
  const a = document.createElement('a');
  a.href = historia ? `/historias.html?autor=${historia.como === 'empresa' ? 'empresa' : historia.autorUid}` : '/historias.html';
  a.title = historia ? `Historia de ${historia.autorNombre}` : 'Historias';
  a.style.cssText = `display:flex; width:40px; height:40px; box-sizing:border-box; padding:2px; border-radius:50%; flex:none; position:relative; z-index:${3 - indice}; margin-left:${indice ? '-10px' : '0'}; background:${historia ? 'linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)' : '#52525b'};`;
  const dentro = document.createElement(!historia ? 'span' : historia.tipo === 'video' ? 'video' : 'img');
  dentro.style.cssText = 'width:100%; height:100%; box-sizing:border-box; border-radius:50%; border:2px solid #000; object-fit:cover; background:#18181b; display:flex; align-items:center; justify-content:center; font-size:15px;';
  if (!historia) dentro.textContent = '📷';
  else if (historia.tipo === 'video') { dentro.muted = true; dentro.preload = 'metadata'; dentro.src = historia.url + '#t=0.1'; }
  else dentro.src = historia.url;
  a.append(dentro);
  if (historia) a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); abrirVentana(a.href); });
  return a;
}

// El "+" estilo Instagram para publicar sin salir de la página
function botonMas() {
  const a = document.createElement('a');
  a.href = URL_PUBLICAR;
  a.title = 'Publicar historia';
  a.setAttribute('aria-label', 'Publicar historia');
  a.textContent = '+';
  a.style.cssText = 'display:flex; align-items:center; justify-content:center; width:20px; height:20px; box-sizing:border-box; border-radius:50%; flex:none; align-self:flex-end; position:relative; z-index:5; margin-left:-12px; background:#0095f6; border:2px solid #000; color:#fff; font:700 16px/1 Arial,sans-serif; text-decoration:none;';
  a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); abrirVentana(URL_PUBLICAR); });
  return a;
}

function pintar(historias) {
  actuales = historias;
  const ultimas = new Map();                       // la más reciente de cada agente
  historias.forEach(h => ultimas.set(h.como === 'empresa' ? 'empresa' : h.autorUid, h));
  const lista = [...ultimas.values()].sort((a, b) => (b.creado?.seconds || 9e9) - (a.creado?.seconds || 9e9)).slice(0, 3);
  const circulos = lista.length ? lista.map(circulo) : [circulo(null, 0)];
  if (puedePublicar) circulos.push(botonMas());
  caja.replaceChildren(...circulos);
}

// Busca la campana o el perfil para ponerse al lado
function colocar() {
  if (!auth.currentUser || caja.isConnected) return;
  const campana = document.getElementById('notificationBellBtn')
    || [...document.querySelectorAll('header button, nav button')].find(b => b.textContent.includes('🔔'));
  const lugar = campana?.parentElement
    || document.querySelector('.profile-dropdown-container, #profileBtn');
  if (!lugar) return;
  lugar.before(caja);
  Object.assign(caja.parentElement.style, { display: 'flex', flexDirection: 'row', alignItems: 'center' });
}

let pendiente = false;
new MutationObserver(() => {
  if (pendiente) return;
  pendiente = true;
  setTimeout(() => { pendiente = false; colocar(); }, 300);
}).observe(document.body, { childList: true, subtree: true });

onAuthStateChanged(auth, user => {
  if (detener) detener();
  puedePublicar = false;
  if (!user) { caja.remove(); return; }
  pintar([]);
  // Solo agentes y administradores ven el "+"
  getDoc(doc(db, 'usuarios', user.uid))
    .then(d => {
      if (auth.currentUser?.uid !== user.uid) return;
      puedePublicar = ROLES.includes(d.data()?.rol);
      pintar(actuales);
    })
    .catch(e => console.error('Historias (rol):', e));
  colocar();
  const hace24 = Timestamp.fromMillis(Date.now() - 86400000);
  detener = onSnapshot(query(collection(db, 'historias'), where('creado', '>', hace24), orderBy('creado')),
    snap => pintar(snap.docs.map(d => d.data())),
    e => console.error('Historias:', e));
});
