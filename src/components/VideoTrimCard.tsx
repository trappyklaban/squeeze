import { AlertTriangle, Film, Image as ImageIcon, Pause, Play, RotateCcw, Scissors, Sparkles, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { AppMode, ProbedMedia } from '../types/squeeze';
import { formatDuration, formatFileSize } from '../utils/format';

interface VideoTrimCardProps {
  media: ProbedMedia;
  mode: AppMode;
  trimStart: number;
  trimEnd: number;
  t: Translations;
  onTrimChange: (start: number, end: number) => void;
  onDismiss: () => void;
  onProcess: () => void;
}

export function VideoTrimCard({
  media,
  mode,
  trimStart,
  trimEnd,
  t,
  onTrimChange,
  onDismiss,
  onProcess,
}: VideoTrimCardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(trimStart);

  const duration = media.duration ?? 0;
  const clipDuration = Math.max(0, trimEnd - trimStart);
  const showTrimmer = media.kind === 'video' && duration > 0.3;

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(trimStart);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = trimStart;
    }
  }, [media.filePath]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      if (el.currentTime < trimStart || el.currentTime >= trimEnd - 0.05) {
        el.currentTime = trimStart;
      }
      void el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el) return;
    setCurrentTime(el.currentTime);
    if (el.currentTime >= trimEnd) {
      el.currentTime = trimStart;
      if (!el.paused) {
        void el.play();
      }
    }
  };

  const handleStartSlide = (nextVal: number) => {
    const minGap = Math.min(0.2, duration * 0.1);
    const clamped = Math.max(0, Math.min(nextVal, trimEnd - minGap));
    onTrimChange(clamped, trimEnd);
    setCurrentTime(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  };

  const handleEndSlide = (nextVal: number) => {
    const minGap = Math.min(0.2, duration * 0.1);
    const clamped = Math.min(duration, Math.max(nextVal, trimStart + minGap));
    onTrimChange(trimStart, clamped);
    setCurrentTime(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  };

  const startPct = duration > 0 ? (trimStart / duration) * 100 : 0;
  const endPct = duration > 0 ? (trimEnd / duration) * 100 : 100;
  const playheadPct = duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0;

  const ctaLabel =
    media.kind === 'image'
      ? t.actionOptimizeImage
      : mode === 'trim'
        ? t.actionExportClip
        : mode === 'gif'
          ? t.actionCreateGif
          : t.actionSqueezeVideo;

  const CtaIcon =
    media.kind === 'image'
      ? ImageIcon
      : mode === 'trim'
        ? Scissors
        : mode === 'gif'
          ? Sparkles
          : Zap;

  return (
    <section className="rounded-xl border border-[#E4E7EC] bg-surface-light p-4 shadow-sm dark:border-[#28303D] dark:bg-surface-dark">
      <div className="flex gap-4">
        {/* Preview box */}
        <div className="relative flex h-32 w-52 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0F1319]">
          {media.kind === 'video' && media.previewUrl ? (
            <>
              <video
                ref={videoRef}
                src={media.previewUrl}
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => setIsPlaying(false)}
                className="h-full w-full object-contain"
                preload="metadata"
              />
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity hover:bg-black/35"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm">
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
                </span>
              </button>
              <span className="tabular-nums pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
                {formatDuration(currentTime, true)} / {formatDuration(duration, true)}
              </span>
            </>
          ) : media.thumbnailDataUrl || media.previewUrl ? (
            <img
              src={media.previewUrl || media.thumbnailDataUrl || ''}
              alt={media.fileName}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#8E99A8]">
              {media.kind === 'video' ? <Film className="h-6 w-6" /> : <ImageIcon className="h-6 w-6" />}
            </div>
          )}
        </div>

        {/* Metadata + Trim controls */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#14181F] dark:text-[#F1F5F9]">
                  {media.fileName}
                </p>
                <div className="tabular-nums mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#606A78] dark:text-[#8E99A8]">
                  <span>{formatFileSize(media.fileSize)}</span>
                  {media.width && media.height && (
                    <span>
                      · {media.width}×{media.height}
                    </span>
                  )}
                  {media.fps && <span>· {media.fps} fps</span>}
                  {media.kind === 'video' && !media.hasAudio && <span>· {t.noAudioTrack}</span>}
                </div>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                title={t.dismissStaged}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#606A78] transition-colors hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {showTrimmer && (
              <div className="mt-3">
                {/* Dual-handle trim track */}
                <div className="relative flex h-7 items-center">
                  <div className="h-2 w-full rounded-full bg-[#E4E7EC] dark:bg-[#262E3B]" />
                  <div
                    className="pointer-events-none absolute h-2 rounded-full bg-accent/80 dark:bg-accent-dark/80"
                    style={{
                      left: `${startPct}%`,
                      width: `${Math.max(0, endPct - startPct)}%`,
                    }}
                  />
                  <div
                    className="pointer-events-none absolute h-4 w-0.5 rounded-full bg-[#14181F] dark:bg-white"
                    style={{ left: `${playheadPct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration}
                    step={0.1}
                    value={trimStart}
                    onChange={(e) => handleStartSlide(Number(e.target.value))}
                    aria-label={t.trimStart}
                    className="trim-thumb absolute inset-0 w-full"
                    style={{ zIndex: trimStart > duration * 0.85 ? 5 : 3 }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration}
                    step={0.1}
                    value={trimEnd}
                    onChange={(e) => handleEndSlide(Number(e.target.value))}
                    aria-label={t.trimEnd}
                    className="trim-thumb absolute inset-0 w-full"
                    style={{ zIndex: 4 }}
                  />
                </div>

                {/* Timestamps + reset */}
                <div className="tabular-nums mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#606A78] dark:text-[#8E99A8]">
                  <div className="flex items-center gap-3">
                    <span>
                      {t.trimStart}:{' '}
                      <strong className="font-semibold text-[#14181F] dark:text-[#F1F5F9]">
                        {formatDuration(trimStart, true)}
                      </strong>
                    </span>
                    <span>
                      {t.trimEnd}:{' '}
                      <strong className="font-semibold text-[#14181F] dark:text-[#F1F5F9]">
                        {formatDuration(trimEnd, true)}
                      </strong>
                    </span>
                    <span className="rounded bg-accent/10 px-1.5 py-0.5 font-semibold text-accent dark:bg-accent-dark/15 dark:text-[#34D399]">
                      {t.clipLength}: {formatDuration(clipDuration, true)}
                    </span>
                  </div>

                  {(trimStart > 0.05 || trimEnd < duration - 0.05) && (
                    <button
                      type="button"
                      onClick={() => onTrimChange(0, duration)}
                      className="inline-flex items-center gap-1 font-medium text-[#606A78] hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{t.resetTrim}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {mode === 'gif' && media.kind === 'video' && clipDuration > 20 && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{t.gifDurationWarning}</span>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-end">
            <button
              type="button"
              onClick={onProcess}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-semibold text-white transition-colors hover:bg-accent-hover dark:bg-accent-dark dark:hover:bg-accent-darkHover"
            >
              <CtaIcon className="h-3.5 w-3.5" />
              <span>{ctaLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
