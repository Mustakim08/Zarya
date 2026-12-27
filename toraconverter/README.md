# Tora Converter — V2

A lightweight static website starter built with HTML, CSS, and vanilla JavaScript.

## Included
- Responsive homepage with a bright, modern minimalist visual direction.
- Tora Converter branding: white/light background, teal accent, navy text.
- Search field and category filters for Image and PDF tools.
- About, Privacy Policy, Terms of Use, and Contact placeholder pages.
- Developer credit: **Created by Fajar Mustakim**.
- Tool page layout template.

## Run locally
1. Extract the ZIP archive.
2. Open the `Tora Converter` folder in Visual Studio Code.
3. Open `index.html` in a browser.

Recommended: install the **Live Server** extension in VS Code, then right-click `index.html` and choose **Open with Live Server**. The website can also be previewed by opening `index.html` directly.

## Server lokal (disarankan)
`python -m http.server 8000` di folder Tora Converter, lalu buka http://localhost:8000. Internet diperlukan untuk pustaka PDF/ZIP dari CDN.

## Tools
### Image
- JPG to PNG
- PNG to JPG
- WEBP to JPG
- JPG to WEBP
- PNG to WEBP
- Image Compressor
- Image Resizer

### PDF
- PDF to PNG
- PDF to JPG
- Merge PDF
- Split PDF
- Compress PDF

PDF to Word is intentionally excluded from the project scope.

## Project structure
```text
Tora Converter/
├── index.html
├── about.html
├── contact.html
├── privacy.html
├── terms.html
├── README.md
├── assets/
│   ├── css/style.css
│   └── js/main.js
└── tools/
    └── tool-template.html
```
