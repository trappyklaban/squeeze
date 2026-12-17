import { Minus, Moon, ShieldCheck, Square, Sun, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Language, Theme } from '../types/squeeze';

interface TitleBarProps {
  language: Language;
  theme: Theme;
  t: Translations;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
}

export function TitleBar({
  language,
  theme,
  t,
  onToggleLanguage,
  onToggleTheme,
}: TitleBarProps) {
  return (
    <header className="app-drag flex h-12 shrink-0 items-center justify-between border-b border-[#E4E7EC] bg-surface-light/90 px-4 backdrop-blur dark:border-[#252C38] dark:bg-surface-dark/90">
      <div className="flex items-center gap-2.5 select-none">
        <img src="./icon.svg" alt="Squeeze" className="h-6 w-6 rounded-md" draggable={false} />
        <span className="text-[15px] font-semibold tracking-tight text-[#14181F] dark:text-[#F1F5F9]">
          Squeeze
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent dark:bg-accent-dark/15 dark:text-[#34D399]">
          <ShieldCheck className="h-3 w-3" />
          <span>{t.localBadge}</span>
        </span>
      </div>

      <div className="app-no-drag flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleLanguage}
          title={t.switchLanguage}
          className="inline-flex h-7 items-center rounded-md border border-[#E4E7EC] bg-canvas-light px-2 text-xs font-semibold text-[#334155] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A] dark:border-[#2B3442] dark:bg-canvas-dark dark:text-[#CBD5E1] dark:hover:border-[#3B4758] dark:hover:text-white"
        >
          {language === 'cs' ? 'CZ' : 'EN'}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'light' ? t.themeToDark : t.themeToLight}
          aria-label={theme === 'light' ? t.themeToDark : t.themeToLight}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E4E7EC] bg-canvas-light text-[#475569] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A] dark:border-[#2B3442] dark:bg-canvas-dark dark:text-[#94A3B8] dark:hover:border-[#3B4758] dark:hover:text-white"
        >
          {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </button>

        <div className="mx-1 h-4 w-px bg-[#E4E7EC] dark:bg-[#28303D]" />

        <button
          type="button"
          onClick={() => void window.squeeze?.windowMinimize()}
          aria-label="Minimize"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-black/5 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => void window.squeeze?.windowMaximize()}
          aria-label="Maximize"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-black/5 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Square className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={() => void window.squeeze?.windowClose()}
          aria-label="Close"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-red-500 hover:text-white dark:text-[#94A3B8] dark:hover:bg-red-500 dark:hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
