import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  EffectComposer,
} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

interface ThreeRealmProps {
  onExit: () => void;
}

const GAME_DURATION_S = 45;
const COLLECT_RADIUS = 2.2;
const AVOID_RADIUS = 2.6;
const PLAYER_SPEED = 14;
const ENEMY_SPEED_BASE = 6;
const ENEMY_SPEED_MAX = 14;

export function ThreeRealm({ onExit }: ThreeRealmProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_S);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const [combo, setCombo] = useState(0);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const playerRef = useRef<THREE.Object3D | null>(null);
  const collectiblesRef = useRef<THREE.Mesh[]>([]);
  const enemiesRef = useRef<THREE.Mesh[]>([]);
  const platformsRef = useRef<THREE.Mesh[]>([]);
  const lightsRef = useRef<THREE.Light[]>([]);
  const rafRef = useRef<number>(0);
  const clockRef = useRef(new THREE.Clock());
  const lastSpawnRef = useRef(0);
  const spawnIntervalRef = useRef(1.2);
  const speedMultiplierRef = useRef(1);
  const gameStartTimeRef = useRef(0);

  const initThree = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05050a);
    scene.fog = new THREE.FogExp2(0x05050a, 0.035);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );
    camera.position.set(0, 12, 18);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Post-processing: RTX-level bloom + output
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.2, // strength
      0.4, // radius
      0.85 // threshold
    );
    const outputPass = new OutputPass();

    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composerRef.current = composer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 8;
    controls.maxDistance = 40;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    controlsRef.current = controls;

    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x404060, 0.35);
    scene.add(ambientLight);
    lightsRef.current.push(ambientLight);

    // Main directional light (sun-like, casts shadows)
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.camera.left = -15;
    dirLight.shadow.camera.right = 15;
    dirLight.shadow.camera.top = 15;
    dirLight.shadow.camera.bottom = -15;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    lightsRef.current.push(dirLight);

    // Neon blue fill light
    const blueLight = new THREE.PointLight(0x38bdf8, 2, 30);
    blueLight.position.set(-8, 6, -8);
    blueLight.castShadow = true;
    scene.add(blueLight);
    lightsRef.current.push(blueLight);

    // Neon pink rim light
    const pinkLight = new THREE.PointLight(0xf472b6, 2, 30);
    pinkLight.position.set(8, 4, 8);
    pinkLight.castShadow = true;
    scene.add(pinkLight);
    lightsRef.current.push(pinkLight);

    // Neon purple accent light
    const purpleLight = new THREE.PointLight(0xa78bfa, 1.5, 25);
    purpleLight.position.set(0, 10, -12);
    scene.add(purpleLight);
    lightsRef.current.push(purpleLight);

    // Grid floor (cyber realm)
    const gridHelper = new THREE.GridHelper(60, 60, 0x1e293b, 0x334155);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // Floating platforms
    const platformGeo = new THREE.BoxGeometry(6, 0.4, 6);
    const platformMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x1e293b,
      emissiveIntensity: 0.5,
      roughness: 0.4,
      metalness: 0.6,
    });

    const platformPositions = [
      { x: -10, y: 0, z: -10 },
      { x: 10, y: 0, z: -10 },
      { x: -10, y: 0, z: 10 },
      { x: 10, y: 0, z: 10 },
      { x: 0, y: 0, z: 0 },
      { x: -14, y: 0, z: 0 },
      { x: 14, y: 0, z: 0 },
    ];

    platformPositions.forEach((pos) => {
      const platform = new THREE.Mesh(platformGeo, platformMat);
      platform.position.set(pos.x, pos.y, pos.z);
      platform.castShadow = true;
      platform.receiveShadow = true;
      scene.add(platform);
      platformsRef.current.push(platform);
    });

    // Center neon pillar (dab rig style)
    const pillarGeo = new THREE.CylinderGeometry(0.6, 0.6, 12, 16);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d17,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.2,
      roughness: 0.2,
      metalness: 0.8,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(0, 6, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);

    // Player: glowing orb
    const playerGeo = new THREE.SphereGeometry(0.9, 32, 32);
    const playerMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 2,
      roughness: 0.1,
      metalness: 0.9,
    });
    const player = new THREE.Mesh(playerGeo, playerMat);
    player.position.set(0, 1.5, 0);
    player.castShadow = true;
    scene.add(player);
    playerRef.current = player;

    // Player inner glow
    const innerGeo = new THREE.SphereGeometry(0.5, 24, 24);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    player.add(inner);

    // Resize handler
    const onResize = () => {
      if (!container || !camera || !renderer || !composer) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      composer.setSize(width, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const renderer = rendererRef.current;
      const composer = composerRef.current;
      if (renderer) {
        renderer.dispose();
        const container = containerRef.current;
        if (container && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
      if (composer) composer.dispose();
    };
  }, []);

  // Initialize Three.js
  useEffect(() => {
    const cleanup = initThree();
    return cleanup;
  }, [initThree]);

  // Start game
  const startGame = useCallback(() => {
    setScore(0);
    setLives(3);
    setTimeLeft(GAME_DURATION_S);
    setCombo(0);
    setStatus('playing');
    gameStartTimeRef.current = performance.now();
    speedMultiplierRef.current = 1;
    lastSpawnRef.current = 0;
    spawnIntervalRef.current = 1.2;

    // Clear existing collectibles and enemies
    const scene = sceneRef.current;
    if (!scene) return;
    [...collectiblesRef.current, ...enemiesRef.current].forEach((m) => {
      scene.remove(m);
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material.dispose();
      }
    });
    collectiblesRef.current = [];
    enemiesRef.current = [];

    if (playerRef.current) {
      playerRef.current.position.set(0, 1.5, 0);
    }
  }, []);

  // Game loop
  useEffect(() => {
    if (status !== 'playing') return;

    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const composer = composerRef.current;
    const player = playerRef.current;
    const controls = controlsRef.current;
    if (!scene || !camera || !renderer || !composer || !player || !controls) return;

    const clock = clockRef.current;

    // Input state
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.key] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.key] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Touch / pointer controls for mobile
    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      const move = new THREE.Vector3(
        (dx / window.innerWidth) * PLAYER_SPEED * 0.016,
        0,
        (dy / window.innerHeight) * PLAYER_SPEED * 0.016
      );
      player.position.add(move);
      player.position.x = Math.max(-16, Math.min(16, player.position.x));
      player.position.z = Math.max(-16, Math.min(16, player.position.z));
      player.position.y = 1.5;
    };
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    const spawnCollectible = () => {
      const geo = new THREE.IcosahedronGeometry(0.7, 2);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xfacc15,
        emissiveIntensity: 2,
        roughness: 0.1,
        metalness: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        -14 + Math.random() * 28,
        1.5,
        -14 + Math.random() * 28
      );
      mesh.castShadow = true;
      const bobOffset = Math.random() * Math.PI * 2;
      (mesh as any).userData = { bobOffset, type: 'collectible' };
      scene.add(mesh);
      collectiblesRef.current.push(mesh);
    };

    const spawnEnemy = () => {
      const geo = new THREE.IcosahedronGeometry(0.9, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xff4b5c,
        emissive: 0xff4b5c,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.8,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const side = Math.random() < 0.5 ? -1 : 1;
      mesh.position.set(
        side * (14 + Math.random() * 4),
        1.5,
        -14 + Math.random() * 28
      );
      mesh.castShadow = true;
      const dir = new THREE.Vector3(-side, 0, 0).normalize();
      (mesh as any).userData = { dir, type: 'enemy' };
      scene.add(mesh);
      enemiesRef.current.push(mesh);
    };

    const checkCollisions = () => {
      const playerPos = player.position;
      // Collectibles
      const nextCollectibles: THREE.Mesh[] = [];
      for (const c of collectiblesRef.current) {
        const d = playerPos.distanceTo(c.position);
        if (d < COLLECT_RADIUS) {
          scene.remove(c);
          c.geometry.dispose();
          (c.material as THREE.Material).dispose();
          setScore((s) => s + 10);
          setCombo((c) => c + 1);
          speedMultiplierRef.current = Math.min(1.8, speedMultiplierRef.current + 0.02);
        } else {
          nextCollectibles.push(c);
        }
      }
      collectiblesRef.current = nextCollectibles;

      // Enemies
      const nextEnemies: THREE.Mesh[] = [];
      for (const e of enemiesRef.current) {
        const d = playerPos.distanceTo(e.position);
        if (d < AVOID_RADIUS) {
          scene.remove(e);
          e.geometry.dispose();
          (e.material as THREE.Material).dispose();
          setLives((l) => {
            const nl = l - 1;
            setCombo(0);
            speedMultiplierRef.current = 1;
            if (nl <= 0) {
              setStatus('over');
              return 0;
            }
            return nl;
          });
        } else {
          nextEnemies.push(e);
        }
      }
      enemiesRef.current = nextEnemies;
    };

    const tick = () => {
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Spawn timers
      lastSpawnRef.current += delta;
      if (lastSpawnRef.current > spawnIntervalRef.current) {
        lastSpawnRef.current = 0;
        spawnIntervalRef.current = Math.max(0.5, 1.2 - speedMultiplierRef.current * 0.15);
        if (Math.random() < 0.6) spawnCollectible();
        spawnEnemy();
      }

      // Keyboard movement
      if (player) {
        const move = new THREE.Vector3(0, 0, 0);
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) move.x -= 1;
        if (keys['ArrowRight'] || keys['d'] || keys['D']) move.x += 1;
        if (keys['ArrowUp'] || keys['w'] || keys['W']) move.z -= 1;
        if (keys['ArrowDown'] || keys['s'] || keys['S']) move.z += 1;
        if (move.length() > 0) {
          move.normalize().multiplyScalar(PLAYER_SPEED * delta * speedMultiplierRef.current);
          player.position.add(move);
          player.position.x = Math.max(-16, Math.min(16, player.position.x));
          player.position.z = Math.max(-16, Math.min(16, player.position.z));
          player.position.y = 1.5 + Math.sin(elapsed * 4) * 0.15;
        }

        // Bobbing animation
        player.position.y = 1.5 + Math.sin(elapsed * 5) * 0.12;
        player.rotation.y += 0.04;
        player.rotation.x += 0.02;
      }

      // Animate collectibles (bob + spin)
      for (const c of collectiblesRef.current) {
        const ud = (c as any).userData;
        c.position.y = 1.5 + Math.sin(elapsed * 3 + ud.bobOffset) * 0.4;
        c.rotation.y += 0.03;
        c.rotation.x += 0.02;
      }

      // Move enemies toward center
      for (const e of enemiesRef.current) {
        const ud = (e as any).userData;
        e.position.add(ud.dir.multiplyScalar(new THREE.Vector3().copy(ud.dir).multiplyScalar(ENEMY_SPEED_BASE * delta * speedMultiplierRef.current)));
        e.rotation.y += 0.05;
        e.rotation.x += 0.03;
        // Keep in bounds
        if (Math.abs(e.position.x) > 18) ud.dir.x *= -1;
        if (Math.abs(e.position.z) > 18) ud.dir.z *= -1;
      }

      // Animate platforms (gentle float)
      for (const p of platformsRef.current) {
        p.position.y = Math.sin(elapsed * 0.8) * 0.3;
        p.rotation.z = Math.sin(elapsed * 0.5) * 0.05;
      }

      // Rotate pillar
      const pillar = scene.children.find(
        (c) => c instanceof THREE.Mesh && (c.geometry as any).type === 'CylinderGeometry'
      );
      if (pillar) {
        pillar.rotation.y += 0.015;
      }

      // Animate lights
      for (const light of lightsRef.current) {
        if (light instanceof THREE.PointLight) {
          light.intensity = 1.5 + Math.sin(elapsed * 2) * 0.5;
        }
      }

      checkCollisions();

      controls.update();
      composer.render();
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [status, startGame]);

  // Timer
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setStatus('over');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Cleanup game objects when status changes
  useEffect(() => {
    if (status === 'playing') return;
    const scene = sceneRef.current;
    if (!scene) return;
    [...collectiblesRef.current, ...enemiesRef.current].forEach((m) => {
      scene.remove(m);
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material.dispose();
      }
    });
    collectiblesRef.current = [];
    enemiesRef.current = [];
  }, [status]);

  // Build UI overlay
  const buildUI = () => {
    if (status === 'ready') {
      return (
        <div className="realm-3d-overlay realm-3d-ready">
          <div className="realm-3d-card">
            <div className="realm-3d-badge">RTX 3D Realm</div>
            <h1 className="realm-3d-title">Dab Rig Realm 3D</h1>
            <p className="realm-3d-sub">
              Collect golden orbs • Avoid red void shards • Survive 45 seconds
            </p>
            <div className="realm-3d-controls">
              <span>WASD / Arrows to move</span>
              <span>• Drag to look around</span>
              <span>• Touch to move (mobile)</span>
            </div>
            <button
              type="button"
              className="realm-3d-start-btn"
              onClick={startGame}
            >
              Enter Realm
            </button>
            <button
              type="button"
              className="realm-3d-exit-btn"
              onClick={onExit}
            >
              Back to Hub
            </button>
          </div>
        </div>
      );
    }

    if (status === 'over') {
      return (
        <div className="realm-3d-overlay realm-3d-over">
          <div className="realm-3d-card">
            <h1 className="realm-3d-title realm-3d-title-over">Realm Over</h1>
            <div className="realm-3d-score">Final Score: {score}</div>
            <div className="realm-3d-combo">Max Combo: {combo}x</div>
            <div className="realm-3d-actions">
              <button type="button" className="realm-3d-start-btn" onClick={startGame}>
                Try Again
              </button>
              <button type="button" className="realm-3d-exit-btn" onClick={onExit}>
                Back to Hub
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Playing HUD
    return (
      <div className="realm-3d-overlay realm-3d-hud">
        <div className="realm-3d-hud-left">
          <div className="realm-3d-stat">
            <span className="realm-3d-stat-label">SCORE</span>
            <span className="realm-3d-stat-value">{score}</span>
          </div>
          <div className="realm-3d-stat realm-3d-stat-combo">
            <span className="realm-3d-stat-label">COMBO</span>
            <span className="realm-3d-stat-value">{combo}x</span>
          </div>
        </div>
        <div className="realm-3d-hud-right">
          <div className="realm-3d-stat realm-3d-stat-time">
            <span className="realm-3d-stat-label">TIME</span>
            <span className="realm-3d-stat-value">{timeLeft}s</span>
          </div>
          <div className="realm-3d-stat realm-3d-stat-lives">
            <span className="realm-3d-stat-label">LIVES</span>
            <span className="realm-3d-stat-value">{'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="realm-3d-container">
      <div ref={containerRef} className="realm-3d-canvas" />
      {buildUI()}
      <button
        type="button"
        className="realm-3d-exit-float"
        onClick={onExit}
        aria-label="Exit 3D Realm"
      >
        ✕
      </button>
    </div>
  );
}
