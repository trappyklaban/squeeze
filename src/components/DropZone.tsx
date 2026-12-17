import { ClipboardPaste, FolderUp, Loader2, Upload } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { AppMode } from '../types/squeeze';

interface DropZoneProps {
  mode: AppMode;
  isDragging: boolean;
  isProbing: boolean;
  compact: boolean;
  t: Translations;
  onSelectFiles: () => void;
  onPasteScreenshot: () => void;
}

export function DropZone({
  mode,
  isDragging,
  isProbing,
  compact,
  t,
  onSelectFiles,
  onPasteScreenshot,
}: DropZoneProps) {
  const subtitle =
    mode === 'trim'
      ? t.dropSubtitleTrim
      : mode === 'gif'
        ? t.dropSubtitleGif
        : t.dropSubtitle;

  return (
    <section
      onClick={onSelectFiles}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectFiles();
        }
      }}
      className={`group cursor-pointer rounded-xl border-2 border-dashed transition-all ${
        isDragging
          ? 'border-accent bg-accent/10 dark:border-accent-dark dark:bg-accent-dark/15'
          : 'border-[#DCE1E8] bg-surface-light/80 hover:border-accent/60 hover:bg-surface-light dark:border-[#2B3442] dark:bg-surface-dark/60 dark:hover:border-accent-dark/60 dark:hover:bg-surface-dark'
      } ${compact ? 'px-4 py-3.5' : 'px-6 py-8'}`}
    >
      <div
        className={`flex items-center ${
          compact ? 'justify-between gap-4' : 'flex-col justify-center text-center'
        }`}
      >
        <div className={`flex items-center ${compact ? 'gap-3 text-left' : 'flex-col'}`}>
          <div
            className={`flex shrink-0 items-center justify-center rounded-xl transition-colors ${
              isDragging
                ? 'bg-accent text-white dark:bg-accent-dark'
                : 'bg-accent/10 text-accent group-hover:bg-accent/15 dark:bg-accent-dark/15 dark:text-[#34D399]'
            } ${compact ? 'h-9 w-9' : 'mb-3 h-12 w-12'}`}
          >
            {isProbing ? (
              <Loader2 className={compact ? 'h-4 w-4 animate-spin' : 'h-5 w-5 animate-spin'} />
            ) : (
              <Upload className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
            )}
          </div>

          <div>
            <h2 className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-[#14181F] dark:text-[#F1F5F9]`}>
              {isDragging ? t.dropTitleActive : t.dropTitle}
            </h2>
            <p className={`${compact ? 'mt-0.5 text-[11px]' : 'mt-1 max-w-lg text-xs leading-relaxed'} text-[#606A78] dark:text-[#8E99A8]`}>
              {subtitle}
            </p>
          </div>
        </div>

        <div
          className={`flex shrink-0 flex-wrap items-center gap-2 ${compact ? '' : 'mt-4 justify-center'}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onSelectFiles}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-white transition-colors hover:bg-accent-hover dark:bg-accent-dark dark:hover:bg-accent-darkHover"
          >
            <FolderUp className="h-3.5 w-3.5" />
            <span>{t.selectFiles}</span>
          </button>

          <button
            type="button"
            onClick={onPasteScreenshot}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DCE1E8] bg-canvas-light px-3 text-xs font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A] dark:border-[#2B3442] dark:bg-canvas-dark dark:text-[#CBD5E1] dark:hover:border-[#3B4758] dark:hover:text-white"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>{t.pasteScreenshot}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
