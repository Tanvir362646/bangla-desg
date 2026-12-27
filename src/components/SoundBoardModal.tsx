import React, { useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { DIPJOL_CLIP_LIST, DipjolClip } from '../game/comedySounds';
import { AudioMode } from '../game/types';

interface SoundBoardModalProps {
  audioMode: AudioMode;
  onModeChange: (mode: AudioMode) => void;
  onPlayClip: (clip: DipjolClip) => void;
  onClose: () => void;
}

export const SoundBoardModal: React.FC<SoundBoardModalProps> = ({
  audioMode,
  onModeChange,
  onPlayClip,
  onClose,
}) => {
  const [lastPlayedId, setLastPlayedId] = useState<string | null>(null);
  const muted = audioMode === 'muted';

  const flash = (id: string) => {
    setLastPlayedId(id);
    window.setTimeout(() => {
      setLastPlayedId((prev) => (prev === id ? null : prev));
    }, 350);
  };

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[62vh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-white/15 bg-[#121f22]/95 text-[#f8f5ef] shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:top-auto sm:max-h-[82vh] sm:w-[356px] sm:rounded-2xl sm:border">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">Soundboard</h2>
          <p className="text-xs text-[#b8c4c2]">8 clips ready · tap to preview</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Sounds"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#c7d3d1] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {/* On / Off Toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1">
          <button
            type="button"
            onClick={() => onModeChange('full')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
              !muted ? 'bg-[#f5b82e] text-[#141a1a]' : 'text-[#c7d3d1] hover:text-white'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Sound On
          </button>
          <button
            type="button"
            onClick={() => onModeChange('muted')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
              muted ? 'bg-[#e13b6c] text-white' : 'text-[#c7d3d1] hover:text-white'
            }`}
          >
            <VolumeX className="h-3.5 w-3.5" />
            Muted
          </button>
        </div>

        {/* The 4 custom MP3 clips */}
        <div className="grid grid-cols-2 gap-2.5">
          {DIPJOL_CLIP_LIST.map((clip) => {
            const active = lastPlayedId === clip.id;
            return (
              <button
                key={clip.id}
                type="button"
                onClick={() => {
                  if (muted) onModeChange('full');
                  onPlayClip(clip);
                  flash(clip.id);
                }}
                className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border px-3 py-3 text-left transition-transform duration-150 active:scale-[0.97] ${
                  active
                    ? 'border-[#f5b82e] bg-[#f5b82e]/20 text-white'
                    : 'border-white/10 bg-white/5 text-[#e6ddd0] hover:bg-white/10'
                }`}
              >
                <span className="flex w-full items-center justify-between gap-1 text-xs font-bold">
                  <span className="truncate">{clip.label}</span>
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                </span>
                <span className="w-full truncate text-[11px] text-[#9bb0ad]">
                  {clip.triggerHint}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
