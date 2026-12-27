/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { AvatarStudioModal } from './components/AvatarStudioModal';
import { GameHud } from './components/GameHud';
import { SoundBoardModal } from './components/SoundBoardModal';
import { BengalDashEngine } from './game/engine';
import {
  AudioMode,
  AvatarSettings,
  BIOMES,
  BiomeId,
  DEFAULT_PROGRESS,
  GameHudSnapshot,
  loadProgress,
} from './game/types';

function makeInitialHud(): GameHudSnapshot {
  const saved = loadProgress();
  return {
    phase: 'title',
    score: 0,
    bestScore: saved.bestScore,
    distance: 0,
    takaRun: 0,
    totalTaka: saved.totalTaka,
    hilsaRun: 0,
    multiplier: 1,
    speedKmh: 44,
    biome: 'dhaka',
    biomeName: BIOMES.dhaka.name,
    biomeProgress: 0,
    biomeBanner: null,
    activePowerUps: [],
    hoverboardsReady: saved.hoverboards,
    expression: 'ready',
    comboToast: null,
    captionText: null,
    captionTone: 'gold',
    isNewBest: false,
    muted: saved.muted,
    audioMode: saved.audioMode,
    webglError: null,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BengalDashEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const [hud, setHud] = useState<GameHudSnapshot>(makeInitialHud);
  const [soundBoardOpen, setSoundBoardOpen] = useState(false);
  const [avatar, setAvatar] = useState<AvatarSettings>(() => {
    try {
      return loadProgress().avatar;
    } catch {
      return DEFAULT_PROGRESS.avatar;
    }
  });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const saved = loadProgress();
    const engine = new BengalDashEngine(el, saved, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        eng.moveLeft();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        eng.moveRight();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        eng.jump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        eng.slide();
      } else if (e.key === ' ') {
        e.preventDefault();
        eng.activateHoverboard();
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        eng.togglePause();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        eng.toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    const now = performance.now();
    if (now - lastTapRef.current < 260) {
      engineRef.current?.activateHoverboard();
    }
    lastTapRef.current = now;
    touchStartRef.current = { x: t.clientX, y: t.clientY, time: now };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 28) return;

    if (absX > absY) {
      if (dx < 0) engineRef.current?.moveLeft();
      else engineRef.current?.moveRight();
    } else {
      if (dy < 0) engineRef.current?.jump();
      else engineRef.current?.slide();
    }
  };

  const handleAvatarChange = (next: AvatarSettings) => {
    setAvatar(next);
    engineRef.current?.updateAvatar(next);
  };

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#101c1d]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* React DOM overlay HUD */}
      <GameHud
        hud={hud}
        avatar={avatar}
        onPlay={() => {
          setSoundBoardOpen(false);
          engineRef.current?.startRun();
        }}
        onOpenAvatar={() => {
          setSoundBoardOpen(false);
          engineRef.current?.openAvatarStudio();
        }}
        onOpenSoundBoard={() => setSoundBoardOpen((prev) => !prev)}
        onTogglePause={() => engineRef.current?.togglePause()}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onReturnTitle={() => {
          setSoundBoardOpen(false);
          engineRef.current?.returnToTitle();
        }}
        onSelectBiome={(biome: BiomeId) => engineRef.current?.selectBiomePreview(biome)}
        onActivateHoverboard={() => engineRef.current?.activateHoverboard()}
      />

      {/* Avatar Personalization Studio */}
      {hud.phase === 'avatar' && (
        <AvatarStudioModal
          avatar={avatar}
          onChange={handleAvatarChange}
          onClose={() => engineRef.current?.closeAvatarStudio()}
          onPlay={() => engineRef.current?.startRun()}
        />
      )}

      {/* Dipjol Custom Soundboard */}
      {soundBoardOpen && hud.phase === 'title' && (
        <SoundBoardModal
          audioMode={hud.audioMode}
          onModeChange={(mode: AudioMode) => engineRef.current?.setAudioMode(mode)}
          onPlayClip={(clip) => engineRef.current?.previewDipjolClip(clip)}
          onClose={() => setSoundBoardOpen(false)}
        />
      )}
    </main>
  );
}
