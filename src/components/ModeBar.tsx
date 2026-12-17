import { Film, Image as ImageIcon, Scissors, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type {
  AppMode,
  DiscordPresetMB,
  DiscordSettings,
  GifFps,
  GifSettings,
  GifWidth,
  ImageFormat,
  ImageMaxWidth,
  ImageSettings,
  TrimSettings,
  VideoResolutionCap,
} from '../types/squeeze';

interface ModeBarProps {
  mode: AppMode;
  autoProcessOnDrop: boolean;
  discord: DiscordSettings;
  image: ImageSettings;
  trim: TrimSettings;
  gif: GifSettings;
  t: Translations;
  onModeChange: (mode: AppMode) => void;
  onAutoProcessChange: (val: boolean) => void;
  onDiscordChange: (patch: Partial<DiscordSettings>) => void;
  onImageChange: (patch: Partial<ImageSettings>) => void;
  onTrimChange: (patch: Partial<TrimSettings>) => void;
  onGifChange: (patch: Partial<GifSettings>) => void;
}

const DISCORD_PRESETS: DiscordPresetMB[] = [8, 10, 25, 'custom'];
const RES_CAPS: VideoResolutionCap[] = ['auto', '1080', '720', '480'];
const IMAGE_FORMATS: ImageFormat[] = ['webp', 'avif', 'png', 'jpeg'];
const IMAGE_WIDTHS: ImageMaxWidth[] = [0, 1920, 1280, 800];
const GIF_FPS_OPTIONS: GifFps[] = [10, 15, 20, 24];
const GIF_WIDTH_OPTIONS: GifWidth[] = [320, 480, 640, 0];

export function ModeBar({
  mode,
  autoProcessOnDrop,
  discord,
  image,
  trim,
  gif,
  t,
  onModeChange,
  onAutoProcessChange,
  onDiscordChange,
  onImageChange,
  onTrimChange,
  onGifChange,
}: ModeBarProps) {
  const tabs: Array<{ id: AppMode; label: string; icon: typeof Film }> = [
    { id: 'discord', label: t.modeDiscord, icon: Film },
    { id: 'image', label: t.modeImage, icon: ImageIcon },
    { id: 'trim', label: t.modeTrim, icon: Scissors },
    { id: 'gif', label: t.modeGif, icon: Sparkles },
  ];

  const pillClass = (active: boolean) =>
    `rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
      active
        ? 'bg-accent/12 text-accent dark:bg-accent-dark/20 dark:text-[#34D399]'
        : 'text-[#606A78] hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/5 dark:hover:text-white'
    }`;

  return (
    <section className="rounded-xl border border-[#E4E7EC] bg-surface-light p-3 shadow-sm dark:border-[#28303D] dark:bg-surface-dark">
      {/* Row 1: Mode switcher + Auto-squeeze toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-canvas-light p-0.5 dark:border-[#2B3442] dark:bg-canvas-dark">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onModeChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-surface-light text-[#14181F] shadow-sm dark:bg-[#263040] dark:text-white'
                    : 'text-[#606A78] hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:text-white'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-accent dark:text-[#34D399]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onAutoProcessChange(!autoProcessOnDrop)}
          title={t.autoSqueezeHint}
          className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            autoProcessOnDrop
              ? 'border-accent/35 bg-accent/10 text-accent dark:border-accent-dark/40 dark:bg-accent-dark/15 dark:text-[#34D399]'
              : 'border-[#E4E7EC] bg-canvas-light text-[#606A78] hover:text-[#14181F] dark:border-[#2B3442] dark:bg-canvas-dark dark:text-[#8E99A8] dark:hover:text-white'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          <span>{t.autoSqueeze}</span>
          <span
            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
              autoProcessOnDrop ? 'bg-accent dark:bg-accent-dark' : 'bg-[#CBD5E1] dark:bg-[#334155]'
            }`}
          >
            <span
              className={`h-3 w-3 rounded-full bg-white shadow-sm transition-transform ${
                autoProcessOnDrop ? 'translate-x-3' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Row 2: Active mode preset controls */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EDF0F4] pt-2.5 dark:border-[#242B37]">
        {mode === 'discord' && (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.targetLimit}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                {DISCORD_PRESETS.map((preset) => (
                  <button
                    key={String(preset)}
                    type="button"
                    onClick={() => onDiscordChange({ presetMB: preset })}
                    className={pillClass(discord.presetMB === preset)}
                  >
                    {preset === 'custom' ? t.customMb : `${preset} MB`}
                  </button>
                ))}
              </div>
              {discord.presetMB === 'custom' && (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={discord.customMB}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(500, Number(e.target.value) || 10));
                      onDiscordChange({ customMB: val });
                    }}
                    className="tabular-nums h-7 w-16 rounded-md border border-[#DCE1E8] bg-canvas-light px-2 text-xs font-semibold text-[#14181F] focus:border-accent focus:outline-none dark:border-[#2B3442] dark:bg-canvas-dark dark:text-white dark:focus:border-accent-dark"
                  />
                  <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">MB</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.resolution}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                {RES_CAPS.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => onDiscordChange({ resolutionCap: cap })}
                    className={pillClass(discord.resolutionCap === cap)}
                  >
                    {cap === 'auto' ? t.resolutionAuto : `${cap}p`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDiscordChange({ muteAudio: !discord.muteAudio })}
              className={`ml-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                discord.muteAudio
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'text-[#606A78] hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              {discord.muteAudio ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{t.muteAudio}</span>
            </button>
          </>
        )}

        {mode === 'image' && (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.format}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                {IMAGE_FORMATS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onImageChange({ format: fmt })}
                    className={`${pillClass(image.format === fmt)} uppercase`}
                  >
                    {fmt === 'jpeg' ? 'JPG' : fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.quality}:
              </span>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                value={image.quality}
                onChange={(e) => onImageChange({ quality: Number(e.target.value) })}
                className="h-1.5 w-24 cursor-pointer accent-[#059669] dark:accent-[#10B981]"
              />
              <span className="tabular-nums w-8 text-xs font-semibold text-[#14181F] dark:text-[#F1F5F9]">
                {image.quality}%
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.maxWidth}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                {IMAGE_WIDTHS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onImageChange({ maxWidth: w })}
                    className={pillClass(image.maxWidth === w)}
                  >
                    {w === 0 ? t.originalSize : `${w}px`}
                  </button>
                ))}
              </div>
            </div>

            <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={image.stripMetadata}
                onChange={(e) => onImageChange({ stripMetadata: e.target.checked })}
                className="h-3.5 w-3.5 rounded border-[#CBD5E1] accent-[#059669] dark:accent-[#10B981]"
              />
              <span>{t.stripExif}</span>
            </label>
          </>
        )}

        {mode === 'trim' && (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.trimMethod}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onTrimChange({ method: 'copy' })}
                  className={pillClass(trim.method === 'copy')}
                >
                  {t.trimFastCopy}
                </button>
                <button
                  type="button"
                  onClick={() => onTrimChange({ method: 'reencode' })}
                  className={pillClass(trim.method === 'reencode')}
                >
                  {t.trimReencode}
                </button>
              </div>
            </div>

            {trim.method === 'reencode' && (
              <div className="flex items-center gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={trim.applyDiscordLimit}
                    onChange={(e) => onTrimChange({ applyDiscordLimit: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-[#059669] dark:accent-[#10B981]"
                  />
                  <span>{t.capUnderLimit}</span>
                </label>
                {trim.applyDiscordLimit && (
                  <div className="inline-flex items-center gap-0.5">
                    {[8, 10, 25].map((mb) => (
                      <button
                        key={mb}
                        type="button"
                        onClick={() => onTrimChange({ limitMB: mb })}
                        className={pillClass(trim.limitMB === mb)}
                      >
                        {mb} MB
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onTrimChange({ muteAudio: !trim.muteAudio })}
              className={`ml-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                trim.muteAudio
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'text-[#606A78] hover:bg-black/5 hover:text-[#14181F] dark:text-[#8E99A8] dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              {trim.muteAudio ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{t.muteAudio}</span>
            </button>
          </>
        )}

        {mode === 'gif' && (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.gifFps}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                {GIF_FPS_OPTIONS.map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => onGifChange({ fps })}
                    className={pillClass(gif.fps === fps)}
                  >
                    {fps} fps
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#606A78] dark:text-[#8E99A8]">
                {t.gifWidth}:
              </span>
              <div className="inline-flex items-center gap-0.5">
                {GIF_WIDTH_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onGifChange({ width: w })}
                    className={pillClass(gif.width === w)}
                  >
                    {w === 0 ? t.originalSize : `${w}px`}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
