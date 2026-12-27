(() => {
  "use strict";
  // nama hasil: Nama-Alat-TTTT-BB-HH-Tora Converter.ext
  const tool = (document.querySelector("h1")?.textContent || "Tora").replace(/ online$/i, "").trim().replace(/\s+/g, "-");
  const make = (original, taken) => {
    const ext = (String(original).match(/\.[a-z0-9]+$/i) || [""])[0];
    const d = new Date(), p = v => String(v).padStart(2, "0");
    const stem = `${tool}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-Tora Converter`;
    let out = stem + ext;
    for (let n = 2; taken(out); n++) out = `${stem} (${n})${ext}`;
    return out;
  };
  const given = new Map();
  const rename = a => {
    if (!a.hasAttribute("download") || a.dataset.named) return;
    if (!given.has(a.download)) { const used = new Set(given.values()); given.set(a.download, make(a.download, x => used.has(x))); }
    a.download = given.get(a.download);
    a.dataset.named = "1";
  };
  document.addEventListener("click", e => { const a = e.target.closest?.("a[download]"); if (a) rename(a); }, true);
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { rename(this); return click.call(this); };
  window.toraZip = () => {
    if (!window.JSZip || JSZip.prototype.toraNamed) return;
    const file = JSZip.prototype.file;
    JSZip.prototype.toraNamed = true;
    JSZip.prototype.file = function (name, data, options) {
      if (arguments.length < 2) return file.call(this, name);
      return file.call(this, make(name, x => Boolean(this.files[x])), data, options);
    };
  };
  window.toraZip();
})();
