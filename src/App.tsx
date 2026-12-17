import { AlertCircle, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DropZone } from './components/DropZone';
import { JobQueue } from './components/JobQueue';
import { ModeBar } from './components/ModeBar';
import { OutputBar } from './components/OutputBar';
import { TitleBar } from './components/TitleBar';
import { VideoTrimCard } from './components/VideoTrimCard';
import { translations } from './i18n/translations';
import type {
  AppMode,
  DiscordSettings,
  EngineInfo,
  GifSettings,
  ImageSettings,
  JobItem,
  Language,
  OptimizationRequest,
  OutputMode,
  ProbedMedia,
  Theme,
  TrimSettings,
} from './types/squeeze';

const DEFAULT_DISCORD: DiscordSettings = {
  presetMB: 10,
  customMB: 15,
  resolutionCap: 'auto',
  muteAudio: false,
};

const DEFAULT_IMAGE: ImageSettings = {
  format: 'webp',
  quality: 80,
  maxWidth: 0,
  stripMetadata: true,
};

const DEFAULT_TRIM: TrimSettings = {
  method: 'copy',
  applyDiscordLimit: false,
  limitMB: 10,
  muteAudio: false,
};

const DEFAULT_GIF: GifSettings = {
  fps: 15,
  width: 480,
};

export function App() {
  const [language, setLanguage] = useState<Language>('cs');
  const [theme, setTheme] = useState<Theme>('light');
  const [mode, setMode] = useState<AppMode>('discord');
  const [autoProcessOnDrop, setAutoProcessOnDrop] = useState(true);
  const [outputMode, setOutputMode] = useState<OutputMode>('source');
  const [outputDir, setOutputDir] = useState('');

  const [discord, setDiscord] = useState<DiscordSettings>(DEFAULT_DISCORD);
  const [image, setImage] = useState<ImageSettings>(DEFAULT_IMAGE);
  const [trim, setTrim] = useState<TrimSettings>(DEFAULT_TRIM);
  const [gif, setGif] = useState<GifSettings>(DEFAULT_GIF);

  const [engineInfo, setEngineInfo] = useState<EngineInfo>({
    ready: true,
    ffmpegAvailable: true,
    sharpAvailable: true,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [isProbing, setIsProbing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [stagedMedia, setStagedMedia] = useState<ProbedMedia | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const historyLoadedRef = useRef(false);
  const dragDepthRef = useRef(0);

  const t = translations[language];

  const showTempNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Load persisted settings, check local engines, subscribe to job progress
  useEffect(() => {
    if (!window.squeeze) return;

    void window.squeeze.getSettings().then((settings) => {
      setLanguage(settings.language);
      setTheme(settings.theme);
      setOutputMode(settings.outputMode);
      setOutputDir(settings.outputDir);
      setAutoProcessOnDrop(settings.autoProcessOnDrop);
      setDiscord(settings.discord);
      setImage(settings.image);
      setTrim(settings.trim);
      setGif(settings.gif);
      setJobs(settings.history || []);
      historyLoadedRef.current = true;
    });

    void window.squeeze.checkEngine().then(setEngineInfo);

    const offProgress = window.squeeze.onJobProgress((event) => {
      setJobs((prev) =>
        prev.map((item) => {
          if (item.id !== event.id) return item;
          return {
            ...item,
            status: event.status,
            progress: event.progress,
            stageLabel: event.stageLabel !== undefined ? event.stageLabel : item.stageLabel,
            speed: event.speed !== undefined ? event.speed : item.speed,
            eta: event.eta !== undefined ? event.eta : item.eta,
            outputPath: event.outputPath !== undefined ? event.outputPath : item.outputPath,
            outputSize: event.outputSize !== undefined ? event.outputSize : item.outputSize,
            savingsPercent:
              event.savingsPercent !== undefined ? event.savingsPercent : item.savingsPercent,
            error: event.error !== undefined ? event.error : item.error,
          };
        })
      );
    });

    return () => {
      offProgress();
    };
  }, []);

  // Persist completed/failed/cancelled history
  useEffect(() => {
    if (!window.squeeze || !historyLoadedRef.current) return;
    const persistable = jobs.filter(
      (j) => j.status === 'completed' || j.status === 'error' || j.status === 'cancelled'
    );
    const timer = setTimeout(() => {
      void window.squeeze.updateSettings({ history: persistable });
    }, 400);
    return () => clearTimeout(timer);
  }, [jobs]);

  const buildPresetLabel = useCallback(
    (effectiveMode: AppMode): string => {
      if (effectiveMode === 'image') {
        const fmt = image.format === 'jpeg' ? 'JPG' : image.format.toUpperCase();
        return `${fmt} Q${image.quality}`;
      }
      if (effectiveMode === 'discord') {
        const mb = discord.presetMB === 'custom' ? discord.customMB : discord.presetMB;
        return `MP4 ≤${mb} MB`;
      }
      if (effectiveMode === 'trim') {
        if (trim.method === 'reencode' && trim.applyDiscordLimit) {
          return `CLIP ≤${trim.limitMB} MB`;
        }
        return trim.method === 'copy' ? 'CLIP COPY' : 'CLIP MP4';
      }
      return `GIF ${gif.fps}fps`;
    },
    [discord, image, trim, gif]
  );

  const enqueueMediaJob = useCallback(
    async (
      media: ProbedMedia,
      targetMode: AppMode,
      trimBounds?: { start: number; end: number }
    ) => {
      const effectiveMode: AppMode = media.kind === 'image' ? 'image' : targetMode === 'image' ? 'discord' : targetMode;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const targetMB = discord.presetMB === 'custom' ? discord.customMB : discord.presetMB;

      const request: OptimizationRequest = {
        id,
        mode: effectiveMode,
        mediaKind: media.kind,
        inputPath: media.filePath,
        fileName: media.fileName,
        inputSize: media.fileSize,
        duration: media.duration,
        width: media.width,
        height: media.height,
        hasAudio: media.hasAudio,
        thumbnailDataUrl: media.thumbnailDataUrl,
        outputMode,
        outputDir,
        trimStart: trimBounds?.start,
        trimEnd: trimBounds?.end,
        discord:
          effectiveMode === 'discord'
            ? {
                targetMB,
                resolutionCap: discord.resolutionCap,
                muteAudio: discord.muteAudio,
              }
            : undefined,
        image: effectiveMode === 'image' ? { ...image } : undefined,
        trim: effectiveMode === 'trim' ? { ...trim } : undefined,
        gif: effectiveMode === 'gif' ? { ...gif } : undefined,
      };

      const jobItem: JobItem = {
        id,
        mode: effectiveMode,
        mediaKind: media.kind,
        fileName: media.fileName,
        inputPath: media.filePath,
        thumbnailDataUrl: media.thumbnailDataUrl,
        presetLabel: buildPresetLabel(effectiveMode),
        status: 'queued',
        progress: 0,
        stageLabel: null,
        speed: null,
        eta: null,
        inputSize: media.fileSize,
        outputSize: null,
        savingsPercent: null,
        outputPath: null,
        error: null,
        createdAt: Date.now(),
        request,
      };

      setJobs((prev) => [jobItem, ...prev]);
      await window.squeeze.enqueueJob(request);
    },
    [buildPresetLabel, discord, gif, image, outputDir, outputMode, trim]
  );

  const handleIncomingPaths = useCallback(
    async (filePaths: string[]) => {
      if (!window.squeeze || filePaths.length === 0) return;

      setIsProbing(true);
      try {
        const res = await window.squeeze.probeFiles(filePaths);
        if (!res.ok) {
          showTempNotice(res.error || t.statusError);
          return;
        }

        if (res.skipped.length > 0) {
          showTempNotice(t.unsupportedFilesSkipped(res.skipped.length));
        }

        if (res.items.length === 0) return;

        // Smart routing:
        // - In Trim or GIF mode, or when Auto-squeeze is OFF, stage a single video (or single file) for interactive adjustment.
        // - When Auto-squeeze is ON: images always auto-convert immediately; videos auto-squeeze in Discord/Image mode.
        for (const item of res.items) {
          const needsInteractiveStage =
            !autoProcessOnDrop ||
            (item.kind === 'video' && (mode === 'trim' || mode === 'gif'));

          if (needsInteractiveStage && res.items.length === 1) {
            setStagedMedia(item);
            setTrimStart(0);
            setTrimEnd(item.duration ?? 0);
            if (item.kind === 'image' && mode !== 'image') {
              setMode('image');
            } else if (item.kind === 'video' && mode === 'image') {
              setMode('discord');
            }
          } else if (item.kind === 'video' && (mode === 'trim' || mode === 'gif') && res.items.length > 1) {
            // Multiple videos dropped in trim/gif mode: process all with current preset
            await enqueueMediaJob(item, mode);
          } else {
            await enqueueMediaJob(item, mode);
          }
        }
      } finally {
        setIsProbing(false);
      }
    },
    [autoProcessOnDrop, enqueueMediaJob, mode, showTempNotice, t]
  );

  const handleSelectFiles = useCallback(async () => {
    if (!window.squeeze) return;
    const paths = await window.squeeze.selectFiles();
    if (paths.length > 0) {
      await handleIncomingPaths(paths);
    }
  }, [handleIncomingPaths]);

  const handlePasteScreenshot = useCallback(async () => {
    if (!window.squeeze || !outputDir) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const res = await window.squeeze.enqueueClipboardImage({
      id,
      outputDir,
      image: { ...image },
    });

    if (!res.ok || !res.item) {
      if (res.error === 'NO_IMAGE') {
        showTempNotice(t.clipboardNoImage);
      } else {
        showTempNotice(res.error || t.statusError);
      }
      return;
    }

    const fmt = image.format === 'jpeg' ? 'JPG' : image.format.toUpperCase();
    const request: OptimizationRequest = {
      id,
      mode: 'image',
      mediaKind: 'image',
      inputPath: res.item.inputPath,
      fileName: res.item.fileName,
      inputSize: res.item.inputSize,
      duration: null,
      width: null,
      height: null,
      hasAudio: false,
      thumbnailDataUrl: res.item.thumbnailDataUrl,
      outputMode: 'folder',
      outputDir,
      image: { ...image },
    };

    const newItem: JobItem = {
      id,
      mode: 'image',
      mediaKind: 'image',
      fileName: res.item.fileName,
      inputPath: res.item.inputPath,
      thumbnailDataUrl: res.item.thumbnailDataUrl,
      presetLabel: `${fmt} Q${image.quality}`,
      status: 'queued',
      progress: 0,
      stageLabel: null,
      speed: null,
      eta: null,
      inputSize: res.item.inputSize,
      outputSize: null,
      savingsPercent: null,
      outputPath: null,
      error: null,
      createdAt: Date.now(),
      request,
    };

    setJobs((prev) => [newItem, ...prev]);
  }, [image, outputDir, showTempNotice, t]);

  // Global Ctrl+V paste listener for screenshots
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        void handlePasteScreenshot();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePasteScreenshot]);

  // Full-window drag & drop listeners
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDragging(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);

      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length === 0 || !window.squeeze) return;

      const paths = files
        .map((file) => window.squeeze.getPathForFile(file))
        .filter((p): p is string => Boolean(p));

      if (paths.length > 0) {
        void handleIncomingPaths(paths);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleIncomingPaths]);

  const handleToggleLanguage = () => {
    const next: Language = language === 'cs' ? 'en' : 'cs';
    setLanguage(next);
    void window.squeeze?.updateSettings({ language: next });
  };

  const handleToggleTheme = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    void window.squeeze?.updateSettings({ theme: next });
  };

  const handleAutoProcessChange = (val: boolean) => {
    setAutoProcessOnDrop(val);
    void window.squeeze?.updateSettings({ autoProcessOnDrop: val });
  };

  const handleOutputModeChange = (next: OutputMode) => {
    setOutputMode(next);
    void window.squeeze?.updateSettings({ outputMode: next });
  };

  const handleChangeFolder = async () => {
    if (!window.squeeze) return;
    const selected = await window.squeeze.selectFolder();
    if (selected) {
      setOutputDir(selected);
      setOutputMode('folder');
      void window.squeeze.updateSettings({ outputDir: selected, outputMode: 'folder' });
    }
  };

  const handleDiscordChange = (patch: Partial<DiscordSettings>) => {
    setDiscord((prev) => {
      const next = { ...prev, ...patch };
      void window.squeeze?.updateSettings({ discord: next });
      return next;
    });
  };

  const handleImageChange = (patch: Partial<ImageSettings>) => {
    setImage((prev) => {
      const next = { ...prev, ...patch };
      void window.squeeze?.updateSettings({ image: next });
      return next;
    });
  };

  const handleTrimChange = (patch: Partial<TrimSettings>) => {
    setTrim((prev) => {
      const next = { ...prev, ...patch };
      void window.squeeze?.updateSettings({ trim: next });
      return next;
    });
  };

  const handleGifChange = (patch: Partial<GifSettings>) => {
    setGif((prev) => {
      const next = { ...prev, ...patch };
      void window.squeeze?.updateSettings({ gif: next });
      return next;
    });
  };

  const handleProcessStaged = async () => {
    if (!stagedMedia) return;
    const bounds =
      stagedMedia.kind === 'video' && stagedMedia.duration
        ? { start: trimStart, end: trimEnd }
        : undefined;
    await enqueueMediaJob(stagedMedia, mode, bounds);
  };

  const handleRetry = async (item: JobItem) => {
    const nextId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const nextReq: OptimizationRequest = { ...item.request, id: nextId };
    const nextItem: JobItem = {
      ...item,
      id: nextId,
      status: 'queued',
      progress: 0,
      stageLabel: null,
      speed: null,
      eta: null,
      outputPath: null,
      outputSize: null,
      savingsPercent: null,
      error: null,
      createdAt: Date.now(),
      request: nextReq,
    };

    setJobs((prev) => [nextItem, ...prev.filter((j) => j.id !== item.id)]);
    await window.squeeze.enqueueJob(nextReq);
  };

  const handleCancel = (id: string) => {
    void window.squeeze?.cancelJob(id);
  };

  const handleRemove = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const handleClearCompleted = () => {
    setJobs((prev) => prev.filter((j) => j.status === 'queued' || j.status === 'processing'));
  };

  const compactDropZone = Boolean(stagedMedia) || jobs.length > 0;

  return (
    <div className="relative flex h-full flex-col bg-canvas-light text-[#14181F] dark:bg-canvas-dark dark:text-[#F1F5F9]">
      <TitleBar
        language={language}
        theme={theme}
        t={t}
        onToggleLanguage={handleToggleLanguage}
        onToggleTheme={handleToggleTheme}
      />

      <main className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-3.5 overflow-hidden px-5 py-4">
        {!engineInfo.ready && (
          <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{engineInfo.error || t.engineMissingError}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <ModeBar
          mode={mode}
          autoProcessOnDrop={autoProcessOnDrop}
          discord={discord}
          image={image}
          trim={trim}
          gif={gif}
          t={t}
          onModeChange={setMode}
          onAutoProcessChange={handleAutoProcessChange}
          onDiscordChange={handleDiscordChange}
          onImageChange={handleImageChange}
          onTrimChange={handleTrimChange}
          onGifChange={handleGifChange}
        />

        <DropZone
          mode={mode}
          isDragging={isDragging}
          isProbing={isProbing}
          compact={compactDropZone}
          t={t}
          onSelectFiles={() => void handleSelectFiles()}
          onPasteScreenshot={() => void handlePasteScreenshot()}
        />

        {stagedMedia && (
          <VideoTrimCard
            media={stagedMedia}
            mode={mode}
            trimStart={trimStart}
            trimEnd={trimEnd}
            t={t}
            onTrimChange={(s, e) => {
              setTrimStart(s);
              setTrimEnd(e);
            }}
            onDismiss={() => setStagedMedia(null)}
            onProcess={() => void handleProcessStaged()}
          />
        )}

        <OutputBar
          outputMode={outputMode}
          outputDir={outputDir}
          t={t}
          onOutputModeChange={handleOutputModeChange}
          onChangeFolder={() => void handleChangeFolder()}
          onOpenFolder={() => void window.squeeze?.openFolder(outputDir)}
        />

        <JobQueue
          items={jobs}
          t={t}
          onCancel={handleCancel}
          onRetry={(item) => void handleRetry(item)}
          onRemove={handleRemove}
          onClearCompleted={handleClearCompleted}
          onOpenFile={(filePath) => void window.squeeze?.openFile(filePath)}
          onShowInFolder={(filePath) => void window.squeeze?.showInFolder(filePath)}
          onCopyImage={async (filePath) => {
            const res = await window.squeeze?.copyImageToClipboard(filePath);
            return Boolean(res?.ok);
          }}
        />

        {jobs.length === 0 && !stagedMedia && (
          <p className="mt-auto text-center text-[11px] text-[#8E99A8] dark:text-[#64748B]">
            {t.privacyFooter}
          </p>
        )}
      </main>

      {/* Full-window drag overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-canvas-light/85 backdrop-blur-sm dark:bg-canvas-dark/85">
          <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-accent bg-surface-light px-10 py-8 text-center shadow-lg dark:border-accent-dark dark:bg-surface-dark">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-white dark:bg-accent-dark">
              <Upload className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[#14181F] dark:text-[#F1F5F9]">
              {t.dropOverlayTitle}
            </p>
            <p className="mt-1 text-xs text-[#606A78] dark:text-[#8E99A8]">
              {t.dropOverlaySubtitle}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
