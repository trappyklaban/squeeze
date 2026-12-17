import { app } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AppSettings, Language } from '../../src/types/squeeze';

function detectDefaultLanguage(): Language {
  const locale = (app.getLocale() || 'en').toLowerCase();
  if (locale.startsWith('cs') || locale.startsWith('sk')) {
    return 'cs';
  }
  return 'en';
}

function getDefaultOutputDir(): string {
  const dir = join(app.getPath('downloads'), 'Squeeze');
  if (!existsSync(dir)) {
    try {
      mkdirSync(dir, { recursive: true });
    } catch {
      return app.getPath('downloads');
    }
  }
  return dir;
}

function getSettingsPath(): string {
  return join(app.getPath('userData'), 'settings.json');
}

function getDefaultSettings(): AppSettings {
  return {
    language: detectDefaultLanguage(),
    theme: 'light',
    outputMode: 'source',
    outputDir: getDefaultOutputDir(),
    autoProcessOnDrop: true,
    discord: {
      presetMB: 10,
      customMB: 15,
      resolutionCap: 'auto',
      muteAudio: false,
    },
    image: {
      format: 'webp',
      quality: 80,
      maxWidth: 0,
      stripMetadata: true,
    },
    trim: {
      method: 'copy',
      applyDiscordLimit: false,
      limitMB: 10,
      muteAudio: false,
    },
    gif: {
      fps: 15,
      width: 480,
    },
    history: [],
  };
}

export function loadSettings(): AppSettings {
  const defaults = getDefaultSettings();
  const filePath = getSettingsPath();
  if (!existsSync(filePath)) {
    return defaults;
  }

  try {
    const raw = JSON.parse(readFileSync(filePath, 'utf-8')) as Partial<AppSettings>;
    return {
      language: raw.language === 'cs' || raw.language === 'en' ? raw.language : defaults.language,
      theme: raw.theme === 'dark' || raw.theme === 'light' ? raw.theme : defaults.theme,
      outputMode: raw.outputMode === 'folder' || raw.outputMode === 'source' ? raw.outputMode : defaults.outputMode,
      outputDir: typeof raw.outputDir === 'string' && raw.outputDir.length > 0 ? raw.outputDir : defaults.outputDir,
      autoProcessOnDrop: typeof raw.autoProcessOnDrop === 'boolean' ? raw.autoProcessOnDrop : defaults.autoProcessOnDrop,
      discord: { ...defaults.discord, ...(raw.discord ?? {}) },
      image: { ...defaults.image, ...(raw.image ?? {}) },
      trim: { ...defaults.trim, ...(raw.trim ?? {}) },
      gif: { ...defaults.gif, ...(raw.gif ?? {}) },
      history: Array.isArray(raw.history) ? raw.history.slice(0, 40) : [],
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(patch: Partial<AppSettings>): AppSettings {
  const current = loadSettings();
  const next: AppSettings = {
    ...current,
    ...patch,
    discord: patch.discord ? { ...current.discord, ...patch.discord } : current.discord,
    image: patch.image ? { ...current.image, ...patch.image } : current.image,
    trim: patch.trim ? { ...current.trim, ...patch.trim } : current.trim,
    gif: patch.gif ? { ...current.gif, ...patch.gif } : current.gif,
    history: Array.isArray(patch.history) ? patch.history.slice(0, 40) : current.history,
  };

  const filePath = getSettingsPath();
  mkdirSync(app.getPath('userData'), { recursive: true });
  writeFileSync(filePath, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}
