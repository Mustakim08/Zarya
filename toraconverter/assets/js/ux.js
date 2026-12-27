(() => {
  "use strict";
  const clock = document.getElementById("clock");
  if (clock) {
    const date = document.getElementById("today");
    const tick = () => {
      const now = new Date();
      clock.textContent = now.toLocaleTimeString(({ en: "en-GB", ms: "ms-MY", ja: "ja-JP", zh: "zh-CN", ko: "ko-KR", ar: "ar" }[document.documentElement.lang] || "id-ID"), { hour12: false });
      clock.dateTime = now.toISOString();
      date.textContent = now.toLocaleDateString(({ en: "en-GB", ms: "ms-MY", ja: "ja-JP", zh: "zh-CN", ko: "ko-KR", ar: "ar" }[document.documentElement.lang] || "id-ID"), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    };
    tick(); setInterval(tick, 1000);
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }));
    document.querySelectorAll(".tool-card,.benefit,.steps li,.donate,.facts li,.section-heading,.steps h2,.perks h2,.cta").forEach(n => {
      n.classList.add("reveal"); n.style.transitionDelay = ([...n.parentNode.children].indexOf(n) % 4) * 90 + "ms"; io.observe(n);
      n.addEventListener("transitionend", () => { n.classList.remove("reveal", "in"); n.style.transitionDelay = ""; }, { once: true });
    });
  }
})();

(() => {
  const KEY = "tora-bm";
  const seen = () => { try { return localStorage.getItem(KEY); } catch { return "1"; } };
  if (seen() || typeof HTMLDialogElement !== "function") return;
  let ready = false, shown = false;
  const show = () => {
    const bar = document.querySelector("progress.work");
    if (shown || !ready || (bar && !bar.hidden)) return;
    shown = true;
    const ua = navigator.userAgent;
    const how = /iPhone|iPad/.test(ua) ? "Ketuk tombol Bagikan, lalu pilih Tambahkan Markah."
      : /Android/.test(ua) ? "Buka menu ⋮ browser, lalu ketuk ikon bintang."
      : /Mac/.test(ua) ? "Tekan ⌘ + D." : "Tekan Ctrl + D.";
    const box = document.createElement("dialog");
    box.className = "bm";
    box.setAttribute("aria-label", "Simpan bookmark");
    box.innerHTML = `<h2>Simpan Tora Converter</h2><p>${how}</p><button type="button">Tutup</button>`;
    box.querySelector("button").onclick = () => {
      try { localStorage.setItem(KEY, "1"); } catch {}
      box.classList.add("out");
      setTimeout(() => box.remove(), 250);
    };
    document.body.append(box);
    box.show();
  };
  // muncul setelah 45 detik, atau 15 detik bila pengunjung sudah berinteraksi
  setTimeout(() => { ready = true; show(); }, 45000);
  setTimeout(() => ["click", "scroll"].forEach(t => addEventListener(t, () => { ready = true; show(); }, { once: true, passive: true })), 15000);
})();

(() => {
  const layer = document.createElement("div");
  layer.className = "deco"; layer.setAttribute("aria-hidden", "true");
  const shapes = ["🐾", "✦", "///", "◆", "🐾", "✧"];
  const count = innerWidth < 700 ? 10 : 18;
  for (let i = 0; i < count; i++) {
    const s = document.createElement("i");
    s.textContent = shapes[i % shapes.length];
    s.style.cssText = `left:${(i * 37 + 7) % 96}%;top:${(i * 53 + 11) % 94}%;font-size:${12 + (i % 4) * 7}px;animation-duration:${9 + (i % 5) * 3}s;animation-delay:-${i * 1.7}s`;
    layer.append(s);
  }
  layer.append(document.createElement("b"), document.createElement("b"));
  document.body.prepend(layer);
})();
