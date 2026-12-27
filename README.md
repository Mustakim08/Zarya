# ZARYA — Website Update

Website induk ZARYA dengan tema anime-antariksa, konten berbahasa Indonesia, tampilan responsif, mode terang/gelap, animasi latar CSS, dan SEO dasar.

## Struktur hosting

Letakkan isi folder ini di direktori yang sama dengan folder `ToraConverter`:

```text
htdocs/
├── index.html
├── style.css
├── script.js
├── assets/
│   ├── zarya-mark.svg
│   └── mascot.webp
└── ToraConverter/
    └── index.html
```

Tautan proyek Tora Converter sudah diarahkan ke `./ToraConverter/index.html`.

## Sebelum dipublikasikan

Ganti `USERNAME_KAMU` pada dua tautan di `index.html` dengan username Instagram dan Saweria milikmu. Tautan tersebut berada di bagian `#kontak`.

## SEO

Sudah disertakan judul halaman, deskripsi, kata kunci, canonical URL, Open Graph, Twitter Card, alt gambar, bahasa dokumen Indonesia, dan data terstruktur Person. Setelah situs stabil, tambahkan sitemap.xml dan daftarkan domain di Google Search Console.

Tidak ada library JavaScript eksternal. Font Nunito Sans dan Space Mono dimuat dari Google Fonts; jika koneksi font gagal, situs memakai font sistem.
