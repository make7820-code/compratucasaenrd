(function () {
  const s = document.currentScript, der = s.dataset.lado === 'der';
  const css = document.createElement('style');
  css.textContent = `
  .flecha-lado{position:fixed;top:50%;${der ? 'right' : 'left'}:0;transform:translateY(-50%);z-index:9998;border:0;cursor:pointer;background:#ef4444;color:#fff;padding:14px 10px;border-radius:${der ? '14px 0 0 14px' : '0 14px 14px 0'};font:600 12px Inter,sans-serif;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 4px 18px rgba(0,0,0,.4)}
  .flecha-lado i{font:normal 28px/1 sans-serif}
  .telon{position:fixed;inset:0;z-index:9999;background:#000;transform:translateX(${der ? '100%' : '-100%'});transition:transform .45s ease;pointer-events:none}
  .telon.cubre{transform:none}`;
  document.head.appendChild(css);
  const telon = document.createElement('div'); telon.className = 'telon';
  const btn = document.createElement('button'); btn.className = 'flecha-lado';
  btn.setAttribute('aria-label', 'Ir a ' + s.dataset.texto);
  btn.innerHTML = `<i>${der ? '❯' : '❮'}</i>${s.dataset.texto}`;
  btn.onclick = () => { telon.classList.add('cubre'); setTimeout(() => location.href = s.dataset.destino, 450); };
  document.body.append(btn, telon);
  addEventListener('pageshow', () => telon.classList.remove('cubre'));
})();
