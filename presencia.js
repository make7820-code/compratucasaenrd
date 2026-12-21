// Estado "En línea" con Firestore. Va en la misma carpeta que firebase-config.js
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, setDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const LATIDO = 60000;   // avisa cada 60 s que sigo aquí
const LIMITE = 150000;  // sin avisos en 2.5 min = desconectado
let uid = null;

function marcar(enLinea) {
  if (!uid) return;
  setDoc(doc(db, "presencia", uid), { enLinea, ultimaVez: serverTimestamp() })
    .catch(e => console.error("Presencia:", e));
}

onAuthStateChanged(auth, user => {
  uid = user ? user.uid : null;
  if (document.visibilityState === 'visible') marcar(true);
});
setInterval(() => { if (document.visibilityState === 'visible') marcar(true); }, LATIDO);
document.addEventListener('visibilitychange', () => marcar(document.visibilityState === 'visible'));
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
    elemento.textContent = activo ? '● En línea' : texto;
    elemento.style.color = activo ? '#22c55e' : '#71717a';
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

// "En línea" dentro del menú del perfil (encima de "Ir al Perfil")
function pintarMenu() {
  document.querySelectorAll('a, button').forEach(opcion => {
    if (opcion.textContent.trim().toLowerCase() !== 'ir al perfil') return;
    let estado = opcion.parentElement.querySelector(':scope > .estado-menu');
    if (!estado) {
      estado = document.createElement('div');
      estado.className = 'estado-menu';
      estado.style.cssText = 'padding:4px 12px 8px; font-size:12px; font-weight:600; text-align:left;';
      opcion.before(estado);
    }
    const texto = !uid ? '' : navigator.onLine ? '● En línea' : '○ Sin internet';
    // Solo escribe si cambió, para no disparar el observador sin fin
    if (estado.textContent !== texto) {
      estado.textContent = texto;
      estado.style.color = navigator.onLine ? '#22c55e' : '#71717a';
    }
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
onAuthStateChanged(auth, () => pintarMenu());
