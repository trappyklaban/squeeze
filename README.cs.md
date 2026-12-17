<p align="center">
  <img src="assets/icon.png" alt="Squeeze Logo" width="96" height="96" />
</p>

<h1 align="center">Squeeze</h1>

<p align="center">
  <strong>100% lokální drag &amp; drop desktopová aplikace pro zmenšení videí pod Discord limit (8 / 10 / 25 MB), převod obrázků a screenshotů do WebP/AVIF, ořez klipů a tvorbu GIFů.</strong>
</p>

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.cs.md"><strong>🇨🇿 Česky</strong></a>
</p>

<p align="center">
  <a href="https://github.com/trappyklaban/squeeze/releases/latest">
    <img src="https://img.shields.io/github/v/release/trappyklaban/squeeze?style=flat-square&color=059669&label=St%C3%A1hnout" alt="Poslední verze" />
  </a>
  <img src="https://img.shields.io/badge/100%25-Lok%C3%A1ln%C4%9B%20%26%20Offline-059669?style=flat-square" alt="100% Lokálně" />
  <img src="https://img.shields.io/badge/Electron-35-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/J%C3%A1dro-ffmpeg%20%2B%20sharp-10B981?style=flat-square" alt="ffmpeg + sharp" />
  <img src="https://img.shields.io/badge/Licence-MIT-22C55E?style=flat-square" alt="MIT Licence" />
</p>

---

## ✨ Co Squeeze umí

- 🎮 **Video pod Discord limit jedním přetažením** — Zmenší video spolehlivě pod **8 MB**, **10 MB**, **25 MB** nebo **vlastní limit** pomocí 2-pass H.264/AAC kódování a chytrého přizpůsobení rozlišení.
- 🖼️ **Převod obrázků & screenshotů (WebP / AVIF / PNG / JPEG)** — Hromadné přetažení, nastavení kvality a max. šířky, odstranění EXIF metadat a přehledné zobrazení úspory (`48 MB → 9,4 MB · -80%`).
- 📋 **Okamžité vložení screenshotu (`Ctrl+V`)** — Vyfoť obrazovku (`Win+Shift+S`), stiskni `Ctrl+V` v aplikaci a screenshot se okamžitě uloží optimalizovaný do WebP/AVIF.
- ✂️ **Ořez klipu s živým náhledem** — Vyber přesný začátek a konec videa přímo v přehrávači. Podporuje okamžitý bezztrátový střih (`copy`) i překódování do MP4 (včetně Discord limitu).
- 🎞️ **Video → GIF** — Ostré GIFy s 2-krokovou optimalizovanou paletou (`palettegen` + `paletteuse`), výběrem FPS a šířky.
- 🔒 **Žádné nahrávání na cizí servery** — Vše běží 100% lokálně na tvém počítači nad `ffmpeg-static` a `sharp`.
- 🌍 **Čeština & Angličtina + Světlý / Tmavý režim** — Přepnutí jedním kliknutím v horní liště.

---

## ⬇️ Stažení (Windows)

Hotovou verzi stáhneš přímo z **[GitHub Releases](https://github.com/trappyklaban/squeeze/releases/latest)**:

- **Instalátor:** `Squeeze-Setup-1.0.0.exe` — klasický instalátor pro Windows se zástupcem v nabídce Start a na ploše
- **Portable:** `Squeeze-Portable-1.0.0.exe` — přenosná verze bez instalace

> Žádné další nastavování není potřeba — `ffmpeg` i `sharp` jsou zabalené přímo uvnitř aplikace.

---

## 🛠️ Spuštění ze zdrojového kódu

### Požadavky
- [Node.js](https://nodejs.org/) 20 nebo novější

### Vývojový režim
```bash
git clone https://github.com/trappyklaban/squeeze.git
cd squeeze
npm install
npm run dev
```

### Spuštění testů
```bash
npm test
```

### Sestavení Windows instalátoru a Portable `.exe`
```bash
npm run build:win
```
Výsledné soubory se vygenerují do složky `release/` (`Squeeze-Setup-1.0.0.exe` a `Squeeze-Portable-1.0.0.exe`).

---

## 🧩 Technologie

- **Desktop:** Electron 35 (izolovaný preload IPC + lokální `squeeze-media://` streamování pro video náhledy)
- **UI:** React 19, TypeScript, Tailwind CSS, Lucide Icons, Plus Jakarta Sans
- **Mediální jádro:** [`ffmpeg-static`](https://github.com/eugeneware/ffmpeg-static) + [`sharp`](https://sharp.pixelplumbing.com/)

---

## 📄 Licence

Vydáno pod licencí [MIT](LICENSE).
