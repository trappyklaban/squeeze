import type { Language } from '../types/squeeze';

export interface Translations {
  localBadge: string;
  switchLanguage: string;
  themeToDark: string;
  themeToLight: string;

  // Modes
  modeDiscord: string;
  modeImage: string;
  modeTrim: string;
  modeGif: string;

  // Auto-squeeze toggle
  autoSqueeze: string;
  autoSqueezeHint: string;

  // Discord preset controls
  targetLimit: string;
  customMb: string;
  resolution: string;
  resolutionAuto: string;
  muteAudio: string;

  // Image preset controls
  format: string;
  quality: string;
  maxWidth: string;
  originalSize: string;
  stripExif: string;

  // Trim preset controls
  trimMethod: string;
  trimFastCopy: string;
  trimReencode: string;
  capUnderLimit: string;

  // GIF preset controls
  gifFps: string;
  gifWidth: string;

  // Drop zone
  dropTitle: string;
  dropTitleActive: string;
  dropSubtitle: string;
  dropSubtitleTrim: string;
  dropSubtitleGif: string;
  selectFiles: string;
  pasteScreenshot: string;
  dropOverlayTitle: string;
  dropOverlaySubtitle: string;

  // Staged preview / trim studio
  stagedTitle: string;
  trimStart: string;
  trimEnd: string;
  clipLength: string;
  resetTrim: string;
  dismissStaged: string;
  actionSqueezeVideo: string;
  actionOptimizeImage: string;
  actionExportClip: string;
  actionCreateGif: string;
  noAudioTrack: string;
  gifDurationWarning: string;

  // Output bar
  outputLabel: string;
  outputSameFolder: string;
  outputCustomFolder: string;
  changeFolder: string;
  openFolder: string;

  // Queue / history
  queueHeading: string;
  clearCompleted: string;
  statusQueued: string;
  statusProcessing: string;
  statusCompleted: string;
  statusCancelled: string;
  statusError: string;
  savedLabel: (percent: number) => string;
  largerLabel: (percent: number) => string;
  cancel: string;
  retry: string;
  openFile: string;
  showInFolder: string;
  copyImage: string;
  copiedImage: string;
  removeItem: string;

  // Feedback / errors
  clipboardNoImage: string;
  unsupportedFilesSkipped: (count: number) => string;
  engineMissingError: string;
  privacyFooter: string;
}

export const translations: Record<Language, Translations> = {
  cs: {
    localBadge: '100% lokálně',
    switchLanguage: 'Switch to English',
    themeToDark: 'Přepnout na tmavý režim',
    themeToLight: 'Přepnout na světlý režim',

    modeDiscord: 'Discord video',
    modeImage: 'Obrázky',
    modeTrim: 'Ořez klipu',
    modeGif: 'Video → GIF',

    autoSqueeze: 'Ihned po přetažení',
    autoSqueezeHint: 'Okamžitě spustí optimalizaci po přetažení souboru',

    targetLimit: 'Limit',
    customMb: 'Vlastní',
    resolution: 'Rozlišení',
    resolutionAuto: 'Auto',
    muteAudio: 'Bez zvuku',

    format: 'Formát',
    quality: 'Kvalita',
    maxWidth: 'Max šířka',
    originalSize: 'Původní',
    stripExif: 'Odebrat EXIF',

    trimMethod: 'Režim',
    trimFastCopy: 'Rychlý (bezztrátový)',
    trimReencode: 'Překódovat MP4',
    capUnderLimit: 'Zmenšit pod',

    gifFps: 'FPS',
    gifWidth: 'Šířka',

    dropTitle: 'Přetáhni sem video, obrázky nebo screenshoty',
    dropTitleActive: 'Pusť soubory pro optimalizaci',
    dropSubtitle: 'Video pod Discord limit (8 / 10 / 25 MB), WebP/AVIF, nebo vlož screenshot přes Ctrl+V.',
    dropSubtitleTrim: 'Přetáhni video a v přehrávači vyber přesný začátek a konec klipu.',
    dropSubtitleGif: 'Přetáhni video, vyber úsek a vytvoř ostrý GIF s optimalizovanou paletou.',
    selectFiles: 'Vybrat soubory',
    pasteScreenshot: 'Vložit screenshot (Ctrl+V)',
    dropOverlayTitle: 'Pusť soubory kamkoliv do okna',
    dropOverlaySubtitle: 'Videa i obrázky se zpracují 100% lokálně',

    stagedTitle: 'Připraveno k úpravě',
    trimStart: 'Začátek',
    trimEnd: 'Konec',
    clipLength: 'Délka klipu',
    resetTrim: 'Celé video',
    dismissStaged: 'Zavřít',
    actionSqueezeVideo: 'Zmenšit video',
    actionOptimizeImage: 'Optimalizovat obrázek',
    actionExportClip: 'Exportovat klip',
    actionCreateGif: 'Vytvořit GIF',
    noAudioTrack: 'Bez zvukové stopy',
    gifDurationWarning: 'Delší GIF (> 20 s) může mít větší velikost — doporučujeme klip zkrátit.',

    outputLabel: 'Výstup',
    outputSameFolder: 'Stejná složka jako zdroj',
    outputCustomFolder: 'Vlastní složka',
    changeFolder: 'Změnit',
    openFolder: 'Otevřít',

    queueHeading: 'Zpracování',
    clearCompleted: 'Vyčistit hotové',
    statusQueued: 'Ve frontě',
    statusProcessing: 'Zpracovávám…',
    statusCompleted: 'Hotovo',
    statusCancelled: 'Zrušeno',
    statusError: 'Chyba',
    savedLabel: (p) => `-${p}%`,
    largerLabel: (p) => `+${p}%`,
    cancel: 'Zrušit',
    retry: 'Zkusit znovu',
    openFile: 'Otevřít soubor',
    showInFolder: 'Zobrazit ve složce',
    copyImage: 'Kopírovat obrázek do schránky',
    copiedImage: 'Zkopírováno!',
    removeItem: 'Odebrat ze seznamu',

    clipboardNoImage: 'Ve schránce není žádný obrázek ani screenshot.',
    unsupportedFilesSkipped: (n) =>
      n === 1 ? '1 nepodporovaný soubor byl přeskočen.' : `${n} nepodporovaných souborů bylo přeskočeno.`,
    engineMissingError: 'Chybí lokální ffmpeg nebo sharp engine. Zkontroluj instalaci aplikace.',
    privacyFooter: 'Žádné nahrávání na servery · Vše běží lokálně přes ffmpeg + sharp',
  },
  en: {
    localBadge: '100% Local',
    switchLanguage: 'Přepnout do češtiny',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',

    modeDiscord: 'Discord Video',
    modeImage: 'Images',
    modeTrim: 'Trim Clip',
    modeGif: 'Video → GIF',

    autoSqueeze: 'Auto-squeeze',
    autoSqueezeHint: 'Start optimizing immediately when files are dropped',

    targetLimit: 'Limit',
    customMb: 'Custom',
    resolution: 'Resolution',
    resolutionAuto: 'Auto',
    muteAudio: 'Mute audio',

    format: 'Format',
    quality: 'Quality',
    maxWidth: 'Max width',
    originalSize: 'Original',
    stripExif: 'Strip EXIF',

    trimMethod: 'Method',
    trimFastCopy: 'Fast (lossless)',
    trimReencode: 'Re-encode MP4',
    capUnderLimit: 'Fit under',

    gifFps: 'FPS',
    gifWidth: 'Width',

    dropTitle: 'Drop videos, images, or screenshots here',
    dropTitleActive: 'Release files to squeeze',
    dropSubtitle: 'Shrink videos under Discord limits (8 / 10 / 25 MB), convert to WebP/AVIF, or press Ctrl+V for screenshots.',
    dropSubtitleTrim: 'Drop a video to scrub start and end handles in the live preview.',
    dropSubtitleGif: 'Drop a video, pick a clip range, and export a crisp palette-optimized GIF.',
    selectFiles: 'Choose files',
    pasteScreenshot: 'Paste screenshot (Ctrl+V)',
    dropOverlayTitle: 'Drop files anywhere in the window',
    dropOverlaySubtitle: 'Everything stays 100% local on your machine',

    stagedTitle: 'Ready to export',
    trimStart: 'Start',
    trimEnd: 'End',
    clipLength: 'Clip length',
    resetTrim: 'Full video',
    dismissStaged: 'Close',
    actionSqueezeVideo: 'Squeeze video',
    actionOptimizeImage: 'Optimize image',
    actionExportClip: 'Export clip',
    actionCreateGif: 'Create GIF',
    noAudioTrack: 'No audio track',
    gifDurationWarning: 'Long GIFs (> 20s) can get large — trimming to a shorter clip is recommended.',

    outputLabel: 'Output',
    outputSameFolder: 'Same folder as source',
    outputCustomFolder: 'Custom folder',
    changeFolder: 'Change',
    openFolder: 'Open',

    queueHeading: 'Queue',
    clearCompleted: 'Clear completed',
    statusQueued: 'Queued',
    statusProcessing: 'Processing…',
    statusCompleted: 'Done',
    statusCancelled: 'Cancelled',
    statusError: 'Failed',
    savedLabel: (p) => `-${p}%`,
    largerLabel: (p) => `+${p}%`,
    cancel: 'Cancel',
    retry: 'Retry',
    openFile: 'Open file',
    showInFolder: 'Show in folder',
    copyImage: 'Copy image to clipboard',
    copiedImage: 'Copied!',
    removeItem: 'Remove from list',

    clipboardNoImage: 'Clipboard does not contain an image or screenshot.',
    unsupportedFilesSkipped: (n) =>
      n === 1 ? '1 unsupported file was skipped.' : `${n} unsupported files were skipped.`,
    engineMissingError: 'Local ffmpeg or sharp engine is unavailable. Please reinstall the app.',
    privacyFooter: 'Zero cloud uploads · Runs 100% locally with ffmpeg + sharp',
  },
};
