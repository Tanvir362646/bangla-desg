import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import {
  AvatarSettings,
  DEFAULT_USER_PHOTO_URL,
  OUTFIT_LIST,
  OutfitId,
  PresetAvatarId,
} from '../game/types';

interface AvatarStudioModalProps {
  avatar: AvatarSettings;
  onChange: (next: AvatarSettings) => void;
  onClose: () => void;
  onPlay: () => void;
}

const PRESET_OPTIONS: Array<{ id: PresetAvatarId; label: string; bg: string; fg: string }> = [
  { id: 'preset-tiger', label: 'Tiger Fan', bg: '#0f5c41', fg: '#f59e0b' },
  { id: 'preset-riverside', label: 'Riverside', bg: '#155e75', fg: '#e0f2fe' },
  { id: 'preset-sunset', label: 'Sunset', bg: '#7c2d12', fg: '#fed7aa' },
];

const SKIN_TONES = ['#e7bfa2', '#d39f7e', '#b8825e', '#946243'];

export const AvatarStudioModal: React.FC<AvatarStudioModalProps> = ({
  avatar,
  onChange,
  onClose,
  onPlay,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') return;
      // Downscale on-device to 512px max for fast texture upload and privacy
      const img = new Image();
      img.onload = () => {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        onChange({
          ...avatar,
          sourceType: 'photo',
          photoDataUrl: dataUrl,
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera capture is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 512 }, height: { ideal: 512 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setCameraError('Camera permission unavailable. Try uploading a photo instead.');
    }
  };

  const captureSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const side = Math.min(video.videoWidth || 512, video.videoHeight || 512);
    const sx = ((video.videoWidth || size) - side) / 2;
    const sy = ((video.videoHeight || size) - side) / 2;
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, side, side, 0, 0, size, size);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    onChange({
      ...avatar,
      sourceType: 'photo',
      photoDataUrl: dataUrl,
    });
    stopCamera();
  };

  const resetToDefaultPhoto = () => {
    onChange({
      ...avatar,
      sourceType: 'photo',
      photoDataUrl: DEFAULT_USER_PHOTO_URL,
      presetId: 'default-photo',
      hairStyle: 'wavy',
      outfitId: 'casual',
    });
  };

  const deleteCustomPhoto = () => {
    onChange({
      ...avatar,
      sourceType: 'preset',
      photoDataUrl: DEFAULT_USER_PHOTO_URL,
      presetId: 'preset-riverside',
    });
  };

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[58vh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-white/15 bg-[#121f22]/95 text-[#f8f5ef] shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:top-5 sm:max-h-none sm:w-[360px] sm:rounded-2xl sm:border">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">Avatar Studio</h2>
          <p className="text-xs text-[#b8c4c2]">Processed locally on your device</p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close Avatar Studio"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#c7d3d1] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable customization options */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {/* Face source controls */}
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-[#e6ddd0]">Face Photo</h3>
            <span className="text-[11px] text-[#9bb0ad]">
              {avatar.sourceType === 'photo' ? 'Photo mapped' : 'Preset active'}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Photo
            </button>
            <button
              type="button"
              onClick={() => (cameraOpen ? stopCamera() : void openCamera())}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5" />
              {cameraOpen ? 'Cancel Cam' : 'Take Selfie'}
            </button>
          </div>

          {cameraOpen && (
            <div className="space-y-2 rounded-xl border border-white/15 bg-[#0b1416] p-2.5">
              <video
                ref={videoRef}
                muted
                playsInline
                className="aspect-square w-full scale-x-[-1] rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={captureSnapshot}
                className="w-full cursor-pointer rounded-lg bg-[#f5b82e] py-2 text-xs font-bold text-[#141a1a] transition-colors hover:bg-[#fbcb57]"
              >
                Use This Photo
              </button>
            </div>
          )}

          {cameraError && (
            <p className="text-xs text-[#fca5a5]">{cameraError}</p>
          )}

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={resetToDefaultPhoto}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-transparent px-2.5 py-1.5 text-[11px] font-medium text-[#d1dbd9] transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              Default Photo
            </button>
            <button
              type="button"
              onClick={deleteCustomPhoto}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-transparent px-2.5 py-1.5 text-[11px] font-medium text-[#f5b8a8] transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <Trash2 className="h-3 w-3" />
              Clear Photo
            </button>
          </div>
        </section>

        {/* Illustrated presets */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#e6ddd0]">Preset Avatars</h3>
          <div className="grid grid-cols-3 gap-2">
            {PRESET_OPTIONS.map((p) => {
              const active = avatar.sourceType === 'preset' && avatar.presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...avatar,
                      sourceType: 'preset',
                      presetId: p.id,
                    })
                  }
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#f5b82e] bg-[#f5b82e]/20 text-white'
                      : 'border-white/10 bg-white/5 text-[#c7d3d1] hover:bg-white/10'
                  }`}
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: p.bg, color: p.fg }}
                  >
                    {p.label.slice(0, 1)}
                  </span>
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bangladeshi outfits */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#e6ddd0]">Outfit</h3>
          <div className="grid grid-cols-2 gap-2">
            {OUTFIT_LIST.map((o) => {
              const active = avatar.outfitId === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onChange({ ...avatar, outfitId: o.id as OutfitId })}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#f5b82e] bg-[#f5b82e]/18 text-white'
                      : 'border-white/10 bg-white/5 text-[#c7d3d1] hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-sm border border-white/25"
                      style={{ backgroundColor: o.shirtHex }}
                    />
                    <span className="truncate">{o.label}</span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Hair & Skin tone */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#e6ddd0]">Hair & Headwear</h3>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-white/5 p-1">
            {(['wavy', 'short', 'cap'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => onChange({ ...avatar, hairStyle: style })}
                className={`cursor-pointer rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                  avatar.hairStyle === style
                    ? 'bg-[#f5b82e] text-[#141a1a] font-semibold'
                    : 'text-[#c7d3d1] hover:text-white'
                }`}
              >
                {style === 'cap' ? 'Cricket Cap' : style}
              </button>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#e6ddd0]">Skin Blend</h3>
            <div className="flex items-center gap-2">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  aria-label={`Select skin tone ${tone}`}
                  onClick={() => onChange({ ...avatar, skinTone: tone })}
                  className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                    avatar.skinTone === tone ? 'border-[#f5b82e] scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: tone }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onChange({ ...avatar, highContrastOutline: !avatar.highContrastOutline })
            }
            className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              avatar.highContrastOutline
                ? 'border-[#f5b82e] bg-[#f5b82e]/20 text-[#fef08a]'
                : 'border-white/15 bg-white/5 text-[#c7d3d1] hover:bg-white/10'
            }`}
          >
            {avatar.highContrastOutline ? 'Outline On' : 'Outline Off'}
          </button>
        </section>
      </div>

      {/* Footer action */}
      <div className="border-t border-white/10 px-5 py-3.5">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onPlay();
          }}
          className="w-full cursor-pointer rounded-xl bg-[#e13b6c] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#f04f7e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b82e]"
        >
          Start Run
        </button>
      </div>
    </div>
  );
};
