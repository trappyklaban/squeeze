import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Film,
  FolderOpen,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { JobItem } from '../types/squeeze';
import { formatFileSize } from '../utils/format';

interface JobQueueProps {
  items: JobItem[];
  t: Translations;
  onCancel: (id: string) => void;
  onRetry: (item: JobItem) => void;
  onRemove: (id: string) => void;
  onClearCompleted: () => void;
  onOpenFile: (filePath: string) => void;
  onShowInFolder: (filePath: string) => void;
  onCopyImage: (filePath: string) => Promise<boolean>;
}

export function JobQueue({
  items,
  t,
  onCancel,
  onRetry,
  onRemove,
  onClearCompleted,
  onOpenFile,
  onShowInFolder,
  onCopyImage,
}: JobQueueProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hasClearable = items.some(
    (item) => item.status === 'completed' || item.status === 'cancelled' || item.status === 'error'
  );

  if (items.length === 0) {
    return null;
  }

  const handleCopy = async (item: JobItem) => {
    if (!item.outputPath) return;
    const ok = await onCopyImage(item.outputPath);
    if (ok) {
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === item.id ? null : curr));
      }, 1500);
    }
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex items-center justify-between px-0.5">
        <h3 className="text-xs font-semibold text-[#606A78] dark:text-[#8E99A8]">
          {t.queueHeading} ({items.length})
        </h3>
        {hasClearable && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-xs font-medium text-[#606A78] transition-colors hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:text-white"
          >
            {t.clearCompleted}
          </button>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-1">
        {items.map((item) => {
          const isActive = item.status === 'queued' || item.status === 'processing';
          const inputSizeStr = formatFileSize(item.inputSize);
          const outputSizeStr = formatFileSize(item.outputSize);

          return (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-[#E4E7EC] bg-surface-light p-3 dark:border-[#28303D] dark:bg-surface-dark"
            >
              {/* Mini thumbnail */}
              <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md bg-[#E9EDF2] dark:bg-[#232A36]">
                {item.thumbnailDataUrl ? (
                  <img src={item.thumbnailDataUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#8E99A8]">
                    {item.mediaKind === 'image' ? (
                      <ImageIcon className="h-4 w-4" />
                    ) : (
                      <Film className="h-4 w-4" />
                    )}
                  </div>
                )}
              </div>

              {/* Filename + progress / size savings */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-xs font-semibold text-[#14181F] dark:text-[#F1F5F9]">
                    {item.fileName}
                  </p>
                  <span className="shrink-0 rounded bg-canvas-light px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-canvas-dark dark:text-[#94A3B8]">
                    {item.presetLabel}
                  </span>
                </div>

                {isActive && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E9EDF2] dark:bg-[#232A36]">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-200 dark:bg-accent-dark"
                        style={{ width: `${Math.max(5, item.progress)}%` }}
                      />
                    </div>
                    <div className="tabular-nums mt-1 flex items-center justify-between text-[11px] text-[#606A78] dark:text-[#8E99A8]">
                      <span>
                        {item.status === 'queued'
                          ? t.statusQueued
                          : `${item.stageLabel ? `${item.stageLabel} · ` : ''}${item.progress}%${item.speed ? ` · ${item.speed}` : ''}`}
                      </span>
                      {item.eta && <span>ETA {item.eta}</span>}
                    </div>
                  </div>
                )}

                {item.status === 'completed' && (
                  <div className="tabular-nums mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.statusCompleted}</span>
                    </span>
                    {inputSizeStr && outputSizeStr && (
                      <span className="text-[#606A78] dark:text-[#8E99A8]">
                        {inputSizeStr} → <strong className="font-semibold text-[#14181F] dark:text-[#F1F5F9]">{outputSizeStr}</strong>
                      </span>
                    )}
                    {item.savingsPercent !== null && item.savingsPercent > 0 && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {t.savedLabel(item.savingsPercent)}
                      </span>
                    )}
                    {item.savingsPercent !== null && item.savingsPercent < 0 && (
                      <span className="rounded bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#606A78] dark:text-[#94A3B8]">
                        {t.largerLabel(Math.abs(item.savingsPercent))}
                      </span>
                    )}
                  </div>
                )}

                {item.status === 'cancelled' && (
                  <p className="mt-1 text-[11px] text-[#606A78] dark:text-[#8E99A8]">
                    {t.statusCancelled}
                  </p>
                )}

                {item.status === 'error' && (
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.error || t.statusError}</span>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex shrink-0 items-center gap-1">
                {isActive && (
                  <button
                    type="button"
                    onClick={() => onCancel(item.id)}
                    title={t.cancel}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#606A78] transition-colors hover:bg-red-500/10 hover:text-red-600 dark:text-[#8E99A8] dark:hover:text-red-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}

                {item.status === 'completed' && item.outputPath && (
                  <>
                    {item.mediaKind === 'image' && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(item)}
                        title={copiedId === item.id ? t.copiedImage : t.copyImage}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                          copiedId === item.id
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'text-[#606A78] hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/10 dark:hover:text-white'
                        }`}
                      >
                        {copiedId === item.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenFile(item.outputPath!)}
                      title={t.openFile}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#606A78] transition-colors hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onShowInFolder(item.outputPath!)}
                      title={t.showInFolder}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#606A78] transition-colors hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {(item.status === 'error' || item.status === 'cancelled') && (
                  <button
                    type="button"
                    onClick={() => onRetry(item)}
                    title={t.retry}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#606A78] transition-colors hover:bg-accent/10 hover:text-accent dark:text-[#8E99A8] dark:hover:text-[#34D399]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}

                {!isActive && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    title={t.removeItem}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8E99A8] transition-colors hover:bg-black/5 hover:text-[#14181F] dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
