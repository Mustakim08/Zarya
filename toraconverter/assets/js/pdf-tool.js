
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const el = {
    title: $("pdfToolTitle"),
    description: $("pdfToolDescription"),
    input: $("pdfInput"),
    dropZone: $("pdfDropZone"),
    hint: $("pdfUploadHint"),
    fileList: $("pdfFileList"),
    queueCount: $("pdfQueueCount"),
    splitSettings: $("splitSettings"),
    pageRange: $("pageRange"),
    process: $("pdfProcessButton"),
    clear: $("pdfClearButton"),
    status: $("pdfStatus"),
    results: $("pdfResults"),
    resultsList: $("pdfResultsList"),
    zip: $("pdfZipButton"),
    year: $("pdfYear")
  };

  const MAX_FILES = 12;
  const MAX_SIZE = 50 * 1024 * 1024;
  const MAX_PAGES_TO_RENDER = 30;

  const configs = {
    "pdf-to-png": {
      title: "PDF ke PNG",
      description: "Ubah setiap halaman PDF menjadi gambar PNG.",
      mode: "images",
      mime: "image/png",
      extension: "png",
      maxFiles: 1
    },

    "pdf-to-jpg": {
      title: "PDF ke JPG",
      description: "Ubah setiap halaman PDF menjadi gambar JPG.",
      mode: "images",
      mime: "image/jpeg",
      extension: "jpg",
      maxFiles: 1
    },

    "merge-pdf": {
      title: "Gabungkan PDF",
      description: "Satukan beberapa file PDF menjadi satu dokumen.",
      mode: "merge",
      maxFiles: 12
    },

    "split-pdf": {
      title: "Pisahkan PDF",
      description: "Ambil halaman tertentu dari dokumen PDF.",
      mode: "split",
      maxFiles: 1
    },

    "compress-pdf": {
      title: "Kompres PDF",
      description: "Optimalkan struktur file PDF untuk mencoba mengurangi ukurannya.",
      mode: "compress",
      maxFiles: 1
    }
  };

  const params = new URLSearchParams(location.search);
  const slug = params.get("tool") || document.body.dataset.tool || "pdf-to-png";
  const config = configs[slug] || configs["pdf-to-png"];

  let queue = [];
  let outputs = [];
  let nextId = 1;
  let processing = false;

  el.title.textContent = config.title;
  el.description.textContent = config.description;
  el.year.textContent = new Date().getFullYear();
  el.input.multiple = config.mode === "merge";

  if (config.mode === "merge") {
    el.hint.textContent = "Format PDF · Pilih 2–12 file · Maksimal 50 MB per file";
  }

  if (config.mode === "split") {
    el.splitSettings.hidden = false;
  }

  if (config.mode === "images" && window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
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

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function baseName(filename) {
    return filename.replace(/\.pdf$/i, "");
  }

  function updateControls() {
    bar.hidden = !processing;
    const hasPending = queue.some(item =>
      item.status === "Menunggu" || item.status === "Gagal"
    );

    const enoughFiles =
      config.mode !== "merge" || queue.length >= 2;

    const hasResults = outputs.length > 0;

    el.queueCount.textContent =
      `${queue.length}/${config.maxFiles} file`;

    el.input.disabled =
      processing || queue.length >= config.maxFiles;

    el.process.disabled =
      processing || !hasPending || !enoughFiles;

    el.clear.disabled = processing || queue.length === 0;
    el.results.hidden = !hasResults;

    el.zip.disabled =
      processing || !hasResults || typeof JSZip === "undefined";
  }

  function renderQueue() {
    el.fileList.replaceChildren();

    if (queue.length === 0) {
      const empty = document.createElement("p");
      empty.className = "ch-empty";
      empty.textContent = "Belum ada PDF yang dipilih.";
      el.fileList.appendChild(empty);
      updateControls();
      return;
    }

    queue.forEach(item => {
      const card = document.createElement("div");
      card.className = "ch-file-item";

      const preview = document.createElement("div");
      preview.className = "pdf-file-icon";
      preview.textContent = "PDF";

      const info = document.createElement("div");
      info.className = "ch-file-info";

      const name = document.createElement("span");
      name.className = "ch-file-name";
      name.textContent = item.file.name;

      const size = document.createElement("span");
      size.className = "ch-file-meta";
      size.textContent = formatBytes(item.file.size);

      const status = document.createElement("span");
      status.className = "ch-file-status";
      status.textContent = item.error || item.status;

      if (item.status === "Selesai") status.classList.add("done");
      if (item.status === "Gagal") status.classList.add("error");

      info.append(name, size, status);

      const buttons = document.createElement("div");
      buttons.className = "ch-file-buttons";

      const remove = document.createElement("button");
      remove.className = "ch-small-button remove";
      remove.textContent = "Hapus";
      remove.disabled = processing;

      remove.addEventListener("click", () => removeFile(item.id));

      buttons.appendChild(remove);
      card.append(preview, info, buttons);
      el.fileList.appendChild(card);
    });

    updateControls();
  }

  function renderResults() {
    el.resultsList.replaceChildren();
    el.results.hidden = outputs.length === 0;

    outputs.forEach(output => {
      const card = document.createElement("article");
      card.className = "ch-result-card";

      const preview = document.createElement("div");
      preview.className = "ch-result-preview";

      if (output.isImage && output.url) {
        const image = document.createElement("img");
        image.src = output.url;
        image.alt = output.name;
        preview.appendChild(image);
      } else {
        preview.classList.add("pdf-result-icon");
        preview.textContent = "PDF";
      }

      const info = document.createElement("div");
      info.className = "ch-result-info";

      const name = document.createElement("strong");
      name.textContent = output.name;

      const size = document.createElement("span");
      size.textContent = formatBytes(output.blob.size);

      info.append(name, size);

      const download = document.createElement("button");
      download.className = "ch-primary";
      download.textContent = "Unduh";
      download.addEventListener("click", () => {
        downloadFile(output.url, output.name);
      });

      card.append(preview, info, download);
      el.resultsList.appendChild(card);
    });

    updateControls();
  }

  function addFiles(fileList) {
    if (processing) return;

    const files = Array.from(fileList);
    const messages = [];
    let added = 0;

    for (const file of files) {
      if (queue.length >= config.maxFiles) {
        messages.push(`Maksimal ${config.maxFiles} file untuk alat ini.`);
        break;
      }

      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        messages.push(`${file.name}: file bukan PDF.`);
        continue;
      }

      if (file.size > MAX_SIZE) {
        messages.push(`${file.name}: ukuran melebihi 50 MB.`);
        continue;
      }

      queue.push({
        id: nextId++,
        file,
        status: "Menunggu",
        error: ""
      });

      added++;
    }

    renderQueue();

    if (messages.length) {
      setStatus(messages.join(" "));
    } else if (added) {
      setStatus(`${added} file PDF berhasil ditambahkan.`);
    }

    el.input.value = "";
  }

  function removeFile(id) {
    if (processing) return;

    queue = queue.filter(item => item.id !== id);

    clearOutputs();
    renderQueue();
    setStatus("File dihapus dari antrean. Hasil sebelumnya juga dibersihkan.");
  }

  function clearOutputs() {
    outputs.forEach(output => {
      if (output.url) URL.revokeObjectURL(output.url);
    });

    outputs = [];
    renderResults();
  }

  function clearAll() {
    if (processing) return;

    queue = [];
    clearOutputs();
    renderQueue();
    setStatus("Semua file telah dihapus.");
  }

  function addOutput(blob, name, isImage = false) {
    const output = {
      blob,
      name,
      isImage,
      url: URL.createObjectURL(blob)
    };

    outputs.push(output);
    renderResults();
  }

  function downloadFile(url, filename) {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function canvasToBlob(canvas, mime) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (!blob) {
          reject(new Error("Browser gagal membuat gambar."));
          return;
        }
        resolve(blob);
      }, mime);
    });
  }

  async function convertPdfToImages(item) {
    if (!window.pdfjsLib) {
      throw new Error("PDF.js tidak termuat. Periksa koneksi internet lalu muat ulang.");
    }

    const data = new Uint8Array(await item.file.arrayBuffer());

    const pdf = await pdfjsLib.getDocument({ data }).promise;

    if (pdf.numPages > MAX_PAGES_TO_RENDER) {
      await pdf.destroy();
      throw new Error(
        `PDF memiliki ${pdf.numPages} halaman. Batas saat ini ${MAX_PAGES_TO_RENDER} halaman per proses.`
      );
    }

    const extension = config.extension;
    const mime = config.mime;
    const filename = baseName(item.file.name);

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      setProgress(pageNumber - 1, pdf.numPages);
      setStatus(`Merender halaman ${pageNumber} dari ${pdf.numPages}...`);

      const page = await pdf.getPage(pageNumber);
      const originalViewport = page.getViewport({ scale: 1 });

      const scale = Math.min(
        1.5,
        1800 / Math.max(originalViewport.width, originalViewport.height)
      );

      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      const context = canvas.getContext("2d", {
        alpha: mime !== "image/jpeg"
      });

      if (!context) throw new Error("Canvas tidak tersedia di browser.");

      if (mime === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({
        canvasContext: context,
        viewport
      }).promise;

      const blob = await canvasToBlob(canvas, mime);

      addOutput(
        blob,
        `${filename}-halaman-${pageNumber}.${extension}`,
        true
      );

      canvas.width = 0;
      canvas.height = 0;
    }

    await pdf.destroy();
  }

  async function loadPdf(file) {
    if (!window.PDFLib) {
      throw new Error("pdf-lib tidak termuat. Periksa koneksi internet lalu muat ulang.");
    }

    return PDFLib.PDFDocument.load(await file.arrayBuffer());
  }

  async function mergePdfs() {
    if (queue.length < 2) {
      throw new Error("Pilih minimal 2 file PDF untuk digabungkan.");
    }

    const merged = await PDFLib.PDFDocument.create();

    for (let index = 0; index < queue.length; index++) {
      const item = queue[index];

      item.status = "Memproses";
      renderQueue();
      setStatus(`Menggabungkan PDF ${index + 1} dari ${queue.length}...`);

      const source = await loadPdf(item.file);
      const pages = await merged.copyPages(source, source.getPageIndices());

      pages.forEach(page => merged.addPage(page));
    }

    const bytes = await merged.save({ useObjectStreams: true });
    const blob = new Blob([bytes], { type: "application/pdf" });

    addOutput(blob, "ToraConverter-Gabungan.pdf", false);

    queue.forEach(item => {
      item.status = "Selesai";
      item.error = "";
    });
  }

  function parsePageRange(value, totalPages) {
    if (!value.trim()) {
      throw new Error("Masukkan nomor halaman yang ingin dipisahkan.");
    }

    const selected = new Set();
    const parts = value.split(",");

    for (const rawPart of parts) {
      const part = rawPart.trim();

      if (!part) continue;

      const range = part.match(/^(\d+)\s*-\s*(\d+)$/);

      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);

        if (start < 1 || end > totalPages || start > end) {
          throw new Error(`Rentang ${part} tidak valid. Total halaman: ${totalPages}.`);
        }

        for (let page = start; page <= end; page++) {
          selected.add(page - 1);
        }
      } else if (/^\d+$/.test(part)) {
        const page = Number(part);

        if (page < 1 || page > totalPages) {
          throw new Error(`Halaman ${page} tidak tersedia. Total halaman: ${totalPages}.`);
        }

        selected.add(page - 1);
      } else {
        throw new Error(`Format halaman "${part}" tidak valid.`);
      }
    }

    return Array.from(selected).sort((a, b) => a - b);
  }

  async function splitPdf(item) {
    const source = await loadPdf(item.file);
    const pageIndices = parsePageRange(el.pageRange.value, source.getPageCount());

    const output = await PDFLib.PDFDocument.create();
    const pages = await output.copyPages(source, pageIndices);

    pages.forEach(page => output.addPage(page));

    const bytes = await output.save({ useObjectStreams: true });
    const blob = new Blob([bytes], { type: "application/pdf" });

    addOutput(blob, `${baseName(item.file.name)}-hasil-pisah.pdf`, false);
  }

  async function compressPdf(item) {
    const source = await loadPdf(item.file);

    // Optimasi struktur dasar. Tidak melakukan kompresi ulang gambar
    // yang tertanam di dalam PDF.
    const bytes = await source.save({
      useObjectStreams: true,
      objectsPerTick: 50
    });

    const blob = new Blob([bytes], { type: "application/pdf" });

    addOutput(blob, `${baseName(item.file.name)}-optimized.pdf`, false);

    const difference = item.file.size - blob.size;

    if (difference > 0) {
      setStatus(`Selesai. Ukuran berkurang ${formatBytes(difference)}.`);
    } else {
      setStatus(
        "PDF berhasil dioptimalkan, tetapi ukuran file tidak berkurang. Hasil bergantung pada struktur PDF."
      );
    }
  }

  async function processSingle(item) {
    if (config.mode === "images") {
      await convertPdfToImages(item);
    } else if (config.mode === "split") {
      await splitPdf(item);
    } else if (config.mode === "compress") {
      await compressPdf(item);
    }
  }

  async function processAll() {
    if (processing || queue.length === 0) return;

    if (config.mode === "merge") {
      if (queue.length < 2) {
        setStatus("Pilih minimal 2 file PDF untuk digabungkan.");
        return;
      }
    }

    processing = true;
    setProgress();
    updateControls();
    setStatus("Menyiapkan file kamu...");

    try {
      if (config.mode === "merge") {
        try {
          await mergePdfs();
        } catch (error) {
          queue.forEach(item => {
            if (item.status !== "Selesai") {
              item.status = "Gagal";
              item.error = error.message;
            }
          });
          throw error;
        }
      } else {
        const pending = queue.filter(item =>
          item.status === "Menunggu" || item.status === "Gagal"
        );

        for (const item of pending) {
          item.status = "Memproses";
          item.error = "";
          renderQueue();

          try {
            await processSingle(item);
            item.status = "Selesai";
          } catch (error) {
            item.status = "Gagal";
            item.error = error.message || "Proses PDF gagal.";
          }

          renderQueue();
        }
      }

      const failed = queue.filter(item => item.status === "Gagal").length;
      const completed = queue.filter(item => item.status === "Selesai").length;

      if (config.mode !== "compress") {
        setStatus(
          `${failed ? "Selesai." : "File kamu siap!"} ${completed} file berhasil diproses, ${failed} gagal.`,
          failed ? "err" : "ok"
        );
      } else if (failed) {
        setStatus(queue.find(i => i.error)?.error || "Proses gagal.", "err");
      }
    } catch (error) {
      setStatus(error.message || "Terjadi kesalahan saat memproses PDF.");
    } finally {
      processing = false;
      renderQueue();
      renderResults();
    }
  }

  async function downloadZip() {
    if (!outputs.length) return;

    if (typeof JSZip === "undefined") {
      setStatus("Library ZIP tidak termuat. Unduh file satu per satu.");
      return;
    }

    el.zip.disabled = true;
    setStatus("Sedang membuat file ZIP...");

    try {
      const zip = new JSZip();

      outputs.forEach(output => {
        zip.file(output.name, output.blob);
      });

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);

      downloadFile(url, "ToraConverter-Hasil-PDF.zip");
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      setStatus("File ZIP berhasil dibuat.");
    } catch (error) {
      setStatus("Gagal membuat ZIP. Silakan unduh satu per satu.");
    } finally {
      updateControls();
    }
  }

  el.input.addEventListener("change", event => {
    addFiles(event.target.files);
  });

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

  el.pageRange.addEventListener("input", () => {
    if (processing) return;
    queue.forEach(item => { item.status = "Menunggu"; item.error = ""; });
    renderQueue();
  });

  el.process.addEventListener("click", processAll);
  el.clear.addEventListener("click", clearAll);
  el.zip.addEventListener("click", downloadZip);

  window.addEventListener("beforeunload", () => {
    outputs.forEach(output => {
      if (output.url) URL.revokeObjectURL(output.url);
    });
  });

  renderQueue();
  renderResults();

  if (!window.PDFLib || !window.pdfjsLib || !window.JSZip) {
    setStatus(
      "Beberapa pustaka belum termuat. Pastikan internet aktif, lalu muat ulang halaman."
    );
  }
})();
