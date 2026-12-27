(() => {
  "use strict";
  const ear = (d, i) => `<g class="ear ${i}"><path d="${d[0]}" fill="#ff9d2e"/><path d="${d[1]}" fill="#fff1dc"/></g>`;
  const eye = (w, i, h) => `<g class="eye"><path d="${w}" fill="#fff"/><path class="iris" d="${i}" fill="#e8790c"/><path class="pupil" d="${h}" fill="#17120d"/></g>`;
  const SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><g class="head">
    ${ear(["M7 27 9 5l18 11z", "m12 12 10 7-10 6z"], "l")}${ear(["M57 27 55 5 37 16z", "m52 12-10 7 10 6z"], "r")}
    <path d="M9 24 20 15h24l11 9 1 7 5 10-9 3 2 6-11 2-11 8-11-8-11-2 2-6-9-3 5-10z" fill="#ff9d2e"/>
    <path d="m27 15 5 12 5-12-5 4zM5 38l14 1-12 4zm54 0-14 1 12 4zM14 20l9 4-10 1zm36 0-9 4 10 1z" fill="#17120d"/>
    <path d="m16 41 11 1 5-3 5 3 11-1-4 11-12 8-12-8z" fill="#fff1dc"/>
    <g class="eyes">${eye("m13 28 16 6-3 7-10-2z", "m19 31 6 2-1 6-5-1z", "m21.500 33h2l-.5 5h-1.500z")}${eye("m51 28-16 6 3 7 10-2z", "m45 31-6 2 1 6 5-1z", "m42.500 33h-2l.5 5h1.500z")}
      <path d="M20 33h2v2h-2zm21 0h2v2h-2z" fill="#fff"/></g>
    <path class="happy" d="m16 37 5-5 6 5m10 0 6-5 5 5" fill="none" stroke="#17120d" stroke-width="3" stroke-linecap="round"/>
    <g class="brows" fill="#17120d"><path d="m11 24 19 7-1 3-17-7z"/><path d="m53 24-19 7 1 3 17-7z"/></g>
    <path d="m28 44h8l-4 5z" fill="#17120d"/>
    <path class="mouth" d="m25 53 7-3 7 3" fill="none" stroke="#17120d" stroke-width="1.800"/>
    <path class="tongue" d="m29 52h6q0 7-3 7t-3-7z" fill="#ff6b7a"/><g class="roar"><path d="m24 50 8-2 8 2-3 9h-10z" fill="#5a120c"/><path d="m25 50 3 5 2-6zm14 0-3 5-2-6z" fill="#fff"/></g>
    <path d="m19 47-14 1m14 3-12 5m38-9 14 1m-14 3 12 5" stroke="#fff1dc" stroke-width=".6" fill="none"/>
  </g></svg>`;
  const tigers = [];
  const make = (cls) => {
    const t = document.createElement("button");
    t.type = "button";
    t.className = "tiger " + cls;
    t.setAttribute("aria-label", "Maskot harimau Tora. Ketuk untuk menyapa");
    t.innerHTML = SVG + '<span class="say" aria-live="polite"></span>';
    t.addEventListener("click", () => react("roar", "Grrr! Siap bantu."));
    tigers.push(t);
    return t;
  };
  let timer;
  const react = (mood, text = "") => tigers.forEach(t => {
    t.dataset.mood = mood;
    t.querySelector(".say").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => tigers.forEach(x => { delete x.dataset.mood; x.querySelector(".say").textContent = ""; }), 2600);
  });

  const root = document.documentElement;
  const system = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let calm = system;
  try { calm = calm || localStorage.getItem("tora-calm") === "1"; } catch {}
  root.classList.toggle("calm", calm);

  const slot = document.querySelector(".mascot");
  const status = document.querySelector(".ch-status");
  if (slot) slot.replaceWith(make("hero-tiger"));
  if (status) {
    status.before(make("buddy"));
    new MutationObserver(() => {
      if (status.dataset.state === "ok") react("happy", "Berhasil! File siap diunduh.");
      if (status.dataset.state === "err") react("sad", "Ups, ada yang gagal. Cek pesannya.");
    }).observe(status, { attributes: true, childList: true });
  }

  // pengaturan kurangi animasi
  const foot = document.querySelector("footer .footer-bottom");
  if (foot && !system) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "calm-btn";
    const label = () => { b.textContent = calm ? "Aktifkan animasi" : "Kurangi animasi"; };
    b.onclick = () => {
      calm = !calm; root.classList.toggle("calm", calm); label();
      try { localStorage.setItem("tora-calm", calm ? "1" : "0"); } catch {}
    };
    label(); foot.append(b);
  }

  document.addEventListener("click", e => {
    if (e.target.closest("button:not(.tiger), .btn2, .donate-btn, .tool-card")) react("alert");
  });

  if ("IntersectionObserver" in window) {
    // hentikan animasi saat maskot tidak terlihat
    const pause = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle("off", !e.isIntersecting)));
    tigers.forEach(t => pause.observe(t));
    const talk = new IntersectionObserver(l => l.forEach(e => {
      if (!e.isIntersecting) return;
      react("happy", e.target.matches(".donate") ? "Terima kasih sudah mampir!" : "Ini andalanku!");
      talk.unobserve(e.target);
    }), { threshold: 0.3 });
    document.querySelectorAll("#keunggulan, .donate").forEach(n => talk.observe(n));
  }

  // perubahan ekspresi saat santai
  const idle = ["happy", "alert", "look", "wink", "yawn", "lick", "sleep", "curious"];
  let last = "";
  setInterval(() => {
    const t = tigers[0];
    if (calm || document.hidden || !t || t.dataset.mood || t.classList.contains("off")) return;
    const pool = idle.filter(m => m !== last);
    last = pool[Math.floor(Math.random() * pool.length)];
    react(last);
  }, 4200);

  // CLAW SLASH: transisi antar halaman internal
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || calm || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
    const to = new URL(a.href, location.href);
    if (to.protocol !== location.protocol || to.host !== location.host || to.pathname === location.pathname) return;
    e.preventDefault();
    const s = document.createElement("div");
    s.className = "slash";
    s.innerHTML = "<i></i><i></i><i></i><i></i>";
    document.body.append(s);
    document.dispatchEvent(new Event("tora:slash"));
    setTimeout(() => { location.href = to.href; }, 500);
  });
  addEventListener("pageshow", () => document.querySelectorAll(".slash").forEach(n => n.remove()));

  // TIGER AWAKENING: sekali per sesi, di beranda, bisa dilewati dengan ketuk
  let woke = true;
  try { woke = sessionStorage.getItem("tora-woke") === "1"; sessionStorage.setItem("tora-woke", "1"); } catch {}
  if (slot && !calm && !woke) {
    const o = document.createElement("div");
    o.className = "awaken";
    o.setAttribute("aria-hidden", "true");
    o.innerHTML = SVG + "<b>TORA CONVERTER</b><small>Ketuk untuk membangunkan harimau</small>";
    let going = false;
    const end = () => { o.remove(); root.classList.add("woke"); react("roar", "Halo! Aku Tora."); };
    const idleTimer = setTimeout(end, 8000);
    o.onclick = () => {
      if (going) return end();
      going = true; clearTimeout(idleTimer);
      o.classList.add("go");
      document.dispatchEvent(new Event("tora:roar"));
      setTimeout(() => { if (o.isConnected) end(); }, 2300);
    };
    root.classList.add("intro");
    document.body.append(o);
  }
})();
