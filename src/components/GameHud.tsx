import React from 'react';
import {
  Music2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AvatarSettings,
  BIOME_ORDER,
  BIOMES,
  BiomeId,
  CaptionTone,
  GameHudSnapshot,
  PowerUpType,
} from '../game/types';

interface GameHudProps {
  hud: GameHudSnapshot;
  avatar: AvatarSettings;
  onPlay: () => void;
  onOpenAvatar: () => void;
  onOpenSoundBoard: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
  onSelectBiome: (biome: BiomeId) => void;
  onActivateHoverboard: () => void;
}

const CAPTION_COLORS: Record<CaptionTone, string> = {
  gold: 'text-[#fde047] border-[#f5b82e]/50',
  coral: 'text-[#fda4af] border-[#e13b6c]/60',
  teal: 'text-[#7dd3fc] border-[#38bdf8]/50',
};

const POWERUP_LABELS: Record<PowerUpType, { label: string; color: string }> = {
  hoverboard: { label: 'Hoverboard', color: '#f43f5e' },
  cha: { label: 'Masala Cha Boost', color: '#fb923c' },
  magnet: { label: 'Coin Magnet', color: '#38bdf8' },
  kite: { label: 'Kite Glider', color: '#eab308' },
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  avatar,
  onPlay,
  onOpenAvatar,
  onOpenSoundBoard,
  onTogglePause,
  onToggleMute,
  onReturnTitle,
  onSelectBiome,
  onActivateHoverboard,
}) => {
  const portraitSrc = avatar.sourceType === 'photo' ? avatar.photoDataUrl : null;
  const moodTilt =
    hud.expression === 'boost'
      ? 'scale-110 -rotate-3 ring-[#fb923c]'
      : hud.expression === 'glide'
      ? 'scale-105 rotate-2 ring-[#eab308]'
      : hud.expression === 'shock'
      ? 'scale-95 rotate-6 ring-[#ef4444]'
      : 'ring-[#f5b82e]';

  if (hud.webglError) {
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#101c1d] p-6 text-center">
        <div className="max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#162527] p-6">
          <h1 className="font-display text-2xl font-bold text-white">Bengal Dash</h1>
          <p className="text-sm text-[#c7d3d1]">{hud.webglError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="cursor-pointer rounded-xl bg-[#f5b82e] px-5 py-2.5 text-sm font-bold text-[#141a1a]"
          >
            Reload Game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-4">
        {hud.phase === 'title' || hud.phase === 'avatar' ? (
          <div className="flex flex-col">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] sm:text-4xl">
              Bengal Dash
            </h1>
            <p className="text-xs font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)] sm:text-sm">
              {BIOMES[hud.biome].name} · {BIOMES[hud.biome].subtitle}
            </p>
          </div>
        ) : (
          /* Active run compact score & portrait lockup */
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#0f1b1d]/80 px-3 py-2 text-white shadow-lg">
            <div
              className={`h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 transition-transform duration-150 ${moodTilt}`}
              style={{ backgroundColor: '#1e3a3d' }}
            >
              {portraitSrc ? (
                <img
                  src={portraitSrc}
                  alt="Player avatar"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-base font-bold text-[#f5b82e]">
                  BD
                </div>
              )}
            </div>
            <div className="min-w-[110px]">
              <div className="font-mono-num text-xl leading-none font-bold tracking-tight">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#cbd5d3]">
                <span className="font-mono-num">{hud.distance}m</span>
                <span aria-hidden="true">·</span>
                <span>{hud.multiplier}x</span>
                <span aria-hidden="true">·</span>
                <span>{hud.biomeName}</span>
              </div>
            </div>
          </div>
        )}

        {/* Right HUD cluster */}
        <div className="pointer-events-auto flex items-center gap-2">
          {(hud.phase === 'playing' || hud.phase === 'paused') && (
            <div className="hidden items-center gap-3 rounded-xl border border-white/15 bg-[#0f1b1d]/80 px-3.5 py-2 text-xs font-semibold text-white sm:flex">
              <span className="font-mono-num text-[#fde047]">৳ {hud.takaRun}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="font-mono-num text-[#7dd3fc]">Hilsa {hud.hilsaRun}</span>
            </div>
          )}

          {hud.phase === 'title' && hud.bestScore > 0 && (
            <div className="hidden items-center gap-2 rounded-xl border border-white/15 bg-[#0f1b1d]/75 px-3.5 py-2 text-xs font-medium text-white sm:flex">
              <span className="text-[#c7d3d1]">Best</span>
              <span className="font-mono-num font-bold text-[#fde047]">
                {hud.bestScore.toLocaleString()}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.audioMode === 'muted' ? 'Unmute sounds' : 'Mute sounds'}
            title={hud.audioMode === 'muted' ? 'Sound Off' : 'Sound On'}
            className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0f1b1d]/80 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#192b2e] whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
          >
            {hud.audioMode === 'muted' ? (
              <VolumeX className="h-4 w-4 text-[#fca5a5]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#fde047]" />
            )}
            <span className="hidden sm:inline">
              {hud.audioMode === 'muted' ? 'Off' : 'Sound'}
            </span>
          </button>

          {(hud.phase === 'playing' || hud.phase === 'paused') && (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#0f1b1d]/80 text-white transition-colors hover:bg-[#192b2e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
            >
              {hud.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Transient mid-upper notifications & Dipjol captions (non-blocking) */}
      <div className="flex flex-col items-center gap-2">
        {hud.captionText && (hud.phase === 'playing' || hud.phase === 'title' || hud.phase === 'gameover') && (
          <div
            key={hud.captionText}
            className={`caption-pop rounded-xl border bg-[#0f1b1d]/88 px-4 py-1.5 font-display text-lg font-extrabold tracking-tight shadow-xl sm:text-xl ${CAPTION_COLORS[hud.captionTone]}`}
          >
            {hud.captionText}
          </div>
        )}
        {hud.phase === 'playing' && hud.biomeBanner && (
          <div className="text-xs font-bold tracking-wide text-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] sm:text-sm">
            {hud.biomeBanner}
          </div>
        )}
        {hud.phase === 'playing' && hud.comboToast && !hud.captionText && (
          <div className="text-sm font-bold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
            {hud.comboToast}
          </div>
        )}
      </div>

      {/* Bottom Dock */}
      {hud.phase === 'title' && (
        <div className="pointer-events-auto mx-auto flex w-full max-w-[560px] flex-col items-center gap-3">
          {/* Biome preview switcher */}
          <div className="flex w-full items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0f1b1d]/75 p-1">
            {BIOME_ORDER.map((id) => {
              const active = hud.biome === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectBiome(id)}
                  className={`flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap sm:text-xs ${
                    active
                      ? 'bg-white text-[#102022]'
                      : 'text-[#d4dfdd] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {BIOMES[id].name}
                </button>
              );
            })}
          </div>

          {/* Primary Play + Avatar + Sounds controls */}
          <div className="flex w-full items-center justify-center gap-2">
            <button
              type="button"
              onClick={onPlay}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e13b6c] px-5 py-3 font-display text-base font-bold text-white shadow-xl transition-transform hover:bg-[#f04f7e] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
            >
              <Play className="h-5 w-5 fill-current" />
              Play
            </button>
            <button
              type="button"
              onClick={onOpenAvatar}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0f1b1d]/85 px-4 py-3 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-[#192b2e] whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
            >
              <User className="h-4 w-4 text-[#fde047]" />
              Avatar
            </button>
            <button
              type="button"
              onClick={onOpenSoundBoard}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0f1b1d]/85 px-4 py-3 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-[#192b2e] whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
            >
              <Music2 className="h-4 w-4 text-[#7dd3fc]" />
              Sounds
            </button>
          </div>
          <p className="text-[11px] font-medium text-white/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
            Swipe or use arrow keys to dodge · Space for hoverboard
          </p>
        </div>
      )}

      {hud.phase === 'playing' && (
        <div className="flex items-end justify-between gap-4">
          {/* Active power-up timers */}
          <div className="flex flex-col gap-1.5">
            {hud.activePowerUps.map((p) => {
              const meta = POWERUP_LABELS[p.type];
              const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
              return (
                <div
                  key={p.type}
                  className="w-44 rounded-lg border border-white/15 bg-[#0f1b1d]/80 px-2.5 py-1.5"
                >
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-white">
                    <span>{meta.label}</span>
                    <span className="font-mono-num">{p.remaining.toFixed(1)}s</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
            {/* Mobile compact coins */}
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#0f1b1d]/80 px-2.5 py-1 text-xs font-semibold text-white sm:hidden">
              <span className="font-mono-num text-[#fde047]">৳ {hud.takaRun}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="font-mono-num text-[#7dd3fc]">H {hud.hilsaRun}</span>
            </div>
          </div>

          {/* Hoverboard quick button */}
          <button
            type="button"
            onClick={onActivateHoverboard}
            disabled={hud.hoverboardsReady <= 0}
            className={`pointer-events-auto flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-lg transition-colors whitespace-nowrap ${
              hud.hoverboardsReady > 0
                ? 'border-[#f5b82e]/60 bg-[#0f1b1d]/85 text-[#fde047] hover:bg-[#1b2e31]'
                : 'border-white/10 bg-[#0f1b1d]/50 text-white/40 cursor-not-allowed'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>Board</span>
            <span className="font-mono-num">{hud.hoverboardsReady}</span>
          </button>
        </div>
      )}

      {/* Paused overlay */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xs space-y-4 rounded-2xl border border-white/15 bg-[#121f22]/95 p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
            <div className="flex justify-center gap-5 text-xs text-[#c7d3d1]">
              <div>
                <div className="font-mono-num text-lg font-bold text-white">{hud.score.toLocaleString()}</div>
                <div>Score</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#fde047]">৳ {hud.takaRun}</div>
                <div>Taka</div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full cursor-pointer rounded-xl bg-[#e13b6c] py-2.5 text-sm font-bold text-white hover:bg-[#f04f7e]"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over summary */}
      {hud.phase === 'gameover' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm space-y-5 rounded-2xl border border-white/15 bg-[#121f22]/95 p-6 text-center shadow-2xl">
            <div className="flex flex-col items-center gap-2">
              <div className="h-16 w-16 overflow-hidden rounded-full ring-2 ring-[#f5b82e]">
                {portraitSrc ? (
                  <img
                    src={portraitSrc}
                    alt="Player avatar"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#1e3a3d] font-display text-xl font-bold text-[#f5b82e]">
                    BD
                  </div>
                )}
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {hud.isNewBest ? 'New High Score' : 'Run Complete'}
              </h2>
              <p className="text-xs text-[#b8c4c2]">Reached {hud.biomeName}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-left">
              <div>
                <div className="text-[11px] text-[#a6b8b5]">Score</div>
                <div className="font-mono-num text-xl font-bold text-white">{hud.score.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#a6b8b5]">Best</div>
                <div className="font-mono-num text-xl font-bold text-[#fde047]">{hud.bestScore.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#a6b8b5]">Distance</div>
                <div className="font-mono-num text-base font-semibold text-white">{hud.distance} m</div>
              </div>
              <div>
                <div className="text-[11px] text-[#a6b8b5]">Taka / Hilsa</div>
                <div className="font-mono-num text-base font-semibold text-[#7dd3fc]">
                  ৳ {hud.takaRun} · {hud.hilsaRun}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onPlay}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e13b6c] py-3 text-sm font-bold text-white transition-colors hover:bg-[#f04f7e]"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenAvatar}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Customize Avatar
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
