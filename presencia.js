// Estado "En línea" con Firestore. Va en la misma carpeta que firebase-config.js
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, setDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const LATIDO = 60000;   // avisa cada 60 s que sigo aquí
const LIMITE = 150000;  // sin avisos en 2.5 min = desconectado
let uid = null;
let modo = null;          // 'linea' | 'ocupado' | 'desconectado'
let dejarDeLeerMiEstado = null;

function marcar(visible) {
  if (!uid || !modo) return;
  const datos = { modo, enLinea: visible && modo !== 'desconectado' };
  if (modo !== 'desconectado') datos.ultimaVez = serverTimestamp();
  setDoc(doc(db, "presencia", uid), datos, { merge: true })
    .catch(e => console.error("Presencia:", e));
}
const visible = () => document.visibilityState === 'visible';

function elegirModo(nuevo) {
  if (!uid) return;
  modo = nuevo;
  setDoc(doc(db, "presencia", uid), { modo, enLinea: modo !== 'desconectado', ultimaVez: serverTimestamp() }, { merge: true })
    .catch(e => console.error("Presencia:", e));
  pintarMenu();
}

onAuthStateChanged(auth, user => {
  if (dejarDeLeerMiEstado) dejarDeLeerMiEstado();
  uid = user ? user.uid : null;
  modo = null;
  if (!uid) return;
  let primera = true;
  dejarDeLeerMiEstado = onSnapshot(doc(db, "presencia", uid), snap => {
    modo = snap.data()?.modo || 'linea';
    if (primera) { primera = false; marcar(visible()); }
    pintarMenu();
  }, e => console.error("Presencia:", e));
});
setInterval(() => { if (visible()) marcar(true); }, LATIDO);
document.addEventListener('visibilitychange', () => marcar(visible()));
window.addEventListener('pagehide', () => marcar(false));

// Muestra el estado de otra persona dentro de un elemento
export function observarPresencia(otroUid, elemento) {
  if (!otroUid || !elemento) return;
  let datos = null;
  const pintar = () => {
    const vez = datos?.ultimaVez?.toMillis?.() || 0;
    const activo = datos?.enLinea && Date.now() - vez < LIMITE;
    let texto = '○ Sin conexión registrada';
    if (vez) {
      const f = new Date(vez);
      const hora = f.toLocaleTimeString('es-DO', { hour: 'numeric', minute: '2-digit' });
      const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
      const dia = f.toDateString() === new Date().toDateString() ? 'hoy'
        : f.toDateString() === ayer.toDateString() ? 'ayer'
        : 'el ' + f.toLocaleDateString('es-DO', { day: 'numeric', month: 'short', year: 'numeric' });
      texto = `○ Última conexión ${dia} a las ${hora}`;
    }
    const ocupado = activo && datos.modo === 'ocupado';
    elemento.textContent = ocupado ? '⛔ No molestar' : activo ? '● En línea' : texto;
    elemento.style.color = ocupado ? '#f59e0b' : activo ? '#22c55e' : '#ef4444';
  };
  let reloj;
  elemento.textContent = 'Consultando estado...';
  elemento.style.color = '#71717a';
  const parar = onSnapshot(doc(db, "presencia", otroUid),
    snap => { datos = snap.data(); pintar(); },
    error => {
      console.error("Presencia:", error);
      elemento.textContent = error.code === 'permission-denied'
        ? '⚠ Falta el permiso de presencia en Firestore'
        : '⚠ No se pudo ver el estado (' + error.code + ')';
      clearInterval(reloj);
    });
  reloj = setInterval(() => {
    if (!elemento.isConnected) { parar(); clearInterval(reloj); return; } // chat cerrado
    pintar();
  }, 15000);
}

// Botones de estado en el menú del perfil y color del círculo de la foto
const ESTADOS = [
  ['linea', 'En línea', '#22c55e'],
  ['ocupado', 'No molestar', '#f59e0b'],
  ['desconectado', 'Sin conexión', '#ef4444']
];

function pintarAvatar(img) {
  if (!img) return;
  const color = !navigator.onLine ? '#ef4444' : ESTADOS.find(e => e[0] === modo)?.[2];
  if (color) img.style.setProperty('border', `2px solid ${color}`, 'important');
}

function crearBotones() {
  const caja = document.createElement('div');
  caja.className = 'estado-menu';
  caja.style.cssText = 'display:flex; flex-direction:column; border-bottom:1px solid rgba(128,128,128,0.25); margin-bottom:6px; padding-bottom:6px;';
  ESTADOS.forEach(([valor, nombre, color]) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.modo = valor;
    boton.style.cssText = 'display:flex; align-items:center; gap:10px; width:100%; border:none; border-radius:6px; padding:6px 8px; cursor:pointer; color:inherit; font-family:inherit; font-size:12px; font-weight:600; text-align:left;';
    const punto = document.createElement('span');
    punto.style.cssText = `width:10px; height:10px; border-radius:50%; background:${color};`;
    boton.append(punto, nombre);
    boton.addEventListener('click', e => { e.stopPropagation(); elegirModo(valor); });
    caja.append(boton);
  });
  return caja;
}

function marcarBoton(caja, colorTexto) {
  caja.style.color = colorTexto;
  caja.querySelectorAll('button').forEach(b => {
    b.style.background = b.dataset.modo === modo ? 'rgba(128,128,128,0.25)' : 'transparent';
  });
}

// Tarjeta grande de "Mi Perfil" (perfil.html)
function pintarTarjeta() {
  const foto = document.getElementById('mainAvatarImg');
  const datos = document.querySelector('.profile-meta-box');
  if (!foto || !datos || !uid || !modo) return;
  const [, nombre, color] = ESTADOS.find(e => e[0] === modo) || ESTADOS[0];
  const actual = navigator.onLine ? color : '#ef4444';
  foto.style.setProperty('border-color', actual, 'important');
  const punto = document.querySelector('.profile-status-dot');
  if (punto) punto.style.background = actual;
  const valor = datos.querySelector('.status-active-text');
  if (valor) {
    const texto = navigator.onLine ? nombre : 'Sin internet';
    if (valor.textContent !== texto) valor.textContent = texto;
    valor.style.color = actual;
  }
  let caja = datos.parentElement.querySelector(':scope > .estado-menu');
  if (!caja) { caja = crearBotones(); datos.before(caja); }
  marcarBoton(caja, getComputedStyle(datos).color);
}

function pintarMenu() {
  pintarTarjeta();
  pintarAvatar(document.querySelector('#profileBtn img, .profile-dropdown-container img'));
  document.querySelectorAll('a, button').forEach(opcion => {
    if (opcion.textContent.trim().toLowerCase() !== 'ir al perfil') return;

    // Foto junto a este menú (por si la página usa otros nombres)
    let nodo = opcion.parentElement;
    for (let i = 0; i < 3 && nodo && nodo !== document.body; i++, nodo = nodo.parentElement) {
      const img = nodo.querySelector('img');
      if (img) { pintarAvatar(img); break; }
    }

    let caja = opcion.parentElement.querySelector(':scope > .estado-menu');
    if (!uid || !modo) { if (caja) caja.remove(); return; }
    if (!caja) {
      caja = crearBotones();
      opcion.before(caja);
    }
    marcarBoton(caja, getComputedStyle(opcion).color);
  });
}
let pendiente = false;
new MutationObserver(() => {
  if (pendiente) return;
  pendiente = true;
  setTimeout(() => { pendiente = false; pintarMenu(); }, 300);
}).observe(document.body, { childList: true, subtree: true });
window.addEventListener('online', pintarMenu);
window.addEventListener('offline', pintarMenu);

// Círculos de historias en la barra de arriba
import('./historias-barra.js').catch(e => console.error('Historias:', e));
