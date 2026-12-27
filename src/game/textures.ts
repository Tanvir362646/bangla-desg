import * as THREE from 'three';
import { BiomeId, PresetAvatarId } from './types';

function finishColorTexture(canvas: HTMLCanvasElement, anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Vibrant Bangladeshi rickshaw-art floral & geometric texture for canopies,
 * hoverboards, and roadside accents.
 */
export function createRickshawArtTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Deep teal base with marigold & magenta borders
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0f766e');
  grad.addColorStop(0.5, '#0b5d56');
  grad.addColorStop(1, '#155e75');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Scalloped borders
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 0, 512, 24);
  ctx.fillRect(0, 232, 512, 24);

  ctx.fillStyle = '#fbbf24';
  for (let x = 16; x < 512; x += 32) {
    ctx.beginPath();
    ctx.arc(x, 24, 10, 0, Math.PI, false);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, 232, 10, Math.PI, Math.PI * 2, false);
    ctx.fill();
  }

  // Stylized lotus / marigold medallions
  const centers = [
    { x: 100, y: 128, r: 54 },
    { x: 256, y: 128, r: 68 },
    { x: 412, y: 128, r: 54 },
  ];
  centers.forEach(({ x, y, r }, idx) => {
    const petals = idx === 1 ? 12 : 10;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#fb923c';
      ctx.beginPath();
      ctx.ellipse(r * 0.56, 0, r * 0.42, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // White decorative dots
  ctx.fillStyle = '#fefce8';
  for (let x = 24; x < 512; x += 48) {
    ctx.beginPath();
    ctx.arc(x, 54, 4, 0, Math.PI * 2);
    ctx.arc(x, 202, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishColorTexture(canvas, anisotropy, 1, 1);
}

/**
 * Three-lane railway/track ground surface tailored per Bangladeshi biome.
 */
export function createTrackSurfaceTexture(biome: BiomeId, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (biome === 'dhaka') {
    ctx.fillStyle = '#4c4945';
    ctx.fillRect(0, 0, 512, 512);
    // Fine ballast noise
    for (let i = 0; i < 3600; i++) {
      const shade = 62 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 7})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
  } else if (biome === 'padma') {
    ctx.fillStyle = '#3f4954';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#303942';
    ctx.lineWidth = 4;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Bright yellow bridge lane markers
    ctx.fillStyle = '#f4b942';
    ctx.fillRect(6, 0, 10, 512);
    ctx.fillRect(496, 0, 10, 512);
  } else if (biome === 'sundarbans') {
    // Timber boardwalk slats over mossy ground
    ctx.fillStyle = '#324234';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 28) {
      const tone = 92 + ((y * 7) % 28);
      ctx.fillStyle = `rgb(${tone + 18},${tone - 4},${tone - 28})`;
      ctx.fillRect(10, y + 2, 492, 23);
    }
  } else {
    // Cox's Bazar sandy packed boardwalk
    ctx.fillStyle = '#cfb284';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2800; i++) {
      const v = 186 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v - 24},${v - 62})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
    }
    // Subtle wooden coastal walkway borders
    ctx.fillStyle = '#8b6a48';
    ctx.fillRect(0, 0, 18, 512);
    ctx.fillRect(494, 0, 18, 512);
  }

  // Three crisp lane tracks so players always read lane centers instantaneously
  const laneCenters = [90, 256, 422];
  laneCenters.forEach((cx) => {
    // Sleepers / ties
    ctx.fillStyle = biome === 'sundarbans' ? '#4a3525' : biome === 'coxsbazar' ? '#8c6e4f' : '#332d28';
    for (let y = 0; y < 512; y += 42) {
      ctx.fillRect(cx - 56, y + 10, 112, 12);
    }
    // Outer track steel rails
    const railColor = biome === 'coxsbazar' ? '#e7d5b5' : '#cbd5e1';
    const railShadow = biome === 'coxsbazar' ? '#6d5439' : '#1f2937';
    [-40, 40].forEach((offset) => {
      ctx.fillStyle = railShadow;
      ctx.fillRect(cx + offset - 6, 0, 12, 512);
      ctx.fillStyle = railColor;
      ctx.fillRect(cx + offset - 3, 0, 6, 512);
    });
  });

  // Subtle lane divider strips
  ctx.fillStyle = biome === 'dhaka' ? 'rgba(244, 185, 66, 0.45)' : 'rgba(255, 255, 255, 0.25)';
  [173, 339].forEach((dx) => {
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(dx - 3, y + 8, 6, 36);
    }
  });

  return finishColorTexture(canvas, anisotropy, 1, 5);
}

/**
 * Dhaka terracotta & pastel apartment facade with shuttered windows and warm shopfronts.
 */
export function createBuildingFacadeTexture(variant: number, anisotropy: number): THREE.CanvasTexture {
  const palettes = [
    { wall: '#c96f53', trim: '#f2dfd0', awning: '#0f766e', sign: '#fbbf24' }, // Old Dhaka terracotta
    { wall: '#dfd5c3', trim: '#8c6b53', awning: '#e11d48', sign: '#fde047' }, // Cream stucco
    { wall: '#789d9b', trim: '#eef2f3', awning: '#f59e0b', sign: '#0f766e' }, // Teal plaster
    { wall: '#d8a571', trim: '#6b3f2b', awning: '#047857', sign: '#ffffff' }, // Warm ochre
  ];
  const p = palettes[variant % palettes.length];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = p.wall;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal brick/plaster courses
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < 512; y += 16) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Cornice trim
  ctx.fillStyle = p.trim;
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillRect(0, 128, 256, 8);
  ctx.fillRect(0, 256, 256, 8);
  ctx.fillRect(0, 384, 256, 10);

  // Upper floor arched windows
  for (let row = 0; row < 3; row++) {
    const wy = 40 + row * 124;
    for (let col = 0; col < 3; col++) {
      const wx = 26 + col * 78;
      ctx.fillStyle = p.trim;
      ctx.fillRect(wx - 4, wy - 4, 52, 74);
      ctx.fillStyle = row === 1 && col === 1 ? '#fde68a' : '#263845';
      ctx.fillRect(wx, wy + 12, 44, 54);
      ctx.beginPath();
      ctx.arc(wx + 22, wy + 16, 22, Math.PI, 0);
      ctx.fill();
      // Window mullions
      ctx.fillStyle = p.trim;
      ctx.fillRect(wx + 20, wy, 4, 66);
      ctx.fillRect(wx, wy + 34, 44, 4);
    }
  }

  // Ground-floor awning & signboard
  ctx.fillStyle = p.awning;
  ctx.fillRect(8, 394, 240, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let x = 16; x < 248; x += 28) {
    ctx.fillRect(x, 394, 14, 32);
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(18, 434, 220, 74);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(28, 442, 200, 14);
  ctx.fillStyle = p.sign;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(variant % 2 === 0 ? 'CHA & SNACKS' : 'DHAKA BAZAAR', 128, 454);
  // Warm interior glow
  const shopGlow = ctx.createLinearGradient(0, 460, 0, 508);
  shopGlow.addColorStop(0, '#fcd34d');
  shopGlow.addColorStop(1, '#b45309');
  ctx.fillStyle = shopGlow;
  ctx.fillRect(36, 462, 184, 46);

  return finishColorTexture(canvas, anisotropy, 1, 1);
}

/**
 * Golden Bangladeshi Taka Coin texture featuring the ৳ emblem.
 */
export function createTakaCoinTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 110, 14, 128, 128, 128);
  grad.addColorStop(0, '#fff3a1');
  grad.addColorStop(0.55, '#f4b41a');
  grad.addColorStop(1, '#b4690e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#783f04';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#5c2d02';
  ctx.font = 'bold 138px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('৳', 128, 136);

  return finishColorTexture(canvas, anisotropy, 1, 1);
}

/**
 * Shimmering silver-teal Hilsa (Ilish) bonus medallion texture.
 */
export function createHilsaTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 110, 10, 128, 128, 128);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.55, '#0ea5e9');
  grad.addColorStop(1, '#0f5132');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  // Stylized silver Hilsa fish silhouette
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(-6, 0, 62, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  // Forked tail
  ctx.beginPath();
  ctx.moveTo(46, 0);
  ctx.lineTo(86, -28);
  ctx.lineTo(70, 0);
  ctx.lineTo(86, 28);
  ctx.closePath();
  ctx.fill();
  // Iridescent teal stripe
  ctx.fillStyle = '#0d9488';
  ctx.beginPath();
  ctx.ellipse(-10, -10, 46, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-44, -6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return finishColorTexture(canvas, anisotropy, 1, 1);
}

/**
 * Soft radial ground contact shadow texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 12, 16, 0.55)');
  grad.addColorStop(0.55, 'rgba(8, 12, 16, 0.24)');
  grad.addColorStop(1, 'rgba(8, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle rippling Padma river / Bay of Bengal water texture.
 */
export function createWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#19647e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 24 + Math.random() * 52;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.22)' : 'rgba(12, 74, 110, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, w, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finishColorTexture(canvas, anisotropy, 6, 14);
}

/**
 * Renders a stylized preset illustrated avatar onto a canvas (zero external assets).
 */
export function drawPresetAvatar(presetId: PresetAvatarId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const palette =
    presetId === 'preset-tiger'
      ? { bg: '#0f5c41', skin: '#cf956f', hair: '#18181b', accent: '#f59e0b', cheek: '#c97b5b' }
      : presetId === 'preset-riverside'
      ? { bg: '#155e75', skin: '#dba582', hair: '#1f1d1d', accent: '#38bdf8', cheek: '#cf8268' }
      : { bg: '#7c2d12', skin: '#bf8560', hair: '#151314', accent: '#fb7185', cheek: '#ae6952' };

  ctx.fillStyle = palette.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle face shading
  const faceGrad = ctx.createRadialGradient(256, 230, 40, 256, 260, 250);
  faceGrad.addColorStop(0, 'rgba(255,245,230,0.18)');
  faceGrad.addColorStop(1, 'rgba(60,25,10,0.22)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Hair fringe top
  ctx.fillStyle = palette.hair;
  ctx.beginPath();
  ctx.arc(256, 128, 220, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(36, 0, 440, 128);

  // Eyebrows
  ctx.strokeStyle = palette.hair;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(126, 200);
  ctx.quadraticCurveTo(175, 178, 222, 198);
  ctx.moveTo(290, 198);
  ctx.quadraticCurveTo(337, 178, 386, 200);
  ctx.stroke();

  // Eyes
  [176, 336].forEach((ex) => {
    ctx.fillStyle = '#fefefe';
    ctx.beginPath();
    ctx.ellipse(ex, 240, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(ex, 242, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 5, 236, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Warm cheeks
  ctx.fillStyle = palette.cheek;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.ellipse(134, 304, 36, 20, 0, 0, Math.PI * 2);
  ctx.ellipse(378, 304, 36, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Nose
  ctx.strokeStyle = 'rgba(70,35,20,0.45)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(256, 250);
  ctx.quadraticCurveTo(238, 312, 260, 326);
  ctx.quadraticCurveTo(278, 324, 282, 316);
  ctx.stroke();

  // Smile
  ctx.strokeStyle = '#7c2d2d';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 348, 56, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  // Optional sport face stripe for preset-tiger
  if (presetId === 'preset-tiger') {
    ctx.fillStyle = '#047857';
    ctx.fillRect(102, 284, 54, 10);
    ctx.fillRect(356, 284, 54, 10);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(102, 296, 54, 7);
    ctx.fillRect(356, 296, 54, 7);
  }

  return canvas;
}

/**
 * Loads an image URL or data URL and center-crops it neatly onto a circular-ready
 * 512x512 face texture canvas with soft edge blending into the runner's skin tone.
 */
export function loadFaceCanvasTexture(
  sourceUrl: string,
  skinTone: string,
  anisotropy: number,
  onReady: (tex: THREE.CanvasTexture) => void,
): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Fill background with matching skin tone so edges never show white halo
    ctx.fillStyle = skinTone;
    ctx.fillRect(0, 0, 512, 512);

    // Draw zoomed portrait centered on the face (tuned nicely for studio headshots)
    const size = Math.min(img.width, img.height);
    const cropSize = size * 0.62;
    const sx = (img.width - cropSize) * 0.5;
    const sy = Math.max(0, (img.height - cropSize) * 0.44);

    ctx.save();
    // Soft oval clip centered for face plate mapping
    ctx.beginPath();
    ctx.ellipse(256, 256, 224, 240, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, 512, 512);
    ctx.restore();

    // Subtle feathered rim blend so the photo blends seamlessly into the 3D head
    const vignette = ctx.createRadialGradient(256, 256, 178, 256, 256, 256);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(0.76, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, skinTone);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 512, 512);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, anisotropy);
    tex.needsUpdate = true;
    onReady(tex);
  };
  img.onerror = () => {
    const fallback = drawPresetAvatar('preset-riverside');
    const tex = new THREE.CanvasTexture(fallback);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, anisotropy);
    tex.needsUpdate = true;
    onReady(tex);
  };
  img.src = sourceUrl;
}

export function createSkyGradientTexture(topHex: string, bottomHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.62, bottomHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
