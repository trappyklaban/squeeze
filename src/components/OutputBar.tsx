import { ExternalLink, FolderOpen } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { OutputMode } from '../types/squeeze';
import { shortenPath } from '../utils/format';

interface OutputBarProps {
  outputMode: OutputMode;
  outputDir: string;
  t: Translations;
  onOutputModeChange: (mode: OutputMode) => void;
  onChangeFolder: () => void;
  onOpenFolder: () => void;
}

export function OutputBar({
  outputMode,
  outputDir,
  t,
  onOutputModeChange,
  onChangeFolder,
  onOpenFolder,
}: OutputBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E7EC] bg-surface-light px-3.5 py-2 text-xs dark:border-[#28303D] dark:bg-surface-dark">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
          {t.outputLabel}:
        </span>

        <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-canvas-light p-0.5 dark:border-[#2B3442] dark:bg-canvas-dark">
          <button
            type="button"
            onClick={() => onOutputModeChange('source')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              outputMode === 'source'
                ? 'bg-surface-light text-[#14181F] shadow-sm dark:bg-[#263040] dark:text-white'
                : 'text-[#606A78] hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:text-white'
            }`}
          >
            {t.outputSameFolder}
          </button>
          <button
            type="button"
            onClick={() => onOutputModeChange('folder')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              outputMode === 'folder'
                ? 'bg-surface-light text-[#14181F] shadow-sm dark:bg-[#263040] dark:text-white'
                : 'text-[#606A78] hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:text-white'
            }`}
          >
            {t.outputCustomFolder}
          </button>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onChangeFolder}
          title={outputDir}
          className="inline-flex max-w-[260px] items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[#606A78] transition-colors hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/5 dark:hover:text-white"
        >
          <FolderOpen className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium text-[#334155] dark:text-[#CBD5E1]">
            {shortenPath(outputDir)}
          </span>
          <span className="shrink-0 font-semibold text-accent dark:text-[#34D399]">
            {t.changeFolder}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenFolder}
          title={t.openFolder}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#606A78] transition-colors hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
