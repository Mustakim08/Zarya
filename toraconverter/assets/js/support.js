(() => {
  "use strict";
  const key = document.body.dataset.tool ? "tora-sup-tool" : "tora-sup-site";
  try { if (sessionStorage.getItem(key)) return; } catch { return; }
  if (typeof HTMLDialogElement !== "function") return;
  const show = () => {
    if (document.querySelector(".awaken")) return setTimeout(show, 600);
    sessionStorage.setItem(key, "1");
    const box = document.createElement("dialog");
    box.className = "sup";
    const ext = 'target="_blank" rel="noopener noreferrer"';
    box.innerHTML = `<div class="sup-logo"></div><h2>Dukung Tora Converter</h2><p>Semua alat gratis. Kalau membantu, dukung developer dengan follow Instagram atau donasi lewat Saweria.</p>
      <a class="donate-btn" href="https://saweria.co/f4jarrr" ${ext}>Donasi lewat Saweria</a>
      <a class="btn2" href="https://www.instagram.com/lonesomehunter_/" ${ext}>Follow Instagram</a>
      <button type="button">Nanti saja</button>`;
    const close = () => { box.close(); box.remove(); };
    box.querySelector("button").onclick = close;
    box.addEventListener("click", e => { if (e.target === box || e.target.closest("a")) setTimeout(close, 0); });
    document.body.append(box);
    box.showModal();
  };
  setTimeout(show, 1200);
})();
