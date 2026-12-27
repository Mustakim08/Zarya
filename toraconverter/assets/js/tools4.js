(() => {
"use strict";
const tool = document.body.dataset.tool, $ = id => document.getElementById(id);
const big = {};
const CDN = "https://cdn.jsdelivr.net/npm/";
const input = $("tFile"), zone = $("dropZone"), run = $("tRun"), out = $("tOut"), status = document.querySelector(".ch-status");
const many = tool === "image-to-pdf";
let files = [], busy = false, urls = [], session;
const say = (msg, state = "") => { status.textContent = msg; status.dataset.state = state; };
const load = src => new Promise((ok, no) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = document.createElement("script");
  s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); };
  document.head.append(s);
});
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const blobOf = (c, type = "image/png", q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("blob")), type, q));
const clear = () => { urls.forEach(URL.revokeObjectURL); urls = []; out.textContent = ""; };
const add = (blob, name) => {
  const url = URL.createObjectURL(blob); urls.push(url);
  const box = document.createElement("figure"), a = document.createElement("a");
  if (blob.type.startsWith("image/")) box.append(Object.assign(new Image(), { src: url, alt: name }));
  a.href = url; a.download = name; a.className = "donate-btn"; a.textContent = "Unduh";
  box.append(Object.assign(document.createElement("figcaption"), { textContent: name }), a); out.append(box);
};
const pick = list => {
  if (busy) return;
  const okType = f => (tool === "text-extractor" && f.type === "application/pdf") || /^image\/(jpeg|png|webp)$/.test(f.type);
  const good = [...list].filter(f => okType(f) && f.size <= 30 * 1048576);
  files = many ? files.concat(good).slice(0, 12) : good.slice(0, 1);
  clear(); paint();
  say(good.length < list.length ? "Format atau ukuran file tidak didukung." : "", good.length < list.length ? "err" : "");
};
const paint = () => {
  const ul = $("tList"); ul.textContent = "";
  files.forEach((f, i) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.textContent = "Hapus"; b.onclick = () => { if (!busy) { files.splice(i, 1); paint(); } };
    li.append(Object.assign(document.createElement("span"), { textContent: f.name }), b); ul.append(li);
  });
  run.disabled = busy || !files.length;
  preview();
};
input.onchange = () => { pick(input.files); input.value = ""; };
zone.onclick = e => { if (e.target !== input) input.click(); };
zone.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } };
["dragover", "dragleave", "drop"].forEach(t => zone.addEventListener(t, e => {
  e.preventDefault(); zone.classList.toggle("dragover", t === "dragover");
  if (t === "drop") pick(e.dataTransfer.files);
}));
const bitmap = f => createImageBitmap(f);
const base = f => f.name.replace(/\.[^.]+$/, "");

// rata-rata jendela memakai citra integral
const box = (src, w, h, r) => {
  const s = new Float64Array((w + 1) * (h + 1)), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += src[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = Math.max(0, x - r), b = Math.min(w, x + r + 1), c = Math.max(0, y - r), d = Math.min(h, y + r + 1);
    out[y * w + x] = (s[d * (w + 1) + b] - s[c * (w + 1) + b] - s[d * (w + 1) + a] + s[c * (w + 1) + a]) / ((b - a) * (d - c));
  }
  return out;
};
const gray = (c) => {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, g = new Float32Array(c.width * c.height);
  for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  return g;
};
// guided filter: tepi masker mengikuti tepi foto
const refine = (img, mask) => {
  const k = Math.min(1, 1024 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
  const a = canvas(w, h), b = canvas(w, h);
  a.getContext("2d").drawImage(img, 0, 0, w, h); b.getContext("2d").drawImage(mask, 0, 0, w, h);
  const I = gray(a), m = b.getContext("2d").getImageData(0, 0, w, h), P = new Float32Array(w * h);
  for (let i = 0; i < P.length; i++) P[i] = m.data[i * 4 + 3] / 255;
  const r = Math.max(2, Math.round(Math.max(w, h) / 160)), mi = box(I, w, h, r), mp = box(P, w, h, r);
  const ip = box(I.map((v, i) => v * P[i]), w, h, r), ii = box(I.map(v => v * v), w, h, r);
  const A = ip.map((v, i) => (v - mi[i] * mp[i]) / (ii[i] - mi[i] * mi[i] + 0.001)), B = mp.map((v, i) => v - A[i] * mi[i]);
  const ma = box(A, w, h, r), mb = box(B, w, h, r);
  for (let i = 0; i < P.length; i++) {
    let q = ma[i] * I[i] + mb[i];
    if (P[i] < 0.02 || P[i] > 0.98) q = P[i];
    m.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, (q - 0.5) * 1.3 + 0.5));
  }
  b.getContext("2d").putImageData(m, 0, 0);
  return b;
};
// foto teks: perbesar, hilangkan bayangan, dan (opsional) tegakkan huruf miring
const prepare = (img, slant) => {
  const k = Math.max(1, Math.min(3, 1600 / img.width), 0) * Math.min(1, 2400 / Math.max(img.width, img.height));
  const w = Math.round(img.width * k), h = Math.round(img.height * k), c = canvas(w + Math.round(Math.abs(slant) * h) + 40, h + 40), x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.setTransform(1, 0, slant, 1, 20, 20); x.drawImage(img, 0, 0, w, h); x.setTransform(1, 0, 0, 1, 0, 0);
  const g = gray(c), bg = box(g, c.width, c.height, 24), d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < g.length; i++) {
    const v = 255 * Math.max(0, Math.min(1, (g[i] / Math.max(bg[i], 0.05) - 0.55) / 0.4));
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
  }
  x.putImageData(d, 0, 0);
  return c;
};
const plain = img => { const c = canvas(img.width, img.height); c.getContext("2d").drawImage(img, 0, 0); return c; };
// pratinjau garis potong
let shot = null, shotFile = null;
const preview = async () => {
  const c = $("tPrev");
  if (!c) return;
  c.hidden = !files.length;
  if (!files.length) return;
  if (shotFile !== files[0]) { shotFile = files[0]; shot = await bitmap(files[0]); }
  const n = id => Math.max(1, Math.min(6, parseInt($(id).value, 10) || 1)), cols = n("tCols"), rows = n("tRows");
  const k = Math.min(1, 700 / Math.max(shot.width, shot.height));
  c.width = Math.round(shot.width * k); c.height = Math.round(shot.height * k);
  const x = c.getContext("2d");
  x.drawImage(shot, 0, 0, c.width, c.height);
  x.strokeStyle = "#ff9d2e"; x.lineWidth = 3; x.setLineDash([10, 6]); x.font = "bold 22px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const w = c.width / cols, h = c.height / rows;
    x.strokeRect(q * w, r * h, w, h);
    x.fillStyle = "#000a"; x.beginPath(); x.arc((q + 0.5) * w, (r + 0.5) * h, 18, 0, 7); x.fill();
    x.fillStyle = "#fff"; x.fillText(r * cols + q + 1, (q + 0.5) * w, (r + 0.5) * h);
  }
};
["tCols", "tRows"].forEach(id => $(id)?.addEventListener("input", preview));

const jobs = {
  async "background-remover"(file) {
    const V = "onnxruntime-web@1.19.2/dist/";
    await load(CDN + V + "ort.wasm.min.js");
    const mode = $("tMode").value;
    session = big[mode];
    if (!session) {
      ort.env.wasm.wasmPaths = CDN + V; ort.env.wasm.numThreads = 1;
      let model = "../assets/models/u2netp.onnx";
      if (mode === "hq") {
        const parts = [];
        for (let i = 0; i < 5; i++) {
          say(`Mengunduh model... ${i + 1}/5`);
          const r = await fetch(`../assets/models/silueta.${i}.bin`);
          if (!r.ok) throw new Error("model");
          parts.push(await r.arrayBuffer());
        }
        model = new Uint8Array(await new Blob(parts).arrayBuffer());
      }
      say("Memproses...");
      session = big[mode] = await ort.InferenceSession.create(model);
    }
    const img = await bitmap(file), N = 320;
    const k = Math.min(1, 2400 / Math.max(img.width, img.height));
    const W = Math.round(img.width * k), H = Math.round(img.height * k);
    const small = canvas(N, N).getContext("2d");
    small.drawImage(img, 0, 0, N, N);
    const px = small.getImageData(0, 0, N, N).data, data = new Float32Array(3 * N * N);
    let max = 1; for (let i = 0; i < px.length; i += 4) max = Math.max(max, px[i], px[i + 1], px[i + 2]);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
    for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) data[c * N * N + i] = (px[i * 4 + c] / max - mean[c]) / std[c];
    const res = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", data, [1, 3, N, N]) });
    const m = res[session.outputNames[0]].data;
    let lo = 1e9, hi = -1e9; for (const v of m) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const mask = small.createImageData(N, N);
    for (let i = 0; i < N * N; i++) mask.data[i * 4 + 3] = 255 * (m[i] - lo) / (hi - lo || 1);
    small.putImageData(mask, 0, 0);
    const c = canvas(W, H), x = c.getContext("2d");
    x.drawImage(img, 0, 0, W, H);
    x.globalCompositeOperation = "destination-in"; x.drawImage(refine(img, small.canvas), 0, 0, W, H);
    if ($("tBg").value) { x.globalCompositeOperation = "destination-over"; x.fillStyle = $("tBg").value; x.fillRect(0, 0, W, H); }
    add(await blobOf(c), base(file) + "-tanpa-latar.png");
  },
  async "image-splitter"(file) {
    const n = id => Math.max(1, Math.min(6, parseInt($(id).value, 10) || 1));
    const cols = n("tCols"), rows = n("tRows"), img = await bitmap(file), parts = [];
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
      const x = Math.floor(col * img.width / cols), y = Math.floor(r * img.height / rows);
      const w = Math.floor((col + 1) * img.width / cols) - x, h = Math.floor((r + 1) * img.height / rows) - y;
      const c = canvas(w, h); c.getContext("2d").drawImage(img, x, y, w, h, 0, 0, w, h);
      const name = `${base(file)}-${r + 1}-${col + 1}.png`, blob = await blobOf(c);
      parts.push([name, blob]); add(blob, name);
    }
    if (parts.length > 1) {
      await load(CDN + "jszip@3.10.1/dist/jszip.min.js");
      window.toraZip();
      const zip = new JSZip(); parts.forEach(p => zip.file(...p));
      add(await zip.generateAsync({ type: "blob" }), base(file) + "-potongan.zip");
    }
  },
  async "image-to-pdf"() {
    await load(CDN + "pdf-lib@1.17.1/dist/pdf-lib.min.js");
    const doc = await PDFLib.PDFDocument.create(), a4 = $("tPage").value === "a4";
    for (const f of files) {
      const img = await bitmap(f), k = Math.min(1, 3000 / Math.max(img.width, img.height));
      const c = canvas(Math.round(img.width * k), Math.round(img.height * k)), x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const jpg = await doc.embedJpg(await (await blobOf(c, "image/jpeg", 0.92)).arrayBuffer());
      let w = c.width * 0.75, h = c.height * 0.75, W = w, H = h;
      if (a4) {
        [W, H] = w > h ? [842, 595] : [595, 842];
        const s = Math.min((W - 40) / w, (H - 40) / h); w *= s; h *= s;
      }
      doc.addPage([W, H]).drawImage(jpg, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
    }
    add(new Blob([await doc.save()], { type: "application/pdf" }), "ToraConverter-Gambar.pdf");
  },
  async "text-extractor"(file) {
    let worker, text = "";
    const careful = $("tStyle").value === "hand";
    const ocr = async source => {
      if (!worker) {
        await load(CDN + "tesseract.js@5.1.1/dist/tesseract.min.js");
        worker = await Tesseract.createWorker($("tLang").value, 1, { logger: m => { if (m.status === "recognizing text") say(`Mengenali teks... ${Math.round(m.progress * 100)}%`); } });
      }
      const img = source instanceof Blob ? await bitmap(source) : source;
      let best = null;
      // mode teliti mencoba beberapa versi gambar dan memilih yang paling meyakinkan
      for (const slant of careful ? [0, 0.2, null] : [0]) {
        const { data } = await worker.recognize(slant === null ? plain(img) : prepare(img, slant));
        if (!best || data.confidence > best.confidence) best = data;
      }
      return best.text;
    };
    try {
      if (file.type === "application/pdf") {
        await load(CDN + "pdfjs-dist@3.11.174/build/pdf.min.js");
        pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + "pdfjs-dist@3.11.174/build/pdf.worker.min.js";
        const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
        if (pdf.numPages > 10) throw new Error("limit");
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          let t = (await page.getTextContent()).items.map(x => x.str + (x.hasEOL ? "\n" : "")).join("");
          if (t.trim().length < 10) {
            const v = page.getViewport({ scale: 2 }), c = canvas(v.width, v.height);
            await page.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
            t = await ocr(c);
          }
          text += t + "\n\n";
        }
      } else text = await ocr(file);
    } finally { if (worker) await worker.terminate(); }
    const area = Object.assign(document.createElement("textarea"), { value: text.trim(), rows: 12 });
    area.setAttribute("aria-label", "Teks hasil");
    const copy = Object.assign(document.createElement("button"), { type: "button", className: "btn2", textContent: "Salin teks" });
    copy.onclick = () => navigator.clipboard?.writeText(area.value).then(() => say("Teks disalin.", "ok"), () => area.select());
    out.append(area, copy); add(new Blob([area.value], { type: "text/plain" }), base(file) + ".txt");
  }
};
run.onclick = async () => {
  if (busy || !files.length) return;
  busy = true; run.disabled = true; clear(); $("tBar").hidden = false;
  say("Memuat mesin pemroses...");
  try {
    await new Promise(r => setTimeout(r, 30));
    await jobs[tool](files[0]);
    say("Selesai! Hasil siap diunduh.", "ok");
  } catch (e) {
    console.warn(e);
    say(e.message === "limit" ? "PDF maksimal 10 halaman." : "Gagal memproses. Coba file lain atau periksa koneksi.", "err");
  }
  busy = false; $("tBar").hidden = true; run.disabled = !files.length;
};
})();
