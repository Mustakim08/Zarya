
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const el = {
    title: $("toolTitle"),
    description: $("toolDescription"),
    input: $("fileInput"),
    dropZone: $("dropZone"),
    fileList: $("fileList"),
    queueCount: $("queueCount"),
    formatSettings: $("formatSettings"),
    formatSelect: $("formatSelect"),
    qualitySettings: $("qualitySettings"),
    qualityInput: $("qualityInput"),
    qualityValue: $("qualityValue"),
    resizeSettings: $("resizeSettings"),
    resizeWidth: $("resizeWidth"),
    resizeHeight: $("resizeHeight"),
    convert: $("convertButton"),
    clear: $("clearButton"),
    status: $("conversionStatus"),
    results: $("resultsSection"),
    resultsList: $("resultsList"),
    zip: $("downloadZipButton"),
    year: $("currentYear")
  };

  const MAX_FILES = 12;
  const MAX_FILE_SIZE = 30 * 1024 * 1024;

  const tools = {
    "jpg-to-png": {
      title: "JPG ke PNG",
      description: "Ubah gambar JPG menjadi format PNG.",
      allowed: ["image/jpeg"],
      accept: ".jpg,.jpeg",
      output: "image/png",
      suffix: "png"
    },
    "png-to-jpg": {
      title: "PNG ke JPG",
      description: "Ubah gambar PNG menjadi format JPG.",
      allowed: ["image/png"],
      accept: ".png",
      output: "image/jpeg",
      suffix: "jpg"
    },
    "webp-to-jpg": {
      title: "WEBP ke JPG",
      description: "Ubah gambar WEBP menjadi format JPG.",
      allowed: ["image/webp"],
      accept: ".webp",
      output: "image/jpeg",
      suffix: "jpg"
    },
    "jpg-to-webp": {
      title: "JPG ke WEBP",
      description: "Ubah gambar JPG menjadi format WEBP.",
      allowed: ["image/jpeg"],
      accept: ".jpg,.jpeg",
      output: "image/webp",
      suffix: "webp"
    },
    "png-to-webp": {
      title: "PNG ke WEBP",
      description: "Ubah gambar PNG menjadi format WEBP.",
      allowed: ["image/png"],
      accept: ".png",
      output: "image/webp",
      suffix: "webp"
    },
    "image-compressor": {
      title: "Kompres Gambar",
      description: "Kurangi ukuran gambar dengan mengatur kualitasnya.",
      allowed: ["image/jpeg", "image/png", "image/webp"],
      accept: ".jpg,.jpeg,.png,.webp",
      dynamicFormat: true,
      suffix: "compressed"
    },
    "image-resizer": {
      title: "Ubah Ukuran Gambar",
      description: "Sesuaikan dimensi gambar tanpa mengubah rasio aslinya.",
      allowed: ["image/jpeg", "image/png", "image/webp"],
      accept: ".jpg,.jpeg,.png,.webp",
      resize: true,
      suffix: "resized"
    }
  };

  let slug = new URLSearchParams(location.search).get("tool") || document.body.dataset.tool || "jpg-to-png";
  slug = slug.split("/").pop().replace(/\.html$/i, "");

  const config = tools[slug] || tools["jpg-to-png"];

  let queue = [];
  let nextId = 1;
  let isProcessing = false;

  el.title.textContent = config.title;
  el.description.textContent = config.description;
  el.input.accept = config.accept;
  el.year.textContent = new Date().getFullYear();

  if (config.dynamicFormat) {
    el.formatSettings.hidden = false;
    el.qualitySettings.hidden = false;
  }

  if (config.resize) {
    el.resizeSettings.hidden = false;
  }

  if (
    !config.dynamicFormat &&
    !config.resize &&
    (config.output === "image/jpeg" || config.output === "image/webp")
  ) {
    el.qualitySettings.hidden = false;
  }

  function getMime(file) {
    if (file.type) return file.type.toLowerCase();

    const name = file.name.toLowerCase();

    if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
    if (name.endsWith(".png")) return "image/png";
    if (name.endsWith(".webp")) return "image/webp";

    return "";
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function setStatus(message, state = "") {
    el.status.textContent = message;
    el.status.dataset.state = state;
  }

  const bar = document.createElement("progress");
  bar.className = "work";
  bar.hidden = true;
  bar.setAttribute("aria-label", "Progres pemrosesan");
  el.status.before(bar);

  function setProgress(done, total) {
    if (total) { bar.max = total; bar.value = done; }
    else bar.removeAttribute("value");
  }

  // Area unggah bisa dibuka lewat keyboard
  el.dropZone.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); el.input.click(); }
  });

  function updateControls() {
    bar.hidden = !isProcessing;
    const pending = queue.some(item =>
      item.status === "Menunggu" || item.status === "Gagal"
    );

    const completed = queue.some(item => item.status === "Selesai");

    el.queueCount.textContent = `${queue.length}/${MAX_FILES} gambar`;
    el.input.disabled = queue.length >= MAX_FILES || isProcessing;
    el.convert.disabled = !pending || isProcessing;
    el.clear.disabled = queue.length === 0 || isProcessing;
    el.results.hidden = !completed;

    el.zip.disabled =
      !completed || isProcessing || typeof JSZip === "undefined";
  }

  function renderQueue() {
    el.fileList.replaceChildren();

    if (queue.length === 0) {
      const empty = document.createElement("p");
      empty.className = "ch-empty";
      empty.textContent = "Belum ada gambar yang dipilih.";
      el.fileList.appendChild(empty);
      updateControls();
      renderResults();
      return;
    }

    queue.forEach(item => {
      const card = document.createElement("div");
      card.className = "ch-file-item";

      const preview = document.createElement("div");
      preview.className = "ch-file-preview";

      const image = document.createElement("img");
      image.src = item.previewUrl;
      image.alt = "Preview gambar asli";
      preview.appendChild(image);

      const info = document.createElement("div");
      info.className = "ch-file-info";

      const name = document.createElement("span");
      name.className = "ch-file-name";
      name.textContent = item.file.name;

      const meta = document.createElement("span");
      meta.className = "ch-file-meta";
      meta.textContent = formatBytes(item.file.size);

      const status = document.createElement("span");
      status.className = "ch-file-status";
      status.textContent = item.error || item.status;

      if (item.status === "Selesai") status.classList.add("done");
      if (item.status === "Gagal") status.classList.add("error");

      info.append(name, meta, status);

      const buttons = document.createElement("div");
      buttons.className = "ch-file-buttons";

      const remove = document.createElement("button");
      remove.className = "ch-small-button remove";
      remove.textContent = "Hapus";
      remove.disabled = isProcessing;
      remove.addEventListener("click", () => removeFile(item.id));

      buttons.appendChild(remove);
      card.append(preview, info, buttons);
      el.fileList.appendChild(card);
    });

    updateControls();
    renderResults();
  }

  function renderResults() {
    el.resultsList.replaceChildren();

    const completed = queue.filter(item =>
      item.status === "Selesai" && item.outputUrl
    );

    el.results.hidden = completed.length === 0;

    completed.forEach(item => {
      const card = document.createElement("article");
      card.className = "ch-result-card";

      const preview = document.createElement("div");
      preview.className = "ch-result-preview";

      const image = document.createElement("img");
      image.src = item.outputUrl;
      image.alt = "Hasil " + item.outputName;
      preview.appendChild(image);

      const info = document.createElement("div");
      info.className = "ch-result-info";

      const name = document.createElement("strong");
      name.textContent = item.outputName;

      const size = document.createElement("span");
      size.textContent =
        `${formatBytes(item.outputBlob.size)} · Hasil konversi`;

      info.append(name, size);

      const download = document.createElement("button");
      download.className = "ch-primary";
      download.textContent = "Unduh";
      download.addEventListener("click", () => {
        downloadFile(item.outputUrl, item.outputName);
      });

      card.append(preview, info, download);
      el.resultsList.appendChild(card);
    });
  }

  function addFiles(fileList) {
    if (isProcessing) return;

    let added = 0;
    const messages = [];

    for (const file of Array.from(fileList)) {
      if (queue.length >= MAX_FILES) {
        messages.push("Maksimal hanya 12 gambar.");
        break;
      }

      if (!config.allowed.includes(getMime(file))) {
        messages.push(`${file.name}: format tidak sesuai alat ini.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        messages.push(`${file.name}: ukuran melebihi 30 MB.`);
        continue;
      }

      queue.push({
        id: nextId++,
        file,
        previewUrl: URL.createObjectURL(file),
        outputUrl: null,
        outputBlob: null,
        outputName: "",
        status: "Menunggu",
        error: ""
      });

      added++;
    }

    renderQueue();

    if (messages.length) {
      setStatus(messages.join(" "));
    } else if (added) {
      setStatus(`${added} gambar berhasil ditambahkan.`);
    }

    el.input.value = "";
  }

  function removeFile(id) {
    if (isProcessing) return;

    const item = queue.find(entry => entry.id === id);
    if (!item) return;

    URL.revokeObjectURL(item.previewUrl);
    if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);

    queue = queue.filter(entry => entry.id !== id);

    renderQueue();
    setStatus("Gambar dihapus dari antrean.");
  }

  function clearAll() {
    if (isProcessing) return;

    queue.forEach(item => {
      URL.revokeObjectURL(item.previewUrl);
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    });

    queue = [];
    renderQueue();
    setStatus("Semua gambar telah dihapus.");
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
      image.src = url;
    });
  }

  function getOutputType(item) {
    if (config.dynamicFormat) return el.formatSelect.value;
    if (config.resize) return getMime(item.file);
    return config.output;
  }

  function getDimensions(image) {
    let width = image.naturalWidth;
    let height = image.naturalHeight;

    if (config.resize) {
      const requestedWidth = Number(el.resizeWidth.value);
      const requestedHeight = Number(el.resizeHeight.value);

      if (requestedWidth > 0 || requestedHeight > 0) {
        const maxWidth = requestedWidth > 0 ? requestedWidth : width;
        const maxHeight = requestedHeight > 0 ? requestedHeight : height;

        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);

        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }
    }

    return { width, height };
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (!blob) {
          reject(new Error("Browser gagal memproses gambar."));
          return;
        }
        resolve(blob);
      }, mime, quality);
    });
  }

  function getExtension(mime) {
    if (mime === "image/jpeg") return "jpg";
    if (mime === "image/png") return "png";
    if (mime === "image/webp") return "webp";
    return "png";
  }

  async function convertOne(item) {
    const image = await loadImage(item.previewUrl);
    const dimensions = getDimensions(image);
    const outputType = getOutputType(item);

    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia di browser.");

    // Format JPG tidak mendukung transparansi.
    if (outputType === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const quality = Number(el.qualityInput.value) / 100;

    const blob = await canvasToBlob(
      canvas,
      outputType,
      outputType === "image/jpeg" || outputType === "image/webp"
        ? quality
        : undefined
    );

    const extension = getExtension(blob.type);
    const originalName = item.file.name.replace(/\.[^.]+$/, "");
    const suffix = config.suffix || "converted";

    item.outputBlob = blob;
    item.outputName = `${originalName}-${suffix}.${extension}`;
    item.outputUrl = URL.createObjectURL(blob);
    item.status = "Selesai";
    item.error = "";
  }

  async function convertAll() {
    if (isProcessing) return;

    const pending = queue.filter(item =>
      item.status === "Menunggu" || item.status === "Gagal"
    );

    if (!pending.length) {
      setStatus("Tidak ada gambar yang perlu dikonversi.");
      return;
    }

    isProcessing = true;
    updateControls();

    let success = queue.filter(item => item.status === "Selesai").length;
    let failed = 0;

    try {
      for (const item of pending) {
        item.status = "Memproses";
        item.error = "";
        renderQueue();
        setProgress(pending.indexOf(item), pending.length);
        setStatus(`Memproses file kamu (${pending.indexOf(item) + 1}/${pending.length})...`);
        await new Promise(r => setTimeout(r, 30));

        try {
          await convertOne(item);
          success++;
        } catch (error) {
          item.status = "Gagal";
          item.error = error.message || "Konversi gagal.";
          failed++;
        }

        renderQueue();
      }
    } finally {
      isProcessing = false;
      renderQueue();

      setStatus(
        `${failed ? "Selesai." : "File kamu siap!"} ${success} gambar berhasil, ${failed} gambar gagal.`, failed ? "err" : "ok"
      );
    }
  }

  function downloadFile(url, filename) {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function downloadZip() {
    const completed = queue.filter(item => item.outputBlob);

    if (!completed.length) return;

    if (typeof JSZip === "undefined") {
      setStatus("Library ZIP tidak termuat. Unduh hasil satu per satu.");
      return;
    }

    el.zip.disabled = true;
    setStatus("Sedang membuat file ZIP...");

    try {
      const zip = new JSZip();

      completed.forEach((item, index) => {
        zip.file(`${index + 1}-${item.outputName}`, item.outputBlob);
      });

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);

      downloadFile(url, "ToraConverter-Hasil-Gambar.zip");
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      setStatus("File ZIP berhasil dibuat.");
    } catch (error) {
      setStatus("Gagal membuat ZIP. Coba unduh gambar satu per satu.");
    } finally {
      updateControls();
    }
  }

  el.input.addEventListener("change", event => addFiles(event.target.files));

  el.dropZone.addEventListener("dragover", event => {
    event.preventDefault();
    el.dropZone.classList.add("dragover");
  });

  el.dropZone.addEventListener("dragleave", () => {
    el.dropZone.classList.remove("dragover");
  });

  el.dropZone.addEventListener("drop", event => {
    event.preventDefault();
    el.dropZone.classList.remove("dragover");
    addFiles(event.dataTransfer.files);
  });

  el.convert.addEventListener("click", convertAll);
  el.clear.addEventListener("click", clearAll);
  el.zip.addEventListener("click", downloadZip);

  el.qualityInput.addEventListener("input", () => {
    el.qualityValue.textContent = el.qualityInput.value + "%";
  });

  window.addEventListener("beforeunload", () => {
    queue.forEach(item => {
      URL.revokeObjectURL(item.previewUrl);
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    });
  });

  renderQueue();
})();
