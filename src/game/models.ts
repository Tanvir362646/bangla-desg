import * as THREE from 'three';
import {
  AvatarSettings,
  OUTFITS,
  PowerUpType,
} from './types';
import {
  createBuildingFacadeTexture,
  createContactShadowTexture,
  createHilsaTexture,
  createRickshawArtTexture,
  createTakaCoinTexture,
  drawPresetAvatar,
  loadFaceCanvasTexture,
} from './textures';

export interface SharedAssets {
  rickshawArt: THREE.CanvasTexture;
  takaCoin: THREE.CanvasTexture;
  hilsaTex: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  facades: THREE.CanvasTexture[];
  dispose: () => void;
}

export function createSharedAssets(anisotropy: number): SharedAssets {
  const rickshawArt = createRickshawArtTexture(anisotropy);
  const takaCoin = createTakaCoinTexture(anisotropy);
  const hilsaTex = createHilsaTexture(anisotropy);
  const contactShadow = createContactShadowTexture();
  const facades = [0, 1, 2, 3].map((v) => createBuildingFacadeTexture(v, anisotropy));

  return {
    rickshawArt,
    takaCoin,
    hilsaTex,
    contactShadow,
    facades,
    dispose: () => {
      rickshawArt.dispose();
      takaCoin.dispose();
      hilsaTex.dispose();
      contactShadow.dispose();
      facades.forEach((f) => f.dispose());
    },
  };
}

export interface RunnerRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  hairWavy: THREE.Group;
  hairShort: THREE.Group;
  hairCap: THREE.Group;
  outlineGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hoverboard: THREE.Group;
  kiteGlider: THREE.Group;
  chaAura: THREE.Mesh;
  magnetRing: THREE.Mesh;
  shadowPlane: THREE.Mesh;
  applyAvatar: (settings: AvatarSettings, anisotropy: number) => void;
}

export function createRunnerRig(assets: SharedAssets, initialAvatar: AvatarSettings, anisotropy: number): RunnerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Soft contact shadow grounded under runner
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: assets.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const outfit = OUTFITS[initialAvatar.outfitId];
  const skinMat = new THREE.MeshStandardMaterial({
    color: initialAvatar.skinTone,
    roughness: 0.62,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: outfit.shirtHex,
    roughness: 0.72,
    metalness: 0.04,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: outfit.sleeveHex,
    roughness: 0.72,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: outfit.trimHex,
    roughness: 0.45,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: outfit.pantsHex,
    roughness: 0.8,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: outfit.shoeHex,
    roughness: 0.5,
    metalness: 0.1,
  });
  const darkHairMat = new THREE.MeshStandardMaterial({
    color: '#171514',
    roughness: 0.78,
    metalness: 0.08,
  });

  // Torso (faces -Z during gameplay so runner moves forward along -Z)
  const torso = new THREE.Group();
  torso.position.y = 1.16;
  body.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), shirtMat);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Shirt collar / trim detail on front (-Z face)
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.37), trimMat);
  collar.position.set(0, 0.28, -0.01);
  torso.add(collar);

  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.04), trimMat);
  chestStripe.position.set(0, 0.04, -0.17);
  torso.add(chestStripe);

  // Small shoulder strap / backpack on the back (+Z side) so rear chase view stays detailed
  const backpack = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.46, 0.16),
    new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.65, metalness: 0.08 }),
  );
  backpack.position.set(0, 0.04, 0.24);
  backpack.castShadow = true;
  torso.add(backpack);

  const packPatch = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.16, 0.03),
    new THREE.MeshStandardMaterial({ map: assets.rickshawArt, roughness: 0.48, metalness: 0.06 }),
  );
  packPatch.position.set(0, 0.08, 0.33);
  torso.add(packPatch);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 12), skinMat);
  neck.position.set(0, 1.54, 0);
  body.add(neck);

  // Head Group with personalized photo mapped on the front (-Z face)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.84, 0);
  body.add(headGroup);

  const headBase = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 20), skinMat);
  headBase.scale.set(0.95, 1.06, 0.96);
  headBase.castShadow = true;
  headGroup.add(headBase);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.065, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.295, -0.02, 0.01);
  leftEar.scale.set(0.6, 1.15, 0.8);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.295;
  headGroup.add(leftEar, rightEar);

  // Curved front portrait plate sitting flush on the front (-Z) face of the head
  const faceMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.56,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  // Slight spherical patch oriented straight toward -Z
  const faceGeo = new THREE.SphereGeometry(0.316, 24, 20, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.19, Math.PI * 0.62);
  faceGeo.rotateY(-Math.PI / 2); // Align center of patch to -Z!
  const facePlate = new THREE.Mesh(faceGeo, faceMat);
  facePlate.scale.set(0.95, 1.06, 0.96);
  headGroup.add(facePlate);

  // Hair styles (all stylized composite shapes matching user's thick wavy dark hair by default)
  const hairWavy = new THREE.Group();
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.324, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    darkHairMat,
  );
  hairCrown.scale.set(0.98, 1.04, 1.02);
  hairCrown.position.set(0, 0.095, 0.06);
  hairWavy.add(hairCrown);
  // Swept wavy puffs on top matching the reference photo silhouette
  const wavePositions: Array<[number, number, number, number, number, number]> = [
    [0, 0.33, -0.06, 0.2, 0.12, 0.16],
    [-0.14, 0.31, -0.03, 0.14, 0.11, 0.14],
    [0.14, 0.31, -0.03, 0.14, 0.11, 0.14],
    [-0.08, 0.37, 0.06, 0.16, 0.1, 0.16],
    [0.1, 0.36, 0.07, 0.15, 0.09, 0.16],
    [0, 0.08, 0.22, 0.29, 0.26, 0.15], // back hair coverage
  ];
  wavePositions.forEach(([x, y, z, sx, sy, sz]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), darkHairMat);
    puff.position.set(x, y, z);
    puff.scale.set(sx, sy, sz);
    puff.castShadow = true;
    hairWavy.add(puff);
  });
  headGroup.add(hairWavy);

  const hairShort = new THREE.Group();
  const shortTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.322, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.53),
    darkHairMat,
  );
  shortTop.scale.set(0.97, 0.98, 1.0);
  shortTop.position.set(0, 0.05, 0.04);
  const shortBack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), darkHairMat);
  shortBack.position.set(0, 0.06, 0.14);
  hairShort.add(shortTop, shortBack);
  headGroup.add(hairShort);

  const hairCap = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({ color: '#0f6b47', roughness: 0.65, metalness: 0.05 });
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.335, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    capMat,
  );
  capDome.position.set(0, 0.06, 0.01);
  const capBrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.04, 0.28),
    new THREE.MeshStandardMaterial({ color: '#d92f3e', roughness: 0.55, metalness: 0.05 }),
  );
  capBrim.position.set(0, 0.14, -0.3);
  capBrim.rotation.x = 0.08;
  const capBack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), darkHairMat);
  capBack.position.set(0, 0.04, 0.14);
  hairCap.add(capDome, capBrim, capBack);
  headGroup.add(hairCap);

  // Accessibility high-contrast outline ring around torso/head
  const outlineGroup = new THREE.Group();
  const outlineMat = new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.BackSide });
  const headOutline = new THREE.Mesh(new THREE.SphereGeometry(0.365, 16, 12), outlineMat);
  headOutline.position.set(0, 1.84, 0);
  const torsoOutline = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.42), outlineMat);
  torsoOutline.position.set(0, 1.16, 0);
  outlineGroup.add(headOutline, torsoOutline);
  outlineGroup.visible = initialAvatar.highContrastOutline;
  body.add(outlineGroup);

  // Arms
  function buildArm(side: -1 | 1): THREE.Group {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.37, 1.4, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.38, 10), sleeveMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.3, 10), skinMat);
    forearm.position.y = -0.46;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), skinMat);
    hand.position.y = -0.62;
    pivot.add(upper, forearm, hand);
    return pivot;
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  body.add(leftArm, rightArm);

  // Legs
  function buildLeg(side: -1 | 1): THREE.Group {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.7, 10), pantsMat);
    thigh.position.y = -0.35;
    thigh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.34), shoeMat);
    shoe.position.set(0, -0.76, -0.05);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.04, 0.36),
      new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.8 }),
    );
    sole.position.set(0, -0.82, -0.05);
    pivot.add(thigh, shoe, sole);
    return pivot;
  }
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  body.add(leftLeg, rightLeg);

  // Attachable Rickshaw-Art Hoverboard
  const hoverboard = new THREE.Group();
  const boardDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.09, 1.72),
    new THREE.MeshStandardMaterial({ map: assets.rickshawArt, roughness: 0.35, metalness: 0.25 }),
  );
  boardDeck.position.y = 0.16;
  boardDeck.castShadow = true;
  const boardRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.05, 1.8),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.75, emissive: '#b45309', emissiveIntensity: 0.4 }),
  );
  boardRim.position.y = 0.12;
  const glowLeft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.08, 12),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  glowLeft.position.set(-0.2, 0.08, 0.65);
  const glowRight = glowLeft.clone();
  glowRight.position.x = 0.2;
  hoverboard.add(boardDeck, boardRim, glowLeft, glowRight);
  hoverboard.visible = false;
  root.add(hoverboard);

  // Attachable Diamond Kite Glider (for aerial power-up)
  const kiteGlider = new THREE.Group();
  kiteGlider.position.set(0, 2.75, 0);
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, 1.15);
  kiteShape.lineTo(1.25, 0);
  kiteShape.lineTo(0, -0.95);
  kiteShape.lineTo(-1.25, 0);
  kiteShape.closePath();
  const kiteWing = new THREE.Mesh(
    new THREE.ExtrudeGeometry(kiteShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }),
    new THREE.MeshStandardMaterial({ map: assets.rickshawArt, roughness: 0.42, metalness: 0.12 }),
  );
  kiteWing.rotation.x = Math.PI / 2 - 0.14;
  kiteGlider.add(kiteWing);
  const frameStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 2.5, 6),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }),
  );
  frameStick.rotation.z = Math.PI / 2;
  frameStick.position.y = 0.02;
  kiteGlider.add(frameStick);
  kiteGlider.visible = false;
  body.add(kiteGlider);

  // Masala Cha speed aura ring
  const chaAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.78 }),
  );
  chaAura.rotation.x = Math.PI / 2;
  chaAura.position.y = 1.05;
  chaAura.visible = false;
  body.add(chaAura);

  // Magnet ring around hips
  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.04, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 }),
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = 1.2;
  magnetRing.visible = false;
  body.add(magnetRing);

  let currentFaceTex: THREE.CanvasTexture | null = null;
  let avatarReqToken = 0;

  function applyAvatar(settings: AvatarSettings, maxAniso: number): void {
    const token = ++avatarReqToken;
    const chosenOutfit = OUTFITS[settings.outfitId];
    skinMat.color.set(settings.skinTone);
    shirtMat.color.set(chosenOutfit.shirtHex);
    sleeveMat.color.set(chosenOutfit.sleeveHex);
    trimMat.color.set(chosenOutfit.trimHex);
    pantsMat.color.set(chosenOutfit.pantsHex);
    shoeMat.color.set(chosenOutfit.shoeHex);

    hairWavy.visible = settings.hairStyle === 'wavy';
    hairShort.visible = settings.hairStyle === 'short';
    hairCap.visible = settings.hairStyle === 'cap';
    outlineGroup.visible = settings.highContrastOutline;

    const setTexture = (tex: THREE.CanvasTexture) => {
      if (token !== avatarReqToken) {
        tex.dispose();
        return;
      }
      if (currentFaceTex) currentFaceTex.dispose();
      currentFaceTex = tex;
      faceMat.map = tex;
      faceMat.needsUpdate = true;
    };

    if (settings.sourceType === 'preset') {
      const c = drawPresetAvatar(settings.presetId);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.max(1, maxAniso);
      tex.needsUpdate = true;
      setTexture(tex);
    } else {
      loadFaceCanvasTexture(settings.photoDataUrl, settings.skinTone, maxAniso, setTexture);
    }
  }

  applyAvatar(initialAvatar, anisotropy);

  return {
    root,
    body,
    headGroup,
    faceMat,
    skinMat,
    shirtMat,
    sleeveMat,
    trimMat,
    pantsMat,
    shoeMat,
    hairWavy,
    hairShort,
    hairCap,
    outlineGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hoverboard,
    kiteGlider,
    chaAura,
    magnetRing,
    shadowPlane,
    applyAvatar,
  };
}

/**
 * Iconic green-red-gold Bangladesh Railway Intercity Train carriage (composite).
 */
export function createTrainModel(assets: SharedAssets, length = 11.5): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#0e6b4a', roughness: 0.38, metalness: 0.35 });
  const redBandMat = new THREE.MeshStandardMaterial({ color: '#d62f3e', roughness: 0.42, metalness: 0.25 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.3, metalness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.48, metalness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#14242e', roughness: 0.14, metalness: 0.72 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1e242b', roughness: 0.65, metalness: 0.5 });

  // Main hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.72, length), bodyMat);
  hull.position.y = 1.98;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Red & gold liveries along flanks
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.34, length + 0.04), redBandMat);
  redStripe.position.y = 1.56;
  group.add(redStripe);

  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.1, length + 0.06), goldTrimMat);
  goldStripe.position.y = 1.82;
  group.add(goldStripe);

  // Roof arch & vents
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.32, length - 0.1), roofMat);
  roof.position.y = 3.44;
  group.add(roof);

  for (let i = -1; i <= 1; i += 2) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.8), wheelMat);
    vent.position.set(0, 3.66, i * (length * 0.24));
    group.add(vent);
  }

  // Front windshield facing player (+Z face)
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.86, 0.12), glassMat);
  frontGlass.position.set(0, 2.52, length * 0.5 + 0.02);
  group.add(frontGlass);

  // Twin headlights on front (+Z)
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  [-0.72, 0.72].forEach((lx) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), lampMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(lx, 1.18, length * 0.5 + 0.04);
    group.add(lamp);
  });

  // Side windows
  const numWin = Math.floor(length / 2.2);
  for (let i = 0; i < numWin; i++) {
    const wz = -length * 0.38 + i * 2.1;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.72, 1.35), glassMat);
    win.position.set(0, 2.48, wz);
    group.add(win);
  }

  // Undercarriage & wheels
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.58, length - 0.4), wheelMat);
  chassis.position.y = 0.46;
  group.add(chassis);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, length + 1.0),
    new THREE.MeshBasicMaterial({ map: assets.contactShadow, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  return group;
}

/**
 * Classic Bangladeshi Cycle Rickshaw with colorful arched hood.
 */
export function createRickshawModel(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.78 });
  const hoodMat = new THREE.MeshStandardMaterial({ map: assets.rickshawArt, roughness: 0.42, metalness: 0.08 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.65, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.85 });

  // Spoked wheels (2 rear, 1 front facing +Z)
  const wheelGeo = new THREE.TorusGeometry(0.46, 0.055, 8, 18);
  const wheelL = new THREE.Mesh(wheelGeo, metalMat);
  wheelL.rotation.y = Math.PI / 2;
  wheelL.position.set(-0.76, 0.52, -0.45);
  const wheelR = wheelL.clone();
  wheelR.position.x = 0.76;
  const wheelF = wheelL.clone();
  wheelF.position.set(0, 0.48, 0.88);
  wheelF.scale.setScalar(0.92);
  group.add(wheelL, wheelR, wheelF);

  // Passenger carriage base
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.45, 1.35), seatMat);
  carriage.position.set(0, 0.76, -0.42);
  carriage.castShadow = true;
  group.add(carriage);

  // Vibrant back panel
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.92, 0.14), hoodMat);
  backPanel.position.set(0, 1.36, -1.04);
  backPanel.castShadow = true;
  group.add(backPanel);

  // Arched rickshaw canopy hood
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 1.48, 14, 1, false, 0, Math.PI),
    hoodMat,
  );
  hood.rotation.z = Math.PI / 2;
  hood.rotation.y = Math.PI / 2;
  hood.position.set(0, 1.56, -0.35);
  hood.castShadow = true;
  group.add(hood);

  // Front brass handlebars & headlight
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8), metalMat);
  stem.position.set(0, 1.02, 0.82);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 8), goldMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.48, 0.78);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  bell.position.set(0, 1.24, 0.95);
  group.add(stem, bar, bell);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.8),
    new THREE.MeshBasicMaterial({ map: assets.contactShadow, transparent: true, depthWrite: false, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  return group;
}

/**
 * Unmistakable Emerald-Green CNG Auto-Rickshaw (composite 3-wheeler).
 */
export function createCNGModel(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();
  const cngGreen = new THREE.MeshStandardMaterial({ color: '#0b7a4b', roughness: 0.36, metalness: 0.3 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#1b2024', roughness: 0.78, metalness: 0.06 });
  const yellowBar = new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.32, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1f3644', roughness: 0.14, metalness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85, metalness: 0.08 });

  // Lower body
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.86, 2.55), cngGreen);
  base.position.y = 0.76;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Tapered front nose facing +Z
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.62), cngGreen);
  nose.position.set(0, 0.68, 1.4);
  nose.castShadow = true;
  group.add(nose);

  // Windshield
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.68, 0.08), glassMat);
  wind.position.set(0, 1.48, 1.12);
  wind.rotation.x = -0.18;
  group.add(wind);

  // Rounded dark canopy roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.76, 2.28), canopyMat);
  canopy.position.set(0, 1.56, -0.08);
  canopy.castShadow = true;
  group.add(canopy);

  // Bright yellow protective grille stripes
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 0.14), yellowBar);
  bumper.position.set(0, 0.48, 1.72);
  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.12, 2.58), yellowBar);
  topStripe.position.set(0, 1.14, 0.0);
  group.add(bumper, topStripe);

  // Headlight
  const headlight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12),
    new THREE.MeshBasicMaterial({ color: '#fef9c3' }),
  );
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.86, 1.72);
  group.add(headlight);

  // Three chunky wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wl = new THREE.Mesh(wheelGeo, tireMat);
  wl.position.set(-0.76, 0.32, -0.82);
  const wr = wl.clone();
  wr.position.x = 0.76;
  const wf = wl.clone();
  wf.position.set(0, 0.32, 1.32);
  group.add(wl, wr, wf);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 3.6),
    new THREE.MeshBasicMaterial({ map: assets.contactShadow, transparent: true, depthWrite: false, opacity: 0.52 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  return group;
}

/**
 * Low jumpable Jute-Sack Street Barricade (height ~1.05m so jump clears it cleanly).
 */
export function createJuteBarrierModel(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4a26', roughness: 0.86, metalness: 0.02 });
  const juteMat = new THREE.MeshStandardMaterial({ color: '#b89460', roughness: 0.94, metalness: 0.0 });
  const cautionMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.42, metalness: 0.15 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42, metalness: 0.1 });

  // Side wooden posts
  [-1.02, 1.02].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), woodMat);
    post.position.set(px, 0.52, 0);
    post.castShadow = true;
    group.add(post);
  });

  // Caution crossbar
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.24, 0.18), cautionMat);
  bar.position.y = 0.92;
  bar.castShadow = true;
  group.add(bar);
  [-0.7, 0, 0.7].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.2), redMat);
    stripe.position.set(sx, 0.92, 0);
    group.add(stripe);
  });

  // Stacked woven burlap jute sacks underneath
  [
    [-0.58, 0.24, 0.05],
    [0.02, 0.24, -0.02],
    [0.62, 0.24, 0.06],
    [-0.28, 0.56, 0.02],
    [0.32, 0.56, -0.03],
  ].forEach(([sx, sy, sz]) => {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), juteMat);
    sack.scale.set(1.25, 0.68, 0.85);
    sack.position.set(sx, sy, sz);
    sack.castShadow = true;
    group.add(sack);
  });

  return group;
}

/**
 * Tall Bamboo Scaffolding Gantry (overhead clearance requires sliding underneath!).
 */
export function createBambooGantryModel(assets: SharedAssets): THREE.Group {
  const group = new THREE.Group();
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#c4a462', roughness: 0.78, metalness: 0.02 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#5c3b1e', roughness: 0.9 });
  const signMat = new THREE.MeshStandardMaterial({ map: assets.rickshawArt, roughness: 0.48, metalness: 0.08 });

  // Vertical bamboo poles flanking the lane
  [-1.24, 1.24].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8), bambooMat);
    pole.position.set(px, 1.8, 0);
    pole.castShadow = true;
    group.add(pole);

    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), ropeMat);
    knot.position.set(px, 2.2, 0);
    group.add(knot);
  });

  // Low overhead banner beam (sits at y=1.32..2.58 — standing runner collides, sliding runner clears!)
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.08, 0.28), signMat);
  board.position.y = 1.9;
  board.castShadow = true;
  group.add(board);

  // Marigold bunting accent strip
  const bunting = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.14, 0.34),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 }),
  );
  bunting.position.y = 1.32;
  group.add(bunting);

  return group;
}

export function createCollectibleMesh(
  type: 'taka' | 'hilsa' | 'powerup',
  assets: SharedAssets,
  powerUpType?: PowerUpType,
): THREE.Group {
  const group = new THREE.Group();
  if (type === 'taka') {
    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18);
    coinGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.24, metalness: 0.85 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: assets.takaCoin,
      roughness: 0.28,
      metalness: 0.55,
      emissive: '#783f04',
      emissiveIntensity: 0.22,
    });
    const coin = new THREE.Mesh(coinGeo, [rimMat, faceMat, faceMat]);
    coin.position.y = 0.92;
    group.add(coin);
    return group;
  }

  if (type === 'hilsa') {
    const discGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.14, 22);
    discGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.22, metalness: 0.88 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: assets.hilsaTex,
      roughness: 0.25,
      metalness: 0.52,
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
    });
    const disc = new THREE.Mesh(discGeo, [rimMat, faceMat, faceMat]);
    disc.position.y = 1.05;
    group.add(disc);
    return group;
  }

  // Power-up glowing orb with inner emblem
  const colorMap: Record<PowerUpType, string> = {
    hoverboard: '#f43f5e',
    cha: '#fb923c',
    magnet: '#38bdf8',
    kite: '#eab308',
  };
  const pColor = colorMap[powerUpType ?? 'magnet'];
  const halo = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.54, 1),
    new THREE.MeshStandardMaterial({
      color: pColor,
      emissive: pColor,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.45,
      transparent: true,
      opacity: 0.9,
    }),
  );
  halo.position.y = 1.1;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.05, 8, 22),
    new THREE.MeshBasicMaterial({ color: '#fef9c3' }),
  );
  ring.position.y = 1.1;
  group.add(halo, ring);
  return group;
}

/**
 * Iconic roadside scenery elements for each Bangladeshi biome.
 */
export function createDhakaBuilding(assets: SharedAssets, variant: number, side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const h = 7.5 + (variant % 3) * 3.2;
  const w = 5.4 + (variant % 2) * 1.4;
  const d = 6.2;
  const facadeMat = new THREE.MeshStandardMaterial({
    map: assets.facades[variant % assets.facades.length],
    roughness: 0.78,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#4c3e38', roughness: 0.85 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    facadeMat,
    facadeMat,
    roofMat,
    roofMat,
    facadeMat,
    facadeMat,
  ]);
  body.position.y = h / 2;
  body.castShadow = false;
  body.receiveShadow = true;
  g.add(body);

  // Rooftop water tank (quintessential Dhaka skyline silhouette!)
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 }),
  );
  tank.position.set(side * -0.9, h + 0.58, 0);
  g.add(tank);

  // Roadside warm streetlamp
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.7 }),
  );
  pole.position.set(side * -(w / 2 + 0.9), 2.3, 0);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fde68a' }),
  );
  bulb.position.set(side * -(w / 2 + 0.9), 4.7, 0);
  g.add(pole, bulb);

  return g;
}

export function createShaheedMinarMonument(): THREE.Group {
  const g = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: '#f5f2eb', roughness: 0.6, metalness: 0.04 });
  const redDisc = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45, emissive: '#991b1b', emissiveIntensity: 0.2 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.9, 5), marble);
  base.position.y = 0.45;
  g.add(base);

  const sun = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.24, 24), redDisc);
  sun.rotation.x = Math.PI / 2;
  sun.position.set(0, 3.6, -1.2);
  g.add(sun);

  [-3.2, -1.7, 0, 1.7, 3.2].forEach((x, idx) => {
    const h = idx === 2 ? 7.2 : idx === 1 || idx === 3 ? 5.6 : 4.2;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.55), marble);
    pillar.position.set(x, h / 2 + 0.6, 0);
    g.add(pillar);
  });
  return g;
}

export function createPadmaBridgeTruss(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#d6dde5', roughness: 0.42, metalness: 0.68 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.6 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

  // Outer angled Warren trusses flanking the deck
  [-5.6, 5.6].forEach((sx) => {
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 16), steelMat);
    topChord.position.set(sx, 7.6, 0);
    const botChord = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 16), darkSteel);
    botChord.position.set(sx, 0.9, 0);
    g.add(topChord, botChord);

    [-4, 4].forEach((z) => {
      const diagA = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.9, 0.45), steelMat);
      diagA.position.set(sx, 4.25, z - 2);
      diagA.rotation.x = 0.44;
      const diagB = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.9, 0.45), steelMat);
      diagB.position.set(sx, 4.25, z + 2);
      diagB.rotation.x = -0.44;
      g.add(diagA, diagB);
    });

    // Overhead bridge lamp
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), lampMat);
    lamp.position.set(sx * 0.88, 6.2, 0);
    g.add(lamp);
  });

  // Overhead cross beam
  const cross = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.48, 0.55), steelMat);
  cross.position.set(0, 7.7, 0);
  g.add(cross);

  return g;
}

export function createMangroveTree(seed: number): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.9 });
  const leafPalette = ['#1d6b47', '#267c52', '#17573b', '#358559'];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafPalette[seed % leafPalette.length],
    roughness: 0.82,
    metalness: 0.02,
  });

  // Trunk & aerial roots
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 3.6, 8), bark);
  trunk.position.y = 1.8;
  g.add(trunk);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + seed * 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.0, 6), bark);
    root.position.set(Math.cos(a) * 0.55, 0.72, Math.sin(a) * 0.55);
    root.rotation.z = -Math.cos(a) * 0.52;
    root.rotation.x = Math.sin(a) * 0.52;
    g.add(root);
  }

  // Layered mangrove canopy puffs
  [
    [0, 4.1, 0, 1.9],
    [-0.95, 3.5, 0.4, 1.3],
    [0.95, 3.6, -0.3, 1.35],
    [0.2, 4.85, 0.25, 1.2],
  ].forEach(([x, y, z, r]) => {
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
    canopy.position.set(x, y, z);
    canopy.scale.set(1.15, 0.72, 1.05);
    g.add(canopy);
  });

  return g;
}

export function createPalmTree(seed: number): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c5d41', roughness: 0.88 });
  const frondMat = new THREE.MeshStandardMaterial({ color: '#2b8a3e', roughness: 0.74 });

  const lean = (seed % 2 === 0 ? 1 : -1) * 0.12;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 6.2, 8), trunkMat);
  trunk.position.set(lean * 4, 3.0, 0);
  trunk.rotation.z = -lean;
  g.add(trunk);

  const topX = lean * 7.8;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.4;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 2.8), frondMat);
    frond.position.set(topX + Math.sin(a) * 1.1, 5.95, Math.cos(a) * 1.1);
    frond.rotation.y = a;
    frond.rotation.x = 0.42;
    g.add(frond);
  }
  return g;
}

export function createBeachUmbrella(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 2.8, 6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.3 }),
  );
  pole.position.y = 1.4;
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65 }),
  );
  top.position.y = 2.75;
  g.add(pole, top);
  return g;
}

export function createCountryBoat(): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.55, 4.6),
    new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.85 }),
  );
  hull.position.y = 0.25;
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 2.0, 10, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#c4a462', roughness: 0.85 }),
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 0.55, 0);
  g.add(hull, canopy);
  return g;
}
