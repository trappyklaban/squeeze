<p align="center">
  <img src="assets/icon.png" alt="Squeeze Logo" width="96" height="96" />
</p>

<h1 align="center">Squeeze</h1>

<p align="center">
  <strong>100% local drag &amp; drop desktop optimizer for Discord videos (8 / 10 / 25 MB), WebP/AVIF images &amp; screenshots, clip trimming, and GIFs.</strong>
</p>

<p align="center">
  <a href="README.md"><strong>🇬🇧 English</strong></a> · <a href="README.cs.md">🇨🇿 Česky</a>
</p>

<p align="center">
  <a href="https://github.com/trappyklaban/squeeze/releases/latest">
    <img src="https://img.shields.io/github/v/release/trappyklaban/squeeze?style=flat-square&color=059669&label=Download" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/100%25-Local%20%26%20Offline-059669?style=flat-square" alt="100% Local" />
  <img src="https://img.shields.io/badge/Electron-35-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Engine-ffmpeg%20%2B%20sharp-10B981?style=flat-square" alt="ffmpeg + sharp" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

---

## ✨ Features

- 🎮 **One-Drop Discord Video Compression** — Shrink videos reliably under **8 MB**, **10 MB**, **25 MB**, or a **custom MB** limit using accurate 2-pass H.264/AAC encoding and smart resolution scaling.
- 🖼️ **WebP / AVIF / PNG / JPEG Batch Optimizer** — Drag & drop dozens of images or screenshots at once, resize to max width, strip EXIF metadata, and inspect exact **before → after** savings (`-78%`).
- 📋 **Instant Screenshot Paste (`Ctrl+V`)** — Take a screenshot (`Win+Shift+S`), press `Ctrl+V` in Squeeze, and convert it straight to crisp WebP/AVIF.
- ✂️ **Interactive Clip Trimmer** — Scrub live local video previews with a dual-handle timeline (`Start` / `End`), exporting either via instant lossless stream copy or re-encoded MP4 (optionally under a Discord size limit).
- 🎞️ **High-Quality Video → GIF** — Generates crisp animated GIFs using ffmpeg's 2-stage palette filtergraph (`palettegen` + `paletteuse`) with configurable FPS and width.
- 🔒 **Zero Cloud Uploads** — Everything runs locally on your machine using bundled `ffmpeg-static` and `sharp`.
- 🌍 **Czech & English UI + Light & Dark Themes** — Switch between **CZ** / **EN** and **Light** / **Dark** anytime with one click.

---

## ⬇️ Download (Windows)

Grab the latest ready-to-use build from **[GitHub Releases](https://github.com/trappyklaban/squeeze/releases/latest)**:

- **Installer:** `Squeeze-Setup-1.0.0.exe` — standard Windows installer with Start Menu & Desktop shortcuts
- **Portable:** `Squeeze-Portable-1.0.0.exe` — run directly without installation

> No extra setup needed — `ffmpeg` and `sharp` are bundled directly inside the app.

---

## 🛠️ Run from Source

### Prerequisites
- [Node.js](https://nodejs.org/) 20 or newer

### Development
```bash
git clone https://github.com/trappyklaban/squeeze.git
cd squeeze
npm install
npm run dev
```

### Run Unit Tests
```bash
npm test
```

### Build Windows Installer & Portable `.exe`
```bash
npm run build:win
```
Packaged builds are written to the `release/` folder (`Squeeze-Setup-1.0.0.exe` and `Squeeze-Portable-1.0.0.exe`).

> **Note for npm 11+ / Node 26 users:** Native install scripts for `electron`, `esbuild`, `ffmpeg-static`, and `sharp` are pre-listed in `allowScripts` in `package.json`.

---

## 🧩 Tech Stack

- **Desktop Shell:** Electron 35 (context-isolated preload IPC + allowlisted `squeeze-media://` Range streaming)
- **UI:** React 19, TypeScript, Tailwind CSS, Lucide Icons, Plus Jakarta Sans
- **Media Engines:** [`ffmpeg-static`](https://github.com/eugeneware/ffmpeg-static) + [`sharp`](https://sharp.pixelplumbing.com/)

---

## 📄 License

Released under the [MIT License](LICENSE).
