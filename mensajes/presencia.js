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
    elemento.textContent = activo ? '● En línea' : '○ Desconectado';
    elemento.style.color = activo ? '#22c55e' : '#71717a';
  };
  let reloj;
  const parar = onSnapshot(doc(db, "presencia", otroUid), snap => { datos = snap.data(); pintar(); });
  reloj = setInterval(() => {
    if (!elemento.isConnected) { parar(); clearInterval(reloj); return; } // chat cerrado
    pintar();
  }, 15000);
}
