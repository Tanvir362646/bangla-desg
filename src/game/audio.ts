import { AudioMode } from './types';
import { DIPJOL_CLIPS, DipjolClip, DipjolSoundId } from './comedySounds';

/**
 * Audio player built exclusively around the 4 custom MP3 clips
 * saved locally under /assets/sounds/. All previous synthesized
 * music, SFX, and browser speech lines have been removed.
 */
export class BengalAudio {
  private mode: AudioMode = 'full';
  private elements: Record<DipjolSoundId, HTMLAudioElement> = {} as Record<DipjolSoundId, HTMLAudioElement>;
  private activeAudio: HTMLAudioElement | null = null;
  private lastPlayTime = 0;

  constructor(mode: AudioMode = 'full') {
    this.mode = mode === 'muted' ? 'muted' : 'full';
    if (typeof Audio !== 'undefined') {
      (Object.keys(DIPJOL_CLIPS) as DipjolSoundId[]).forEach((id) => {
        const el = new Audio(DIPJOL_CLIPS[id].url);
        el.preload = 'auto';
        el.volume = 0.95;
        this.elements[id] = el;
      });
    }
  }

  public getMode(): AudioMode {
    return this.mode;
  }

  public isMuted(): boolean {
    return this.mode === 'muted';
  }

  public setMode(mode: AudioMode): void {
    this.mode = mode === 'muted' ? 'muted' : 'full';
    if (this.mode === 'muted') {
      this.stopAll();
    }
  }

  public setMuted(muted: boolean): void {
    this.setMode(muted ? 'muted' : 'full');
  }

  public stopAll(): void {
    Object.values(this.elements).forEach((el) => {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore audio reset errors
      }
    });
    this.activeAudio = null;
  }

  public unlock(): void {
    // HTML5 Audio unlocks cleanly on user gesture
  }

  public playClip(id: DipjolSoundId, force = false): DipjolClip {
    const clip = DIPJOL_CLIPS[id];
    if (this.mode === 'muted' && !force) return clip;

    const now = performance.now();
    // Avoid duplicate frame double-triggers while keeping jump->slide transitions snappy
    if (!force && now - this.lastPlayTime < 90) return clip;
    this.lastPlayTime = now;

    const el = this.elements[id];
    if (!el) return clip;

    if (this.activeAudio && this.activeAudio !== el) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // Ignore
      }
    }

    try {
      el.currentTime = 0;
      el.volume = 0.95;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay restriction until user gesture
        });
      }
      this.activeAudio = el;
    } catch {
      // Ignore playback error gracefully
    }

    return clip;
  }

  public dispose(): void {
    this.stopAll();
  }
}
