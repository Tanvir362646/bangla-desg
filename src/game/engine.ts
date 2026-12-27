import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BengalAudio } from './audio';
import {
  createBambooGantryModel,
  createBeachUmbrella,
  createCNGModel,
  createCollectibleMesh,
  createCountryBoat,
  createDhakaBuilding,
  createJuteBarrierModel,
  createMangroveTree,
  createPadmaBridgeTruss,
  createPalmTree,
  createRickshawModel,
  createRunnerRig,
  createShaheedMinarMonument,
  createSharedAssets,
  createTrainModel,
  RunnerRig,
  SharedAssets,
} from './models';
import {
  createSkyGradientTexture,
  createTrackSurfaceTexture,
  createWaterTexture,
} from './textures';
import { DipjolClip, DipjolSoundId } from './comedySounds';
import {
  ActivePowerUp,
  AudioMode,
  AvatarSettings,
  BIOME_ORDER,
  BIOMES,
  BiomeId,
  CaptionTone,
  CollectibleType,
  ExpressionMood,
  GameHudSnapshot,
  GamePhase,
  ObstacleType,
  PersistedProgress,
  PowerUpType,
  saveProgress,
} from './types';

const LANE_WIDTH = 2.95;
const TRACK_LENGTH = 260;
const TRACK_CENTER_Z = -60;
const BIOME_DISTANCE = 260; // Smoothly rotate every 260m so players explore all of Bangladesh quickly!
const GRAVITY = -38;
const JUMP_VELOCITY = 14.4;
const SLIDE_DURATION = 0.68;

interface ActiveObstacle {
  id: number;
  type: ObstacleType;
  lane: number; // -1, 0, 1
  x: number;
  z: number;
  width: number;
  halfLen: number;
  height: number;
  bottomY: number;
  movingSpeed: number; // >0 for oncoming trains/CNGs
  mesh: THREE.Group;
  passed: boolean;
}

interface ActiveCollectible {
  id: number;
  type: CollectibleType;
  powerUpType?: PowerUpType;
  lane: number;
  baseX: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  bobOffset: number;
}

interface SceneryChunk {
  z: number;
  biome: BiomeId;
  group: THREE.Group;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 1.5, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class BengalDashEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: GameHudSnapshot) => void;
  private progress: PersistedProgress;
  private audio: BengalAudio;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private maxAniso = 1;

  private assets!: SharedAssets;
  private runner!: RunnerRig;
  private trackMesh!: THREE.Mesh;
  private trackMat!: THREE.MeshStandardMaterial;
  private trackTextures: Record<BiomeId, THREE.CanvasTexture> = {} as Record<BiomeId, THREE.CanvasTexture>;
  private skyTextures: Record<BiomeId, THREE.CanvasTexture> = {} as Record<BiomeId, THREE.CanvasTexture>;
  private sideGroundLeft!: THREE.Mesh;
  private sideGroundRight!: THREE.Mesh;
  private sideMat!: THREE.MeshStandardMaterial;
  private waterTex!: THREE.CanvasTexture;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private fog!: THREE.Fog;

  private phase: GamePhase = 'title';
  private biome: BiomeId = 'dhaka';
  private biomeIdx = 0;
  private biomeBanner: string | null = null;
  private biomeBannerTimer = 0;

  private targetLane = 0;
  private playerX = 0;
  private playerY = 0;
  private velY = 0;
  private isGrounded = true;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private speed = 19.5;
  private runTime = 0;
  private idleTime = 0;
  private distance = 0;
  private score = 0;
  private takaRun = 0;
  private hilsaRun = 0;
  private multiplier = 1;
  private isNewBest = false;
  private expression: ExpressionMood = 'ready';
  private expressionTimer = 0;
  private comboToast: string | null = null;
  private comboToastTimer = 0;
  private captionText: string | null = null;
  private captionTone: CaptionTone = 'gold';
  private captionTimer = 0;
  private screenShake = 0;
  private hitFlash = 0;

  private activePowerUps: Map<PowerUpType, ActivePowerUp> = new Map();
  private obstacles: ActiveObstacle[] = [];
  private collectibles: ActiveCollectible[] = [];
  private sceneryChunks: SceneryChunk[] = [];
  private sparks: SparkParticle[] = [];
  private sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
  private nextSpawnZ = -40;
  private nextId = 1;

  private frameId = 0;
  private lastTs = 0;
  private disposed = false;
  private contextLost = false;
  private lastHudEmit = 0;
  private webglError: string | null = null;

  constructor(
    container: HTMLElement,
    initialProgress: PersistedProgress,
    onHudUpdate: (snapshot: GameHudSnapshot) => void,
  ) {
    this.container = container;
    this.progress = { ...initialProgress, avatar: { ...initialProgress.avatar } };
    this.onHudUpdate = onHudUpdate;
    this.audio = new BengalAudio(initialProgress.audioMode);

    try {
      this.initScene();
      this.bindEvents();
      this.resetWorldObjects('dhaka');
      this.emitHud(true);
      this.lastTs = performance.now();
      this.scheduleNextFrame();
    } catch (err) {
      this.webglError = err instanceof Error ? err.message : 'Unable to initialize 3D WebGL view.';
      this.emitHud(true);
    }
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.innerHTML = '';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();

    // Procedural studio environment map so metals & glass catch crisp reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      56,
      (this.container.clientWidth || window.innerWidth) / Math.max(1, this.container.clientHeight || window.innerHeight),
      0.1,
      260,
    );
    this.camera.position.set(1.85, 2.55, -5.2);
    _currentLookAt.set(0, 1.5, 0);
    this.camera.lookAt(_currentLookAt);

    // Build shared assets & biome textures
    this.assets = createSharedAssets(this.maxAniso);
    BIOME_ORDER.forEach((b) => {
      this.trackTextures[b] = createTrackSurfaceTexture(b, this.maxAniso);
      this.skyTextures[b] = createSkyGradientTexture(BIOMES[b].skyTop, BIOMES[b].skyBottom);
    });
    this.waterTex = createWaterTexture(this.maxAniso);

    const startBiome = BIOMES.dhaka;
    this.scene.background = this.skyTextures.dhaka;
    this.fog = new THREE.Fog(startBiome.fogColor, startBiome.fogNear, startBiome.fogFar);
    this.scene.fog = this.fog;

    // 3-point warm/cool outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(startBiome.hemiSky, startBiome.hemiGround, startBiome.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(startBiome.sunColor, startBiome.sunIntensity);
    this.sunLight.position.set(12, 20, -16);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -16;
    this.sunLight.shadow.camera.right = 16;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -20;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(startBiome.rimColor, 0.95);
    this.rimLight.position.set(-10, 10, -18);
    this.scene.add(this.rimLight);

    // Three-lane ground track
    this.trackMat = new THREE.MeshStandardMaterial({
      map: this.trackTextures.dhaka,
      roughness: 0.88,
      metalness: 0.06,
    });
    this.trackMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.6, TRACK_LENGTH), this.trackMat);
    this.trackMesh.rotation.x = -Math.PI / 2;
    this.trackMesh.position.set(0, 0, TRACK_CENTER_Z);
    this.trackMesh.receiveShadow = true;
    this.scene.add(this.trackMesh);

    // Wide flanking ground / river water planes so world never feels boxed in
    this.sideMat = new THREE.MeshStandardMaterial({
      color: '#6b7268',
      roughness: 0.9,
      metalness: 0.04,
    });
    const sideGeo = new THREE.PlaneGeometry(120, TRACK_LENGTH + 40);
    this.sideGroundLeft = new THREE.Mesh(sideGeo, this.sideMat);
    this.sideGroundLeft.rotation.x = -Math.PI / 2;
    this.sideGroundLeft.position.set(-65.3, -0.06, TRACK_CENTER_Z);
    this.sideGroundRight = new THREE.Mesh(sideGeo, this.sideMat);
    this.sideGroundRight.rotation.x = -Math.PI / 2;
    this.sideGroundRight.position.set(65.3, -0.06, TRACK_CENTER_Z);
    this.scene.add(this.sideGroundLeft, this.sideGroundRight);

    // Subtle track curbs for clear lane boundary grounding
    const curbMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.72, metalness: 0.08 });
    [-5.3, 5.3].forEach((cx) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, TRACK_LENGTH), curbMat);
      curb.position.set(cx, 0.08, TRACK_CENTER_Z);
      this.scene.add(curb);
    });

    // Personalized 3D Runner protagonist
    this.runner = createRunnerRig(this.assets, this.progress.avatar, this.maxAniso);
    this.runner.root.position.set(0, 0, 0);
    this.scene.add(this.runner.root);

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = (): void => {
    if (this.disposed || !this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.webglError = '3D graphics context paused. Waiting to restore...';
    this.emitHud(true);
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.webglError = null;
    this.emitHud(true);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private resetWorldObjects(startBiome: BiomeId): void {
    // Clear existing dynamic objects
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.obstacles = [];
    this.collectibles.forEach((c) => this.scene.remove(c.mesh));
    this.collectibles = [];
    this.sceneryChunks.forEach((s) => this.scene.remove(s.group));
    this.sceneryChunks = [];
    this.sparks.forEach((p) => this.scene.remove(p.mesh));
    this.sparks = [];

    this.applyBiomeSurface(startBiome);
    this.nextSpawnZ = -34;

    // Populate lush roadside scenery along both +Z (hero backdrop) and -Z (runway ahead)
    const startZ = this.phase === 'playing' ? 14 : 66;
    for (let z = startZ; z > -150; z -= 16) {
      this.spawnSceneryChunk(z, startBiome);
    }

    // Spawn a tasteful introductory row of coins + distant rickshaw for immediate sightline clarity
    if (this.phase === 'playing') {
      for (let i = 0; i < 6; i++) {
        this.spawnCollectible('taka', 0, -24 - i * 3.1, 0);
      }
      this.nextSpawnZ = -48;
    } else {
      // Static scenic vehicles framed right behind the waving hero on title/avatar screens (+Z)
      this.spawnSpecificObstacle('cng', -1, 14, 0);
      this.obstacles[this.obstacles.length - 1].mesh.rotation.y = Math.PI;
      this.spawnSpecificObstacle('rickshaw', 1, 12, 0);
      this.obstacles[this.obstacles.length - 1].mesh.rotation.y = Math.PI;
      this.spawnSpecificObstacle('train', 0, 32, 0);
      this.obstacles[this.obstacles.length - 1].mesh.rotation.y = Math.PI;
      this.spawnSpecificObstacle('cng', -1, -24, 0);
      this.spawnSpecificObstacle('rickshaw', 1, -30, 0);
    }
  }

  private applyBiomeSurface(biome: BiomeId): void {
    this.biome = biome;
    this.biomeIdx = BIOME_ORDER.indexOf(biome);
    const cfg = BIOMES[biome];
    this.trackMat.map = this.trackTextures[biome];
    this.trackMat.needsUpdate = true;
    this.scene.background = this.skyTextures[biome];

    if (biome === 'padma' || biome === 'coxsbazar') {
      this.sideMat.map = this.waterTex;
      this.sideMat.color.set(biome === 'padma' ? '#6cb2d1' : '#38a3d1');
      this.sideMat.roughness = 0.28;
      this.sideMat.metalness = 0.25;
      this.sideGroundLeft.position.y = biome === 'padma' ? -5.8 : -0.35;
      this.sideGroundRight.position.y = biome === 'padma' ? -5.8 : -0.35;
    } else {
      this.sideMat.map = null;
      this.sideMat.color.set(biome === 'sundarbans' ? '#2d573d' : '#6c6862');
      this.sideMat.roughness = 0.92;
      this.sideMat.metalness = 0.02;
      this.sideGroundLeft.position.y = -0.06;
      this.sideGroundRight.position.y = -0.06;
    }
    this.sideMat.needsUpdate = true;
    this.sunLight.color.set(cfg.sunColor);
    this.rimLight.color.set(cfg.rimColor);
  }

  private spawnSceneryChunk(z: number, biome: BiomeId): void {
    const group = new THREE.Group();
    group.position.z = z;
    const seed = Math.abs(Math.round(z));

    if (biome === 'dhaka') {
      const leftBldg = createDhakaBuilding(this.assets, seed, -1);
      leftBldg.position.set(-9.4, 0, 0);
      group.add(leftBldg);

      if (seed % 48 === 0) {
        const minar = createShaheedMinarMonument();
        minar.position.set(11.6, 0, 0);
        minar.rotation.y = -Math.PI / 2;
        minar.scale.setScalar(0.86);
        group.add(minar);
      } else {
        const rightBldg = createDhakaBuilding(this.assets, seed + 2, 1);
        rightBldg.position.set(9.4, 0, 0);
        group.add(rightBldg);
      }
    } else if (biome === 'padma') {
      const truss = createPadmaBridgeTruss();
      group.add(truss);
      if (seed % 32 === 0) {
        const boatL = createCountryBoat();
        boatL.position.set(-14 - (seed % 6), -5.6, (seed % 10) - 5);
        group.add(boatL);
      }
      if (seed % 48 === 16) {
        const boatR = createCountryBoat();
        boatR.position.set(15 + (seed % 6), -5.6, 2);
        boatR.rotation.y = Math.PI * 0.1;
        group.add(boatR);
      }
    } else if (biome === 'sundarbans') {
      const treeL = createMangroveTree(seed);
      treeL.position.set(-8.6 - (seed % 3), 0, (seed % 5) - 2);
      const treeR = createMangroveTree(seed + 1);
      treeR.position.set(8.6 + (seed % 3), 0, (seed % 4) - 2);
      group.add(treeL, treeR);
    } else {
      // Cox's Bazar sandy coastline + umbrellas + palms
      const palmL = createPalmTree(seed);
      palmL.position.set(-8.4, 0, 0);
      group.add(palmL);
      const palmR = createPalmTree(seed + 1);
      palmR.position.set(8.8, 0, 1);
      group.add(palmR);

      if (seed % 32 === 0) {
        const umb = createBeachUmbrella(seed % 64 === 0 ? '#e11d48' : '#f59e0b');
        umb.position.set(-7.6, -0.2, 4);
        group.add(umb);
      }
    }

    this.scene.add(group);
    this.sceneryChunks.push({ z, biome, group });
  }

  private spawnSpecificObstacle(type: ObstacleType, lane: number, z: number, movingSpeed: number): void {
    let mesh: THREE.Group;
    let width = 1.9;
    let halfLen = 1.4;
    let height = 1.8;
    let bottomY = 0;

    if (type === 'train') {
      mesh = createTrainModel(this.assets, 11.2);
      width = 2.25;
      halfLen = 5.4;
      height = 3.6;
    } else if (type === 'rickshaw') {
      mesh = createRickshawModel(this.assets);
      width = 1.6;
      halfLen = 1.35;
      height = 2.25;
    } else if (type === 'cng') {
      mesh = createCNGModel(this.assets);
      width = 1.7;
      halfLen = 1.65;
      height = 1.95;
    } else if (type === 'jute') {
      mesh = createJuteBarrierModel();
      width = 2.2;
      halfLen = 0.45;
      height = 1.05;
    } else {
      mesh = createBambooGantryModel(this.assets);
      width = 2.4;
      halfLen = 0.36;
      height = 2.55;
      bottomY = 1.24; // Sliding runner clears beneath!
    }

    const x = lane * LANE_WIDTH;
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      id: this.nextId++,
      type,
      lane,
      x,
      z,
      width,
      halfLen,
      height,
      bottomY,
      movingSpeed,
      mesh,
      passed: false,
    });
  }

  private spawnCollectible(
    type: CollectibleType,
    lane: number,
    z: number,
    y: number,
    powerUpType?: PowerUpType,
  ): void {
    const mesh = createCollectibleMesh(type, this.assets, powerUpType);
    const x = lane * LANE_WIDTH;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      id: this.nextId++,
      type,
      powerUpType,
      lane,
      baseX: x,
      x,
      y,
      z,
      mesh,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  private spawnWave(): void {
    const z = this.nextSpawnZ;
    const lanes = [-1, 0, 1];
    // Shuffle lanes cleanly
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const openLane = lanes[0];
    const blockedA = lanes[1];
    const blockedB = lanes[2];

    const roll = Math.random();
    const speedFactor = Math.min(1, this.distance / 1200);

    if (roll < 0.28) {
      // Train + side vehicle + coin trail in open lane
      const moving = Math.random() < 0.45 + speedFactor * 0.3;
      this.spawnSpecificObstacle('train', blockedA, z - 4, moving ? 9.5 + speedFactor * 4 : 0);
      if (Math.random() < 0.72) {
        this.spawnSpecificObstacle(Math.random() < 0.5 ? 'rickshaw' : 'cng', blockedB, z, Math.random() < 0.3 ? 5 : 0);
      }
      for (let i = 0; i < 5; i++) {
        this.spawnCollectible('taka', openLane, z + 3 - i * 3.1, 0);
      }
      this.nextSpawnZ -= 27 - speedFactor * 4;
    } else if (roll < 0.54) {
      // Jumpable jute barrier with a rewarding coin arc right over it!
      this.spawnSpecificObstacle('jute', openLane, z, 0);
      for (let i = -2; i <= 2; i++) {
        const arcY = Math.max(0, 1.85 - i * i * 0.42);
        this.spawnCollectible('taka', openLane, z + i * 2.2, arcY);
      }
      this.spawnSpecificObstacle(Math.random() < 0.55 ? 'cng' : 'rickshaw', blockedA, z - 1.2, 0);
      if (Math.random() < 0.5) {
        this.spawnSpecificObstacle('jute', blockedB, z, 0);
      }
      this.nextSpawnZ -= 22 - speedFactor * 3;
    } else if (roll < 0.76) {
      // Bamboo slide-under gantry + optional side rickshaw
      this.spawnSpecificObstacle('gantry', openLane, z, 0);
      this.spawnCollectible('taka', openLane, z + 2.5, 0);
      this.spawnCollectible('taka', openLane, z, -0.32); // Low coin encourages slide
      this.spawnCollectible('taka', openLane, z - 2.5, 0);
      this.spawnSpecificObstacle(Math.random() < 0.5 ? 'rickshaw' : 'train', blockedA, z - 2, 0);
      this.nextSpawnZ -= 21 - speedFactor * 3;
    } else {
      // Dual lane traffic slalom with bonus Hilsa or power-up
      this.spawnSpecificObstacle('cng', blockedA, z, 3.5);
      this.spawnSpecificObstacle('rickshaw', blockedB, z - 4.5, 0);
      for (let i = 0; i < 4; i++) {
        this.spawnCollectible('taka', openLane, z + 1 - i * 3.0, 0);
      }
      this.nextSpawnZ -= 20 - speedFactor * 2.5;
    }

    // Occasional shimmering Hilsa bonus medallion or Power-up orb!
    const bonusRoll = Math.random();
    if (bonusRoll < 0.22) {
      this.spawnCollectible('hilsa', openLane, z - 9, 0.25);
    } else if (bonusRoll < 0.36) {
      const types: PowerUpType[] = ['hoverboard', 'cha', 'magnet', 'kite'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      this.spawnCollectible('powerup', Math.random() < 0.5 ? openLane : blockedB, z - 9, 0.15, chosen);
    }
  }

  private emitSparks(x: number, y: number, z: number, colorHex: string, count = 10): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      const vel = new THREE.Vector3(Math.cos(a) * spd, 2.5 + Math.random() * 4.0, Math.sin(a) * spd - 2);
      this.scene.add(mesh);
      this.sparks.push({ mesh, vel, life: 0.45 + Math.random() * 0.25, maxLife: 0.7 });
    }
  }

  public startRun(): void {
    this.audio.unlock();
    this.phase = 'playing';
    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.speed = 20.5;
    this.runTime = 0;
    this.distance = 0;
    this.score = 0;
    this.takaRun = 0;
    this.hilsaRun = 0;
    this.multiplier = 1;
    this.isNewBest = false;
    this.expression = 'happy';
    this.expressionTimer = 1.2;
    this.comboToast = null;
    this.biomeBanner = 'Dhaka';
    this.biomeBannerTimer = 2.2;
    this.activePowerUps.clear();
    this.screenShake = 0;
    this.hitFlash = 0;

    this.resetWorldObjects('dhaka');
    this.playDipjol('assalamualaikum', 2.0);
    this.emitHud(true);
  }

  public openAvatarStudio(): void {
    this.audio.unlock();
    if (this.phase === 'playing') {
      this.audio.stopAll();
    }
    this.phase = 'avatar';
    this.playDipjol('my_name_is_shamol', 2.0);
    this.emitHud(true);
  }

  public closeAvatarStudio(): void {
    this.phase = 'title';
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.stopAll();
      this.emitHud(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTs = performance.now();
      this.emitHud(true);
    }
  }

  public returnToTitle(): void {
    this.audio.stopAll();
    this.phase = 'title';
    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.slideTimer = 0;
    this.activePowerUps.clear();
    this.resetWorldObjects('dhaka');
    this.emitHud(true);
  }

  public selectBiomePreview(biome: BiomeId): void {
    if (this.phase === 'title' || this.phase === 'avatar') {
      this.resetWorldObjects(biome);
      this.emitHud(true);
    }
  }

  public setAudioMode(mode: AudioMode): void {
    const normalized: AudioMode = mode === 'muted' ? 'muted' : 'full';
    this.audio.setMode(normalized);
    this.progress.audioMode = normalized;
    this.progress.muted = normalized === 'muted';
    saveProgress(this.progress);
    this.emitHud(true);
  }

  public toggleMute(): void {
    const next: AudioMode = this.audio.isMuted() ? 'full' : 'muted';
    this.setAudioMode(next);
  }

  public previewDipjolClip(clip: DipjolClip): void {
    const played = this.audio.playClip(clip.id, true);
    this.captionText = played.caption;
    this.captionTone = played.tone;
    this.captionTimer = 2.0;
    this.emitHud(true);
  }

  private playDipjol(id: DipjolSoundId, duration = 1.8, force = false): void {
    const clip = this.audio.playClip(id, force);
    this.captionText = clip.caption;
    this.captionTone = clip.tone;
    this.captionTimer = duration;
  }

  public updateAvatar(settings: AvatarSettings): void {
    this.progress.avatar = { ...settings };
    saveProgress(this.progress);
    if (this.runner) {
      this.runner.applyAvatar(settings, this.maxAniso);
    }
    this.emitHud(true);
  }

  public moveLeft(): void {
    if (this.phase !== 'playing') return;
    if (this.targetLane > -1) {
      this.targetLane -= 1;
    }
  }

  public moveRight(): void {
    if (this.phase !== 'playing') return;
    if (this.targetLane < 1) {
      this.targetLane += 1;
    }
  }

  public jump(): void {
    if (this.phase !== 'playing') return;
    if (this.activePowerUps.has('kite')) return;
    this.jumpBufferTimer = 0.14;
    if (this.isGrounded) {
      this.executeJump();
    }
  }

  private executeJump(): void {
    this.velY = JUMP_VELOCITY;
    this.isGrounded = false;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.expression = 'happy';
    this.expressionTimer = 0.5;
    this.playDipjol('rag_korla', 1.1);
    this.emitHud(true);
  }

  public slide(): void {
    if (this.phase !== 'playing') return;
    if (this.activePowerUps.has('kite')) return;
    if (!this.isGrounded) {
      // Fast-drop slam to feel ultra-snappy like Subway Surfers!
      this.velY = -28;
    }
    this.slideTimer = SLIDE_DURATION;
    this.playDipjol('ei_bosun_toh', 1.2);
    this.emitHud(true);
  }

  public activateHoverboard(): void {
    if (this.phase !== 'playing') return;
    if (this.activePowerUps.has('hoverboard')) return;
    if (this.progress.hoverboards <= 0) return;
    this.progress.hoverboards -= 1;
    saveProgress(this.progress);
    this.grantPowerUp('hoverboard', 14);
    this.comboToast = 'Hoverboard Ready';
    this.comboToastTimer = 1.4;
    this.emitHud(true);
  }

  private grantPowerUp(type: PowerUpType, duration: number): void {
    this.activePowerUps.set(type, { type, remaining: duration, duration });
    this.playDipjol(type === 'hoverboard' ? 'hisab_bujhona' : 'aj_pothom_bar', 1.9);
    this.expression = type === 'kite' ? 'glide' : 'boost';
    this.expressionTimer = Math.min(2.0, duration);
    const labelMap: Record<PowerUpType, string> = {
      hoverboard: 'Rickshaw Hoverboard',
      cha: 'Masala Cha Boost',
      magnet: 'Coin Magnet',
      kite: 'Kite Glider',
    };
    this.comboToast = labelMap[type];
    this.comboToastTimer = 1.5;
    this.emitSparks(this.playerX, this.playerY + 1.3, 0, type === 'cha' ? '#fb923c' : '#38bdf8', 14);
  }

  private triggerGameOver(): void {
    this.phase = 'gameover';
    this.expression = 'shock';
    this.screenShake = 0.85;
    this.playDipjol('ahare', 2.4);
    this.emitSparks(this.playerX, this.playerY + 1.2, 0, '#ef4444', 20);

    const finalScore = Math.floor(this.score);
    this.progress.runsPlayed += 1;
    this.progress.totalTaka += this.takaRun;
    this.progress.totalHilsa += this.hilsaRun;
    if (this.distance > this.progress.longestRun) {
      this.progress.longestRun = Math.floor(this.distance);
    }
    if (finalScore > this.progress.bestScore) {
      this.progress.bestScore = finalScore;
      this.isNewBest = true;
    }
    // Award a free hoverboard every 3 runs so players always have fun power plays
    if (this.progress.hoverboards < 3 && this.progress.runsPlayed % 2 === 0) {
      this.progress.hoverboards = Math.min(5, this.progress.hoverboards + 1);
    }
    saveProgress(this.progress);
    this.emitHud(true);
  }

  private tick = (now?: number): void => {
    if (this.disposed) return;
    const ts = typeof now === 'number' ? now : performance.now();
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (!this.contextLost) {
      if (this.phase === 'playing') {
        this.updatePlaying(dt);
      } else {
        this.updateIdle(dt);
      }
      this.updateCameraAndLighting(dt);
      this.updateParticles(dt);
      this.renderer.render(this.scene, this.camera);
    }

    if (ts - this.lastHudEmit > 85) {
      this.emitHud(false);
    }

    this.scheduleNextFrame();
  };

  private updateIdle(dt: number): void {
    this.idleTime += dt;
    if (this.captionTimer > 0) {
      this.captionTimer -= dt;
      if (this.captionTimer <= 0) this.captionText = null;
    }
    const b = this.runner.body;
    // Gentle lively bounce facing the showcase camera
    b.position.y = Math.abs(Math.sin(this.idleTime * 4.2)) * 0.08;
    b.rotation.set(0, Math.sin(this.idleTime * 0.9) * 0.14, 0);
    this.runner.headGroup.rotation.y = Math.sin(this.idleTime * 1.1) * 0.12;
    this.runner.headGroup.rotation.x = Math.sin(this.idleTime * 2.0) * 0.04;
    this.runner.leftLeg.rotation.x = Math.sin(this.idleTime * 4.2) * 0.25;
    this.runner.rightLeg.rotation.x = -Math.sin(this.idleTime * 4.2) * 0.25;
    this.runner.leftArm.rotation.x = -Math.sin(this.idleTime * 4.2) * 0.28;
    this.runner.rightArm.rotation.x = this.phase === 'title' ? -2.2 + Math.sin(this.idleTime * 6.0) * 0.25 : Math.sin(this.idleTime * 4.2) * 0.28;
    this.runner.rightArm.rotation.z = this.phase === 'title' ? 0.35 : 0;
    this.runner.hoverboard.visible = false;
    this.runner.kiteGlider.visible = false;
    this.runner.chaAura.visible = false;
    this.runner.magnetRing.visible = false;

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.2);
  }

  private updatePlaying(dt: number): void {
    this.runTime += dt;

    // Update power-up timers
    let chaActive = false;
    let magnetActive = false;
    let kiteActive = false;
    let boardActive = false;
    for (const [type, pu] of Array.from(this.activePowerUps.entries())) {
      pu.remaining -= dt;
      if (pu.remaining <= 0) {
        this.activePowerUps.delete(type);
      } else {
        if (type === 'cha') chaActive = true;
        if (type === 'magnet') magnetActive = true;
        if (type === 'kite') kiteActive = true;
        if (type === 'hoverboard') boardActive = true;
      }
    }

    // Progressive speed curve + Masala Cha boost
    const targetSpeed = Math.min(39, 20.5 + this.distance * 0.012) + (chaActive ? 11.5 : 0);
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 3.5, dt);

    const stepDist = this.speed * dt;
    this.distance += stepDist;
    this.score += stepDist * (1.2 * this.multiplier) * (chaActive ? 1.5 : 1);

    // Biome progression every BIOME_DISTANCE meters
    const targetBiomeIdx = Math.floor(this.distance / BIOME_DISTANCE) % BIOME_ORDER.length;
    if (targetBiomeIdx !== this.biomeIdx) {
      const nextBiome = BIOME_ORDER[targetBiomeIdx];
      this.applyBiomeSurface(nextBiome);
      this.biomeBanner = BIOMES[nextBiome].name;
      this.biomeBannerTimer = 2.6;
      this.multiplier = Math.min(6, this.multiplier + 1);
      this.playDipjol('aj_pothom_bar', 2.0);
      this.emitHud(true);
    }

    if (this.biomeBannerTimer > 0) {
      this.biomeBannerTimer -= dt;
      if (this.biomeBannerTimer <= 0) this.biomeBanner = null;
    }
    if (this.comboToastTimer > 0) {
      this.comboToastTimer -= dt;
      if (this.comboToastTimer <= 0) this.comboToast = null;
    }
    if (this.captionTimer > 0) {
      this.captionTimer -= dt;
      if (this.captionTimer <= 0) this.captionText = null;
    }
    if (this.expressionTimer > 0) {
      this.expressionTimer -= dt;
      if (this.expressionTimer <= 0) {
        this.expression = kiteActive ? 'glide' : chaActive ? 'boost' : 'happy';
      }
    }
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 3.0);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 2.5);

    // Scroll track & water textures seamlessly
    this.trackMat.map!.offset.y += stepDist * 0.085;
    this.waterTex.offset.y += stepDist * 0.03;

    // Horizontal lane damping + juicy body bank
    const desiredX = this.targetLane * LANE_WIDTH;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, desiredX, 16, dt);
    const lateralVel = (this.playerX - prevX) / Math.max(dt, 0.001);

    // Vertical physics (Kite Glider floats safely above trains!)
    if (kiteActive) {
      this.playerY = THREE.MathUtils.damp(this.playerY, 4.4, 7.5, dt);
      this.velY = 0;
      this.isGrounded = false;
      this.slideTimer = 0;
    } else {
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer -= dt;
        if (this.isGrounded) {
          this.executeJump();
        }
      }
      if (!this.isGrounded || this.velY > 0) {
        this.velY += GRAVITY * dt;
        this.playerY += this.velY * dt;
        if (this.playerY <= 0) {
          this.playerY = 0;
          this.velY = 0;
          this.isGrounded = true;
        }
      }
      if (this.slideTimer > 0) {
        this.slideTimer = Math.max(0, this.slideTimer - dt);
      }
    }

    // Update runner transforms & animations
    this.runner.root.position.set(this.playerX, this.playerY, 0);
    this.runner.shadowPlane.position.y = -this.playerY + 0.03;
    const shadowScale = THREE.MathUtils.clamp(1 - this.playerY * 0.12, 0.35, 1.0);
    this.runner.shadowPlane.scale.setScalar(shadowScale);

    const isSliding = this.slideTimer > 0 && this.isGrounded;
    this.runner.body.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.032, -0.32, 0.32);
    this.runner.body.rotation.y = 0;
    this.runner.body.scale.y = THREE.MathUtils.damp(this.runner.body.scale.y, isSliding ? 0.56 : 1, 18, dt);
    this.runner.body.position.y = isSliding ? -0.05 : 0;

    const stride = this.runTime * (10.5 + this.speed * 0.22);
    if (kiteActive) {
      this.runner.leftLeg.rotation.x = 0.25;
      this.runner.rightLeg.rotation.x = -0.1;
      this.runner.leftArm.rotation.x = -2.4;
      this.runner.rightArm.rotation.x = -2.4;
      this.runner.rightArm.rotation.z = 0;
    } else if (boardActive) {
      this.runner.leftLeg.rotation.x = -0.18;
      this.runner.rightLeg.rotation.x = 0.18;
      this.runner.leftArm.rotation.x = Math.sin(stride * 0.5) * 0.4;
      this.runner.rightArm.rotation.x = -Math.sin(stride * 0.5) * 0.4;
      this.runner.rightArm.rotation.z = 0;
    } else if (this.isGrounded) {
      this.runner.leftLeg.rotation.x = Math.sin(stride) * 0.85;
      this.runner.rightLeg.rotation.x = -Math.sin(stride) * 0.85;
      this.runner.leftArm.rotation.x = -Math.sin(stride) * 0.78;
      this.runner.rightArm.rotation.x = Math.sin(stride) * 0.78;
      this.runner.rightArm.rotation.z = 0;
      this.runner.body.position.y = isSliding ? -0.05 : Math.abs(Math.sin(stride)) * 0.14;
    } else {
      this.runner.leftLeg.rotation.x = 0.55;
      this.runner.rightLeg.rotation.x = -0.45;
      this.runner.leftArm.rotation.x = -1.1;
      this.runner.rightArm.rotation.x = -0.9;
      this.runner.rightArm.rotation.z = 0;
    }
    this.runner.headGroup.rotation.set(isSliding ? -0.22 : 0, Math.sin(stride * 0.25) * 0.05, 0);

    // Toggle active power-up visuals
    this.runner.hoverboard.visible = boardActive;
    if (boardActive) this.runner.hoverboard.position.y = Math.sin(this.runTime * 10) * 0.05;
    this.runner.kiteGlider.visible = kiteActive;
    if (kiteActive) this.runner.kiteGlider.rotation.z = Math.sin(this.runTime * 4) * 0.09;
    this.runner.chaAura.visible = chaActive;
    if (chaActive) this.runner.chaAura.rotation.z = this.runTime * 8;
    this.runner.magnetRing.visible = magnetActive;
    if (magnetActive) this.runner.magnetRing.rotation.z = -this.runTime * 5;

    // Move & recycle roadside scenery chunks
    for (let i = this.sceneryChunks.length - 1; i >= 0; i--) {
      const chunk = this.sceneryChunks[i];
      chunk.z += stepDist;
      chunk.group.position.z = chunk.z;
      if (chunk.z > 22) {
        this.scene.remove(chunk.group);
        this.sceneryChunks.splice(i, 1);
      }
    }
    const furthestZ = this.sceneryChunks.reduce((min, s) => Math.min(min, s.z), 0);
    if (furthestZ > -136) {
      this.spawnSceneryChunk(furthestZ - 16, this.biome);
    }

    // Spawn ahead waves
    this.nextSpawnZ += stepDist;
    while (this.nextSpawnZ > -130) {
      this.spawnWave();
    }

    // Update obstacles & check collisions
    const playerHalfW = 0.38;
    const playerHeight = isSliding ? 0.88 : 1.9;
    const playerTop = this.playerY + playerHeight;
    const playerBottom = this.playerY + 0.06;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z += stepDist + o.movingSpeed * dt;
      o.mesh.position.z = o.z;

      if (o.z > 18) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
        continue;
      }

      if (kiteActive || this.hitFlash > 0) continue;

      const xOverlap = Math.abs(this.playerX - o.x) < playerHalfW + o.width * 0.44;
      const zOverlap = Math.abs(o.z) < o.halfLen + 0.4;
      const yOverlap = playerTop > o.bottomY && playerBottom < o.height - 0.14;

      if (xOverlap && zOverlap && yOverlap) {
        if (chaActive) {
          // Masala Cha invincible smash!
          this.emitSparks(o.x, 1.3, o.z, '#fb923c', 16);
          this.scene.remove(o.mesh);
          this.obstacles.splice(i, 1);
          this.score += 50 * this.multiplier;
          this.screenShake = 0.25;
          this.playDipjol('bangla_gali', 1.3);
          continue;
        }
        if (boardActive) {
          // Rickshaw-Art Hoverboard absorbs the hit and clears nearby hazard!
          this.activePowerUps.delete('hoverboard');
          this.hitFlash = 1.25;
          this.screenShake = 0.5;
          this.expression = 'shock';
          this.expressionTimer = 0.9;
          this.comboToast = 'Board Saved You';
          this.comboToastTimer = 1.3;
          this.playDipjol('bangla_gali', 1.8);
          this.emitSparks(this.playerX, 1.2, 0, '#fbbf24', 18);
          this.scene.remove(o.mesh);
          this.obstacles.splice(i, 1);
          continue;
        }
        this.triggerGameOver();
        return;
      }
    }

    // Update collectibles & magnet attraction
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.z += stepDist;
      c.mesh.rotation.y += dt * (c.type === 'taka' ? 3.2 : 2.6);

      if (magnetActive && c.type === 'taka' && Math.abs(c.z) < 12 && c.z > -10) {
        c.x = THREE.MathUtils.damp(c.x, this.playerX, 14, dt);
        c.y = THREE.MathUtils.damp(c.y, this.playerY + 0.1, 14, dt);
      }
      const bob = Math.sin(this.runTime * 4 + c.bobOffset) * 0.12;
      c.mesh.position.set(c.x, c.y + bob, c.z);

      if (c.z > 12) {
        this.scene.remove(c.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      const distSq = (c.x - this.playerX) ** 2 + (c.y + 0.9 - (this.playerY + 0.95)) ** 2 + c.z ** 2;
      if (distSq < (magnetActive && c.type === 'taka' ? 2.5 : 1.72)) {
        if (c.type === 'taka') {
          this.takaRun += 1;
          this.score += 12 * this.multiplier;
          this.emitSparks(c.x, c.y + 1.0, c.z, '#fde047', 6);
        } else if (c.type === 'hilsa') {
          this.hilsaRun += 1;
          this.score += 120 * this.multiplier;
          this.expression = 'happy';
          this.expressionTimer = 0.85;
          this.comboToast = 'Hilsa Bonus +120';
          this.comboToastTimer = 1.2;
          this.playDipjol('hisab_bujhona', 1.85);
          this.emitSparks(c.x, c.y + 1.1, c.z, '#38bdf8', 14);
        } else if (c.type === 'powerup' && c.powerUpType) {
          this.grantPowerUp(c.powerUpType, c.powerUpType === 'kite' ? 7.5 : c.powerUpType === 'cha' ? 6.5 : 10);
        }
        this.scene.remove(c.mesh);
        this.collectibles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.sparks.splice(i, 1);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }

  private updateCameraAndLighting(dt: number): void {
    const cfg = BIOMES[this.biome];

    // Smooth atmospheric fog & light color transitions across biomes
    _tmpColorA.set(this.fog.color.getHex());
    _tmpColorB.set(cfg.fogColor);
    this.fog.color.lerp(_tmpColorB, Math.min(1, dt * 1.8));
    this.fog.near = THREE.MathUtils.damp(this.fog.near, cfg.fogNear, 2, dt);
    this.fog.far = THREE.MathUtils.damp(this.fog.far, cfg.fogFar, 2, dt);

    _tmpColorB.set(cfg.hemiSky);
    this.hemiLight.color.lerp(_tmpColorB, Math.min(1, dt * 1.8));
    _tmpColorB.set(cfg.hemiGround);
    this.hemiLight.groundColor.lerp(_tmpColorB, Math.min(1, dt * 1.8));
    this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, cfg.sunIntensity, 2, dt);

    const chaActive = this.activePowerUps.has('cha');
    const kiteActive = this.activePowerUps.has('kite');

    if (this.phase === 'title') {
      // Hero front-3/4 portrait showcase looking straight at the player's face on the sunlit track!
      this.sunLight.position.set(10, 16, -18);
      this.rimLight.position.set(-10, 10, 14);
      _targetCamPos.set(1.25 + Math.sin(this.idleTime * 0.4) * 0.2, 2.08, -4.35);
      _targetLookAt.set(0.0, 1.52, 0.2);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 48, 5, dt);
    } else if (this.phase === 'avatar') {
      // Crisp close-up front portrait studio view
      this.sunLight.position.set(6, 12, -16);
      this.rimLight.position.set(-8, 8, 12);
      _targetCamPos.set(0.0, 1.94, -2.55);
      _targetLookAt.set(0.0, 1.68, 0.0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 38, 7, dt);
    } else if (this.phase === 'gameover') {
      _targetCamPos.set(this.playerX + 3.2, this.playerY + 4.2, 7.6);
      _targetLookAt.set(this.playerX, this.playerY + 1.2, -3.0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 4, dt);
    } else {
      // Dynamic Subway Surfer chase cam behind runner
      this.sunLight.position.set(14, 24, 10);
      this.rimLight.position.set(-10, 10, -18);
      const camY = kiteActive ? 8.8 : 5.2 + this.playerY * 0.42;
      const camZ = kiteActive ? 9.8 : 8.2;
      _targetCamPos.set(this.playerX * 0.62, camY, camZ);
      _targetLookAt.set(this.playerX * 0.42, 1.6 + this.playerY * 0.45, -14);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, chaActive ? 68 : kiteActive ? 62 : 58, 5, dt);
    }

    this.camera.updateProjectionMatrix();
    this.camera.position.lerp(_targetCamPos, Math.min(1, dt * 6.5));
    if (this.screenShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake * 0.5;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.5;
    }
    _currentLookAt.lerp(_targetLookAt, Math.min(1, dt * 8.0));
    this.camera.lookAt(_currentLookAt);
  }

  private emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 80) return;
    this.lastHudEmit = now;

    this.onHudUpdate({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: this.progress.bestScore,
      distance: Math.floor(this.distance),
      takaRun: this.takaRun,
      totalTaka: this.progress.totalTaka + (this.phase === 'playing' || this.phase === 'paused' ? this.takaRun : 0),
      hilsaRun: this.hilsaRun,
      multiplier: this.multiplier,
      speedKmh: Math.round(this.speed * 2.15),
      biome: this.biome,
      biomeName: BIOMES[this.biome].name,
      biomeProgress: (this.distance % BIOME_DISTANCE) / BIOME_DISTANCE,
      biomeBanner: this.biomeBanner,
      activePowerUps: Array.from(this.activePowerUps.values()).map((p) => ({ ...p })),
      hoverboardsReady: this.progress.hoverboards,
      expression: this.expression,
      comboToast: this.comboToast,
      captionText: this.captionText,
      captionTone: this.captionTone,
      isNewBest: this.isNewBest,
      muted: this.audio.isMuted(),
      audioMode: this.audio.getMode(),
      webglError: this.webglError,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }
    this.audio.dispose();
    this.assets?.dispose();
    Object.values(this.trackTextures).forEach((t) => t.dispose());
    Object.values(this.skyTextures).forEach((t) => t.dispose());
    this.waterTex?.dispose();
    this.sparkGeo.dispose();
    this.renderer?.dispose();
  }
}
