# Tora Converter V2
- Header dan footer seragam (Instagram, Donasi, kredit), menu mobile.
- Beranda: hero baru, jam dan tanggal Indonesia, tiga langkah, ajakan donasi.
- Halaman alat: cara pakai, progres, status berhasil/gagal, akses keyboard.
- Tema baru di assets/css/v2.css (style.css lama tetap dipakai sebagai dasar).
- Perbaikan: pesan pencarian kosong, pisah PDF bisa diulang, halaman placeholder jadi pengalihan.
- Catatan: Kompres PDF hanya mengoptimalkan struktur; ukuran belum tentu turun.

## SEO
Halaman statis per alat, meta unik, canonical, Open Graph, breadcrumb, FAQ, blog, sitemap, robots, 404. Konfigurasi di seo.json, lalu jalankan `python seo.py`.

## Tora Converter, tahap 1
Nama dan logo baru, tema gelap harimau, ticker, maskot beranda, antrean 12 file, CSS disatukan (tora.css), penyesuaian InfinityFree.

## Versi final (Indonesia)
Tutorial per alat, keunggulan, dukungan developer, popup bookmark, layar pembuka, halaman info. Belum: 11 bahasa dan hreflang.

## Pengujian (Chromium, pustaka CDN diganti lokal)
Tujuh alat gambar, gabung/pisah/kompres PDF, batas 12, menu mobile, jam, link internal, popup bookmark. Belum diuji: PDF ke PNG/JPG, Safari/HP asli, deploy.

## Maskot, tahap 1
Tiger Awakening, gerak idle, reaksi klik/berhasil/gagal/bagian halaman, tombol kurangi animasi (tiger.js).

## Tahap 2
Bahasa EN/MS/JA (antarmuka), 8 ekspresi idle, transisi cakaran, partikel dan asap, dua baris teks berjalan, kartu fakta.

## Tahap 3
Perbaikan layar hijau pada cakaran; SFX sintetis, mute, ambient; head tracking, magnetic, neon, liquid fill, parallax, motion blur; bahasa zh, ko, ar (RTL).

## Revisi
Terjemahan antarmuka dan pesan alat lengkap (EN, MS, JA, ZH, KO, AR); suara auman dan cakaran dari rekaman; poles kecil. Panduan, FAQ, info, dan blog masih Indonesia.

## Revisi 2
Tutorial, FAQ, info, blog diterjemahkan (isi panjang: Inggris untuk semua bahasa non-Indonesia); pencocokan teks tak peka huruf besar; raungan intro (ketuk); fade-up beranda.

## Revisi 3
Alat baru: penghapus latar (u2netp), pemotong gambar, gambar ke PDF, ekstraktor teks (OCR); dekorasi latar; SEO halaman alat baru.

## Revisi final
Nama file hasil; OCR mode teliti; pratinjau pemotong; penghapus latar mode teliti (silueta, Apache-2.0 U-2-Net) + perapian tepi; ikon SVG; popup dukungan; langkah penggunaan diterjemahkan.
