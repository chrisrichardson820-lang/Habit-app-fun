/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { April20Overlay } from './components/April20Overlay';
import {
  CamPhoneButton,
  CamRecordingOverlay,
  getHitsCapacityForSize,
  getOilState,
} from './components/CamRecordingOverlay';
import { DeviceDrawer } from './components/DeviceDrawer';
import { EggAndGuy } from './components/EggAndGuy';
import { FadedTripOverlay, type TripOutcome } from './components/FadedTripOverlay';
import {
  CLOSED_EYE_GUY_SRC,
  GEEKED_AFTERGLOW_MS,
  GeekedAfterglow,
} from './components/GeekedAfterglow';
import { ModeToggle, type VisualMode } from './components/ModeToggle';
import { NixieClock } from './components/NixieClock';
import { PackagingOverlay } from './components/PackagingOverlay';
import { RealmPage } from './components/RealmPage';
import { SpriteModal } from './components/SpriteModal';
import { SvgOilWindow } from './components/SvgOilWindow';
import { TgifPopup } from './components/TgifPopup';
import { VapeMemoryCounter } from './components/VapeMemoryCounter';
import {
  BASE_DEVICES,
  type DeviceItem,
  getCategoryForBrand,
  getFallbackArtwork,
  getRealQueryForDevice,
} from './data/devices';
import {
  DEFAULT_SPRITE_ID,
  GIGA_SPRITE_SRC,
  getSpriteById,
  getSpriteSheetStyle,
  matchSpriteForVape,
  SPRITES,
  type SpriteDef,
} from './data/sprites';
import { useBrandImages } from './hooks/useBrandImages';
import { useCutoutImage } from './hooks/useCutoutImage';
import { getCutoutImage } from './utils/cutout';
import { playGeekedVoice, playGyroSpinUp, playGyroTick } from './utils/geekedAudio';
import { detectOilWindow, type OilWindowBox } from './utils/oilWindow';
import { drawCachedCloud } from './utils/smokeSprites';

interface HabitState {
  day: string;
  n: number;
  done: Record<string, boolean>;
}

interface VapeSelection {
  b: string;
  z: string;
  cat?: string;
  mode?: 'brand' | 'device';
  photoIdx?: number;
}

interface SpriteState {
  unlocked: string[];
  active: string;
}

const SMOKE_TINTS = ['#fff1cf', '#8ff0f0', '#ff8fc7', '#c8ff4d', '#b79bff'];
const RAINBOW_SMOKE_TINTS = [
  '#ff4d6d',
  '#ff9a1f',
  '#fde047',
  '#4ade80',
  '#38bdf8',
  '#818cf8',
  '#e879f9',
];
const GEEKED_SPIN_MS = 1150;
const GEEKED_TICK_MS = 400;
const GEEKED_CLIP_FALLBACK_MS = 10_600;
const GEEKED_CLIP_SRC = '/assets/aistudio/Sofago_4117f8d6.mp4';
const APRIL20_IDLE_MS = 67_000;
const TGIF_IDLE_MS = 20_000;
const ROSIN_STICK_SRC = '/assets/aistudio/images__5__d02d2949.jpg';
const DAB_RIG_SRC = '/assets/realm/dab-rig.png';
const PASTEL_SKY_SRC =
  '/assets/aistudio/hand-painted-watercolor-sky-cloud-background-with-pastel-colored_41066-3403_08489589.png';

type GyroPhase = 'idle' | 'spinning' | 'locking' | 'playing' | 'afterglow';

function shouldTriggerFadedTrip(newHitCount: number): boolean {
  if (newHitCount < 2) return false;
  if (newHitCount === 2) return Math.random() < 0.5;
  if (newHitCount < 10) return Math.random() < 1 / 3;
  return true;
}

function loadHabitState(): HabitState {
  return { day: new Date().toDateString(), n: 0, done: {} };
}

function loadVapeHistory(): Record<string, number> {
  try {
    const raw = localStorage.getItem('creepHistory');
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        const clean: Record<string, number> = {};
        for (const [key, val] of Object.entries(parsed)) {
          if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
            clean[key] = Math.floor(val);
          }
        }
        return clean;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function loadVapeSelection(): VapeSelection {
  const fallback: VapeSelection = {
    b: 'My diffuser',
    z: '1g',
    cat: 'Doctor / other',
    mode: 'device',
    photoIdx: 0,
  };
  try {
    const raw = localStorage.getItem('creepVape');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VapeSelection>;
      if (parsed && typeof parsed.b === 'string' && typeof parsed.z === 'string') {
        return {
          b: parsed.b,
          z: parsed.z,
          cat: typeof parsed.cat === 'string' ? parsed.cat : getCategoryForBrand(parsed.b),
          mode: parsed.mode === 'brand' || parsed.mode === 'device' ? parsed.mode : 'device',
          photoIdx: typeof parsed.photoIdx === 'number' ? parsed.photoIdx : 0,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function loadCustomPhoto(): string | null {
  try {
    return localStorage.getItem('creepPic');
  } catch {
    return null;
  }
}

function loadPickedDeviceId(): string {
  try {
    return localStorage.getItem('creepPick') || 'mine';
  } catch {
    return 'mine';
  }
}

function loadVisualMode(): VisualMode {
  try {
    return localStorage.getItem('creepMode') === 'realistic' ? 'realistic' : 'toon';
  } catch {
    return 'toon';
  }
}

function loadLiquidHitsUsed(): number {
  try {
    const raw = localStorage.getItem('creepLiquidUsed');
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function loadSpriteState(): SpriteState {
  const validIds = new Set(SPRITES.map((s) => s.id));
  try {
    const raw = localStorage.getItem('creepSprites');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SpriteState>;
      const unlockedList = Array.isArray(parsed.unlocked)
        ? parsed.unlocked.filter((id): id is string => typeof id === 'string' && validIds.has(id))
        : [];
      const unlockedSet = new Set([DEFAULT_SPRITE_ID, ...unlockedList]);
      const active =
        typeof parsed.active === 'string' && unlockedSet.has(parsed.active)
          ? parsed.active
          : DEFAULT_SPRITE_ID;
      return { unlocked: Array.from(unlockedSet), active };
    }
  } catch {
    // ignore storage errors
  }
  return { unlocked: [DEFAULT_SPRITE_ID], active: DEFAULT_SPRITE_ID };
}

function positionElement(
  el: SVGSVGElement | null,
  point: { x: number; y: number },
  scale = 1
) {
  if (!el) return;
  el.style.transform = `translate(${point.x - 65}px,${point.y - 85}px) scale(${scale})`;
}

export default function App() {
  const [habitState, setHabitState] = useState<HabitState>(loadHabitState);
  const [vapeHistory, setVapeHistory] = useState<Record<string, number>>(loadVapeHistory);
  const [vapeSelection, setVapeSelection] = useState<VapeSelection>(loadVapeSelection);
  const [customPhoto, setCustomPhoto] = useState<string | null>(loadCustomPhoto);
  const [pickedId, setPickedId] = useState<string>(loadPickedDeviceId);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [busy, setBusy] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [showEgg, setShowEgg] = useState(false);
  const [cracked, setCracked] = useState(false);
  const [showGuy, setShowGuy] = useState(false);
  const [showGuyVape, setShowGuyVape] = useState(false);
  const [showGuySecondVape, setShowGuySecondVape] = useState(false);
  const [vapeGone, setVapeGone] = useState(false);
  const [showPackaging, setShowPackaging] = useState(true);
  const [packagingDropping, setPackagingDropping] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [showApril20, setShowApril20] = useState(false);
  const [showTgif, setShowTgif] = useState(false);
  const [tgifPos, setTgifPos] = useState({ xPct: 50, yPct: 48, rotate: -6 });
  const [realmOpen, setRealmOpen] = useState(false);
  const [tripActive, setTripActive] = useState(false);
  const [tripOutcome, setTripOutcome] = useState<TripOutcome>('good');
  const [visualMode, setVisualMode] = useState<VisualMode>(loadVisualMode);
  const [spriteState, setSpriteState] = useState<SpriteState>(loadSpriteState);
  const [spriteModalOpen, setSpriteModalOpen] = useState(false);
  const [unlockToast, setUnlockToast] = useState<SpriteDef | null>(null);
  const [blinkerBoostActive, setBlinkerBoostActive] = useState(false);
  const [geekedSeq, setGeekedSeq] = useState(0);
  const [gyroPhase, setGyroPhase] = useState<GyroPhase>('idle');
  const [geekedVideoMuted, setGeekedVideoMuted] = useState(false);
  const [camOpen, setCamOpen] = useState(false);
  const [liquidHitsUsed, setLiquidHitsUsed] = useState<number>(loadLiquidHitsUsed);
  const [activeOilWindow, setActiveOilWindow] = useState<OilWindowBox | null>(null);
  const [topOilWindow, setTopOilWindow] = useState<OilWindowBox | null>(null);

  const eggRef = useRef<SVGSVGElement | null>(null);
  const guyRef = useRef<SVGSVGElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const smokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const geekedSmokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const geekedVideoRef = useRef<HTMLVideoElement | null>(null);
  const rafIdsRef = useRef<Set<number>>(new Set());
  const busyRef = useRef(false);
  const shakingRef = useRef(false);
  const hitCancelTokenRef = useRef(0);
  const lastHitClickRef = useRef(0);
  const tripTriggeredRef = useRef(false);
  const gyroTimersRef = useRef<number[]>([]);
  const gyroPhaseRef = useRef<GyroPhase>('idle');
  gyroPhaseRef.current = gyroPhase;

  const selectionMode = vapeSelection.mode ?? 'device';
  const activeCategory = vapeSelection.cat || getCategoryForBrand(vapeSelection.b);
  const activePhotoIdx = vapeSelection.photoIdx ?? 0;

  const devices: DeviceItem[] = useMemo(() => {
    if (!customPhoto) return BASE_DEVICES;
    return [
      { id: 'own', label: 'My photo', src: customPhoto, group: 'Mine' },
      ...BASE_DEVICES,
    ];
  }, [customPhoto]);

  const activeDevice = useMemo(
    () => devices.find((d) => d.id === pickedId) ?? devices[0],
    [devices, pickedId]
  );

  const realDeviceQuery =
    visualMode === 'realistic' && selectionMode === 'device'
      ? getRealQueryForDevice(activeDevice.id)
      : null;

  const fetchBrandName =
    selectionMode === 'brand'
      ? vapeSelection.b
      : realDeviceQuery?.brand ?? vapeSelection.b;
  const fetchCategoryName =
    selectionMode === 'brand'
      ? activeCategory
      : realDeviceQuery?.category ?? activeCategory;
  const shouldFetchReal =
    visualMode === 'realistic' && (selectionMode === 'brand' || Boolean(realDeviceQuery));

  const {
    status: activeBrandStatus,
    images: activeBrandImages,
    refresh: refreshActivePhoto,
  } = useBrandImages(fetchBrandName, fetchCategoryName, shouldFetchReal);

  const safePhotoIdx =
    activeBrandImages.length > 0 ? activePhotoIdx % activeBrandImages.length : 0;

  const activeImageSrc = useMemo(() => {
    if (selectionMode === 'brand') {
      if (visualMode === 'realistic') {
        const candidate = activeBrandImages[safePhotoIdx];
        if (candidate?.url) return candidate.url;
      }
      return getFallbackArtwork(vapeSelection.b, activeCategory);
    }
    if (visualMode === 'realistic' && realDeviceQuery) {
      const candidate = activeBrandImages[safePhotoIdx];
      if (candidate?.url) return candidate.url;
    }
    return activeDevice.src;
  }, [
    activeBrandImages,
    activeCategory,
    activeDevice.src,
    realDeviceQuery,
    safePhotoIdx,
    selectionMode,
    vapeSelection.b,
    visualMode,
  ]);

  const { src: cutoutSrc } = useCutoutImage(activeImageSrc);
  const renderedVapeSrc =
    cutoutSrc || (activeImageSrc.startsWith('data:image/svg+xml') ? activeImageSrc : '');

  const { src: dabRigCutout } = useCutoutImage(DAB_RIG_SRC);
  const renderedDabRigSrc = dabRigCutout || DAB_RIG_SRC;

  // Track the vape/brand with the highest total hits so the guy has a 1-in-4 chance to grab its real version too
  const topHistoryEntry = useMemo(() => {
    let bestKey: string | null = null;
    let bestCount = 0;
    for (const [key, count] of Object.entries(vapeHistory)) {
      if (count > bestCount) {
        bestCount = count;
        bestKey = key;
      }
    }
    if (!bestKey || bestCount <= 0) return null;
    if (bestKey.startsWith('device:')) {
      const id = bestKey.slice('device:'.length);
      const dev = devices.find((d) => d.id === id);
      if (dev) {
        const rq = getRealQueryForDevice(dev.id);
        return {
          key: bestKey,
          label: dev.label,
          fetchBrand: rq?.brand ?? dev.label,
          fetchCategory: rq?.category ?? dev.group,
          shouldFetchReal: Boolean(rq),
          fallbackSrc: dev.src,
        };
      }
    }
    if (bestKey.startsWith('brand:')) {
      const brandName = bestKey.slice('brand:'.length);
      const cat = getCategoryForBrand(brandName);
      return {
        key: bestKey,
        label: brandName,
        fetchBrand: brandName,
        fetchCategory: cat,
        shouldFetchReal: true,
        fallbackSrc: getFallbackArtwork(brandName, cat),
      };
    }
    return null;
  }, [devices, vapeHistory]);

  const { images: topBrandImages } = useBrandImages(
    topHistoryEntry?.fetchBrand ?? '',
    topHistoryEntry?.fetchCategory ?? '',
    visualMode === 'realistic' && Boolean(topHistoryEntry?.shouldFetchReal)
  );

  const topRealRawSrc = useMemo(() => {
    if (!topHistoryEntry) return '';
    if (
      visualMode === 'realistic' &&
      topHistoryEntry.shouldFetchReal &&
      topBrandImages[0]?.url
    ) {
      return topBrandImages[0].url;
    }
    return topHistoryEntry.fallbackSrc;
  }, [topBrandImages, topHistoryEntry, visualMode]);

  const { src: topCutoutSrc } = useCutoutImage(topRealRawSrc);
  const renderedTopVapeSrc =
    topCutoutSrc || (topRealRawSrc.startsWith('data:image/svg+xml') ? topRealRawSrc : '');

  useEffect(() => {
    try {
      localStorage.setItem('creep', JSON.stringify(habitState));
    } catch {
      // ignore storage errors
    }
  }, [habitState]);

  useEffect(() => {
    try {
      localStorage.setItem('creepHistory', JSON.stringify(vapeHistory));
    } catch {
      // ignore storage errors
    }
  }, [vapeHistory]);

  useEffect(() => {
    try {
      localStorage.setItem('creepVape', JSON.stringify(vapeSelection));
    } catch {
      // ignore storage errors
    }
  }, [vapeSelection]);

  useEffect(() => {
    try {
      localStorage.setItem('creepPick', activeDevice.id);
    } catch {
      // ignore storage errors
    }
  }, [activeDevice.id]);

  useEffect(() => {
    document.documentElement.dataset.mode = visualMode;
    try {
      localStorage.setItem('creepMode', visualMode);
    } catch {
      // ignore storage errors
    }
  }, [visualMode]);

  useEffect(() => {
    try {
      localStorage.setItem('creepSprites', JSON.stringify(spriteState));
    } catch {
      // ignore storage errors
    }
  }, [spriteState]);

  useEffect(() => {
    try {
      localStorage.setItem('creepLiquidUsed', String(liquidHitsUsed));
    } catch {
      // ignore storage errors
    }
  }, [liquidHitsUsed]);

  useEffect(() => {
    if (!unlockToast) return;
    const id = window.setTimeout(() => setUnlockToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [unlockToast]);

  // Mark body while Geeked runs so CSS pauses ambient background animations for smooth FPS
  useEffect(() => {
    const active = gyroPhase !== 'idle';
    document.body.classList.toggle('geeked-active', active);
    return () => {
      document.body.classList.remove('geeked-active');
    };
  }, [gyroPhase]);

  // Rainbow smoke swirls continuously throughout the 'playing' clip event
  useEffect(() => {
    if (gyroPhase !== 'playing') return;

    const canvas = geekedSmokeCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let resScale = 1;
    const syncSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      resScale = Math.min(1, 1080 / Math.max(vw, vh, 1));
      canvas.width = Math.max(1, Math.round(vw * resScale));
      canvas.height = Math.max(1, Math.round(vh * resScale));
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    const ringRect = ringRef.current?.getBoundingClientRect();
    const origin = ringRect
      ? {
          x: (ringRect.left + ringRect.width * 0.5) * resScale,
          y: (ringRect.top + ringRect.height * 0.5) * resScale,
        }
      : { x: canvas.width * 0.5, y: canvas.height * 0.82 };
    const totalClouds = 64;
    let rafId = 0;
    let t0: number | undefined;

    const frame = (t: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      if (t0 === undefined) t0 = t;
      const elapsed = t - t0;
      const sec = elapsed / 1000;
      const intro = Math.min(1, elapsed / 1150);
      const tailRemain = Math.max(0, (GEEKED_CLIP_FALLBACK_MS - elapsed) / 550);
      const alpha = Math.min(intro, Math.min(1, tailRemain)) * 0.92;

      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.46;
      const far = Math.hypot(canvas.width, canvas.height);
      const blend = Math.min(1, elapsed / 950);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = alpha;

      for (let i = 0; i < totalClouds; i++) {
        const q = Math.min(1, Math.max(0, sec * 1.65 - i / 86));
        if (!q) continue;
        const drift = Math.sin(sec * 1.5 + i * 0.7) * 24 * resScale;
        const radial = Math.sqrt(i / totalClouds) * far * 0.48 * q + drift;
        const a = i * 2.399 + sec * (i % 2 === 0 ? 0.52 : -0.44);
        const targetX = cx + Math.cos(a) * radial;
        const targetY = cy + Math.sin(a) * (radial * 0.88);
        const x = origin.x + (targetX - origin.x) * blend;
        const y = origin.y + (targetY - origin.y) * blend;

        drawCachedCloud(
          ctx,
          x,
          y,
          (20 + q * (44 + (i % 4) * 13) + Math.sin(sec * 2 + i) * 6) * resScale,
          sec * 2.1 * (i % 2 ? 1 : -1) + i * 0.4,
          RAINBOW_SMOKE_TINTS[i % RAINBOW_SMOKE_TINTS.length]
        );
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', syncSize);
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [gyroPhase, geekedSeq]);

  // Play clip cleanly when entering 'playing' phase, falling back to muted if browser autoplay requires it
  useEffect(() => {
    const vid = geekedVideoRef.current;
    if (!vid) return;
    if (gyroPhase !== 'playing') {
      vid.pause();
      vid.currentTime = 0;
      return;
    }
    vid.currentTime = 0;
    vid.volume = 0.3;
    vid.muted = geekedVideoMuted;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (!vid.muted) {
          vid.muted = true;
          setGeekedVideoMuted(true);
          void vid.play().catch(() => {});
        }
      });
    }
  }, [gyroPhase, geekedSeq, geekedVideoMuted]);

  useEffect(() => {
    const rafIds = rafIdsRef.current;
    const timers = gyroTimersRef.current;
    return () => {
      rafIds.forEach((id) => cancelAnimationFrame(id));
      rafIds.clear();
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Pre-cache transparent rosin stick cutout once counter reaches 2
  useEffect(() => {
    if (habitState.n >= 2) {
      void getCutoutImage(ROSIN_STICK_SRC);
    }
  }, [habitState.n]);

  // Trigger April 20th rosin takeover after 67s of no interaction when counter >= 2
  useEffect(() => {
    if (
      realmOpen ||
      camOpen ||
      habitState.n < 2 ||
      busy ||
      drawerOpen ||
      spriteModalOpen ||
      tripActive ||
      showApril20 ||
      showTgif ||
      gyroPhase !== 'idle'
    ) {
      return;
    }

    let timerId = window.setTimeout(() => {
      setShowApril20(true);
    }, APRIL20_IDLE_MS);

    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setShowApril20(true);
      }, APRIL20_IDLE_MS);
    };

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'wheel',
      'scroll',
    ];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true, capture: true }));

    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer, { capture: true }));
    };
  }, [
    realmOpen,
    camOpen,
    habitState.n,
    busy,
    drawerOpen,
    spriteModalOpen,
    tripActive,
    showApril20,
    showTgif,
    gyroPhase,
  ]);

  // Trigger TGIF popup randomly on screen after 20s of no clicks on the main page
  useEffect(() => {
    if (
      realmOpen ||
      camOpen ||
      busy ||
      drawerOpen ||
      spriteModalOpen ||
      tripActive ||
      showApril20 ||
      showTgif ||
      gyroPhase !== 'idle'
    ) {
      return;
    }

    const spawnTgif = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const popW = Math.min(vw * 0.36, 152);
      const popH = popW * 1.15;
      const selectors = [
        '#mb',
        '.top-mode-toggle',
        '#now',
        '.vape-memory-counter',
        '.nixie-clock',
        '.cam-phone-btn',
        '#hit',
        '.giga-sprite-btn',
        '.realm-portal-btn',
      ];
      const rects = selectors
        .map((sel) => document.querySelector(sel)?.getBoundingClientRect())
        .filter((r): r is DOMRect => Boolean(r && r.width > 0 && r.height > 0));

      const minX = popW / 2 + 12;
      const maxX = Math.max(minX + 10, vw - popW / 2 - 12);
      const minY = popH / 2 + 12;
      const maxY = Math.max(minY + 10, vh - popH / 2 - 12);

      let best = { x: minX + (maxX - minX) * 0.2, y: minY + (maxY - minY) * 0.25, worstRatio: 99 };
      for (let attempt = 0; attempt < 80; attempt++) {
        const cx = minX + Math.random() * (maxX - minX);
        const cy = minY + Math.random() * (maxY - minY);
        const left = cx - popW / 2;
        const right = cx + popW / 2;
        const top = cy - popH / 2;
        const bottom = cy + popH / 2;
        let worstRatio = 0;
        for (const r of rects) {
          const ix = Math.max(0, Math.min(right, r.right) - Math.max(left, r.left));
          const iy = Math.max(0, Math.min(bottom, r.bottom) - Math.max(top, r.top));
          const overlap = ix * iy;
          if (overlap > 0) {
            const ratio = overlap / Math.max(1, r.width * r.height);
            if (ratio > worstRatio) worstRatio = ratio;
          }
        }
        if (worstRatio < best.worstRatio) {
          best = { x: cx, y: cy, worstRatio };
        }
        if (worstRatio <= 0.42) break;
      }

      setTgifPos({
        xPct: Math.round((best.x / vw) * 1000) / 10,
        yPct: Math.round((best.y / vh) * 1000) / 10,
        rotate: Math.round((Math.random() - 0.5) * 20),
      });
      setShowTgif(true);
    };

    let timerId = window.setTimeout(spawnTgif, TGIF_IDLE_MS);

    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(spawnTgif, TGIF_IDLE_MS);
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true, capture: true }));

    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer, { capture: true }));
    };
  }, [realmOpen, camOpen, busy, drawerOpen, spriteModalOpen, tripActive, showApril20, showTgif, gyroPhase]);

  const tween = useCallback(
    (ms: number, frame: (eased: number, progress: number) => void) =>
      new Promise<void>((resolve) => {
        let t0: number | undefined;
        const step = (t: number) => {
          if (t0 === undefined) t0 = t;
          const p = Math.min(1, (t - t0) / ms);
          const eased = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
          frame(eased, p);
          if (p < 1) {
            const nextId = requestAnimationFrame(step);
            rafIdsRef.current.add(nextId);
          } else {
            resolve();
          }
        };
        const id = requestAnimationFrame(step);
        rafIdsRef.current.add(id);
      }),
    []
  );

  const runSmoke = useCallback(
    (
      origin: { x: number; y: number },
      onCovered?: () => void,
      options?: { tints?: string[]; countBonus?: number; durationMs?: number }
    ) => {
      const canvas = smokeCanvasRef.current;
      if (!canvas) return Promise.resolve();
      const ctx = canvas.getContext('2d');
      if (!ctx) return Promise.resolve();

      const tints =
        options?.tints && options.tints.length > 0 ? options.tints : SMOKE_TINTS;
      const totalClouds = 70 + (options?.countBonus ?? 0);
      const duration = options?.durationMs ?? 3800;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const resScale = Math.min(1, 1280 / Math.max(vw, vh, 1));
      canvas.width = Math.max(1, Math.round(vw * resScale));
      canvas.height = Math.max(1, Math.round(vh * resScale));
      const ox = origin.x * resScale;
      const oy = origin.y * resScale;
      const far = Math.hypot(canvas.width, canvas.height);
      let coveredFired = false;

      return tween(duration, (_, p) => {
        if (!coveredFired && p >= 0.48) {
          coveredFired = true;
          onCovered?.();
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const fade = p < 0.65 ? 1 : Math.max(0, Math.min(1, (1 - p) / 0.35));
        ctx.globalAlpha = fade;
        if (guyRef.current) guyRef.current.style.opacity = String(fade);

        for (let i = 0; i < totalClouds; i++) {
          const q = Math.min(1, Math.max(0, p * 2 - i / 110));
          if (!q) continue;
          const d = Math.sqrt(i / totalClouds) * far * 0.9 * q;
          const a = i * 2.4 + p * 3;
          drawCachedCloud(
            ctx,
            ox + Math.cos(a) * d,
            oy + Math.sin(a) * d,
            (18 + q * (45 + (i % 4) * 14)) * resScale,
            p * 5 * (i % 2 ? 1 : -1),
            tints[i % tints.length]
          );
        }
      }).then(() => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Hide the guy synchronously in the same frame so he can never blink back in
        if (guyRef.current) {
          guyRef.current.style.opacity = '0';
          guyRef.current.style.visibility = 'hidden';
          guyRef.current.style.display = 'none';
        }
        setShowGuy(false);
        setShowGuyVape(false);
        setShowGuySecondVape(false);
      });
    },
    [tween]
  );

  const activeSprite = useMemo(
    () => getSpriteById(spriteState.active),
    [spriteState.active]
  );

  const maybeUnlockSpriteForVape = useCallback((name: string, category: string) => {
    const matched = matchSpriteForVape(name, category);
    setSpriteState((prev) => {
      if (prev.unlocked.includes(matched.id)) return prev;
      setUnlockToast(matched);
      return { ...prev, unlocked: [...prev.unlocked, matched.id] };
    });
  }, []);

  const activeHistoryKey =
    selectionMode === 'device'
      ? `device:${activeDevice.id}`
      : `brand:${vapeSelection.b.trim().toLowerCase()}`;

  const incrementCount = useCallback(() => {
    const today = new Date().toDateString();
    setHabitState((prev) =>
      prev.day === today
        ? { ...prev, n: prev.n + 1 }
        : { day: today, n: 1, done: {} }
    );
    setVapeHistory((prev) => ({
      ...prev,
      [activeHistoryKey]: (prev[activeHistoryKey] ?? 0) + 1,
    }));
    setLiquidHitsUsed((prev) => prev + 1);
  }, [activeHistoryKey]);

  const handleLogHit = useCallback(async () => {
    if (busyRef.current || gyroPhaseRef.current !== 'idle') return;
    const myToken = ++hitCancelTokenRef.current;
    setDrawerOpen(false);
    setSpriteModalOpen(false);
    setShowTgif(false);
    busyRef.current = true;
    setBusy(true);
    let launchedTrip = false;

    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        incrementCount();
        return;
      }

      const land = {
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.45,
      };

      if (activeSprite.doubleBlink) {
        setBlinkerBoostActive(true);
      }

      shakingRef.current = true;
      setShaking(true);
      await tween(activeSprite.fastCooldown ? 520 : 750, () => {});
      shakingRef.current = false;
      setShaking(false);
      if (hitCancelTokenRef.current !== myToken) return;

      setCracked(false);
      setShowEgg(true);
      positionElement(eggRef.current, { x: land.x, y: -120 });

      await tween(900, (_, p) => {
        positionElement(eggRef.current, {
          x: land.x,
          y: -120 + (land.y + 120) * p * p,
        });
      });
      if (hitCancelTokenRef.current !== myToken) return;

      await tween(600, (_, p) => {
        if (eggRef.current) {
          eggRef.current.style.rotate = `${Math.sin(p * 25) * 12}deg`;
        }
      });
      if (hitCancelTokenRef.current !== myToken) return;

      if (eggRef.current) eggRef.current.style.rotate = '';
      if (guyRef.current) {
        guyRef.current.style.opacity = '1';
        guyRef.current.style.visibility = 'visible';
        guyRef.current.style.display = 'block';
      }
      setCracked(true);
      setShowGuy(true);
      positionElement(guyRef.current, land, 0.2);

      await tween(500, (e) => {
        positionElement(guyRef.current, land, 0.2 + e);
      });
      if (hitCancelTokenRef.current !== myToken) return;

      setShowEgg(false);
      setPackagingDropping(true);
      await tween(150, () => {});
      if (hitCancelTokenRef.current !== myToken) return;

      const dualHit = Boolean(renderedTopVapeSrc) && Math.random() < 0.25;
      setVapeGone(true);
      setShowGuyVape(true);
      setShowGuySecondVape(dualHit);

      await tween(1400, (_, p) => {
        positionElement(
          guyRef.current,
          land,
          1.2 + Math.sin(p * Math.PI) * (dualHit ? 0.28 : 0.2)
        );
      });
      setShowPackaging(false);
      setPackagingDropping(false);

      const guyRect = guyRef.current?.getBoundingClientRect();
      const smokeOrigin = guyRect
        ? {
            x: guyRect.left + guyRect.width * 0.5,
            y:
              guyRect.top +
              guyRect.height * (visualMode === 'realistic' ? 0.76 : 0.65),
          }
        : land;

      const smokeDuration = activeSprite.fastCooldown
        ? 2500
        : activeSprite.doubleBlink
          ? 4600
          : 3800;

      await runSmoke(
        smokeOrigin,
        () => {
          // Reset button vape & fresh packaging invisibly behind peak smoke cover
          setVapeGone(false);
          setShowPackaging(true);
        },
        {
          tints: activeSprite.smokeTints,
          countBonus: (activeSprite.smokeCountBonus ?? 0) + (dualHit ? 24 : 0),
          durationMs: smokeDuration,
        }
      );
      setBlinkerBoostActive(false);
      setVapeGone(false);
      setShowPackaging(true);

      setLaunching(true);
      await tween(1150, () => {});
      const nextCount = habitState.n + 1;
      incrementCount();
      setLaunching(false);

      // 50% on 2nd hit, 1/3 on hits 3–9, guaranteed 100% by hit 10
      if (!tripTriggeredRef.current && shouldTriggerFadedTrip(nextCount)) {
        tripTriggeredRef.current = true;
        setTripOutcome(Math.random() < 0.5 ? 'bad' : 'good');
        setTripActive(true);
        launchedTrip = true;
      }
    } finally {
      if (hitCancelTokenRef.current === myToken) {
        shakingRef.current = false;
        if (guyRef.current) {
          guyRef.current.style.opacity = '0';
          guyRef.current.style.visibility = 'hidden';
          guyRef.current.style.display = 'none';
        }
        setShaking(false);
        setBlinkerBoostActive(false);
        setPackagingDropping(false);
        setShowPackaging(true);
        setShowGuy(false);
        setShowGuyVape(false);
        setShowGuySecondVape(false);
        setVapeGone(false);
        if (!launchedTrip) {
          busyRef.current = false;
          setBusy(false);
        }
      }
    }
  }, [activeSprite, habitState.n, incrementCount, renderedTopVapeSrc, runSmoke, tween, visualMode]);

  const handleUploadPhoto = useCallback((dataUrl: string) => {
    setCustomPhoto(dataUrl);
    setPickedId('own');
    setLiquidHitsUsed(0);
    setVapeSelection((prev) => ({
      ...prev,
      mode: 'device',
      photoIdx: 0,
    }));
    try {
      localStorage.setItem('creepPic', dataUrl);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSelectBrand = useCallback(
    (b: string, cat: string) => {
      setLiquidHitsUsed(0);
      setVapeSelection((prev) => ({
        ...prev,
        b,
        cat,
        mode: 'brand',
        photoIdx: 0,
      }));
      maybeUnlockSpriteForVape(b, cat);
    },
    [maybeUnlockSpriteForVape]
  );

  const handlePickDevice = useCallback(
    (id: string) => {
      setPickedId(id);
      setLiquidHitsUsed(0);
      setVapeSelection((prev) => ({
        ...prev,
        mode: 'device',
        photoIdx: 0,
      }));
      const picked = devices.find((d) => d.id === id);
      if (picked) {
        maybeUnlockSpriteForVape(picked.label, picked.group);
      }
    },
    [devices, maybeUnlockSpriteForVape]
  );

  const clearGyroTimers = useCallback(() => {
    gyroTimersRef.current.forEach((id) => window.clearTimeout(id));
    gyroTimersRef.current = [];
  }, []);

  const completeAfterglow = useCallback(() => {
    clearGyroTimers();
    setGyroPhase('idle');
  }, [clearGyroTimers]);

  const finishGyroEffect = useCallback(() => {
    clearGyroTimers();
    if (geekedVideoRef.current) {
      geekedVideoRef.current.pause();
    }
    setGyroPhase('afterglow');
    const afterglowTimer = window.setTimeout(() => {
      setGyroPhase('idle');
    }, GEEKED_AFTERGLOW_MS);
    gyroTimersRef.current = [afterglowTimer];
  }, [clearGyroTimers]);

  const startGyroSequence = useCallback(() => {
    if (gyroPhaseRef.current !== 'idle') return;
    // Allow double-clicking/double-tapping #hit to cancel the opening shake and launch Geeked
    if (busyRef.current) {
      if (!shakingRef.current) return;
      hitCancelTokenRef.current += 1;
      shakingRef.current = false;
      setShaking(false);
      setBlinkerBoostActive(false);
      busyRef.current = false;
      setBusy(false);
    }

    clearGyroTimers();
    setDrawerOpen(false);
    setSpriteModalOpen(false);
    setShowApril20(false);
    setShowTgif(false);
    setGeekedVideoMuted(false);
    setGeekedSeq((s) => s + 1);
    setGyroPhase('spinning');
    playGyroSpinUp(GEEKED_SPIN_MS);

    // Prime video playback inside the synchronous user gesture so unmuted audio stays unlocked
    const vid = geekedVideoRef.current;
    if (vid) {
      vid.volume = 0.3;
      vid.muted = false;
      vid.currentTime = 0;
      const warm = vid.play();
      if (warm && typeof warm.then === 'function') {
        warm
          .then(() => {
            if (gyroPhaseRef.current !== 'playing') {
              vid.pause();
              vid.currentTime = 0;
            }
          })
          .catch(() => {});
      }
    }

    const lockTimer = window.setTimeout(() => {
      setGyroPhase('locking');
      playGyroTick();
    }, GEEKED_SPIN_MS);

    const playTimer = window.setTimeout(() => {
      setGyroPhase('playing');
      playGeekedVoice();
    }, GEEKED_SPIN_MS + GEEKED_TICK_MS);

    const endFallbackTimer = window.setTimeout(() => {
      finishGyroEffect();
    }, GEEKED_SPIN_MS + GEEKED_TICK_MS + GEEKED_CLIP_FALLBACK_MS);

    gyroTimersRef.current = [lockTimer, playTimer, endFallbackTimer];
  }, [clearGyroTimers, finishGyroEffect]);

  const activeLabel =
    selectionMode === 'device' ? activeDevice.label : vapeSelection.b;
  const activeDeviceHits = vapeHistory[activeHistoryKey] ?? 0;
  const isSwitchedCart = selectionMode === 'brand' || activeDevice.id !== 'mine';
  // In toon mode, always hold the toon version of the vape inside the guy's hand on the phone
  const useHandReplacement = isSwitchedCart || visualMode === 'toon';
  const camCartImageSrc = useHandReplacement ? renderedVapeSrc : undefined;
  const camCartKey = useHandReplacement
    ? `${visualMode}|${activeHistoryKey}|${safePhotoIdx}|${activeImageSrc.length}`
    : 'default-hand';
  const activeOilKey = `${visualMode}|${activeHistoryKey}|${safePhotoIdx}|${activeImageSrc.length}`;
  const activeCartCapacity = useMemo(
    () => getHitsCapacityForSize(vapeSelection.z),
    [vapeSelection.z]
  );
  const activeOilState = useMemo(
    () => getOilState(liquidHitsUsed, activeCartCapacity),
    [liquidHitsUsed, activeCartCapacity]
  );

  // Detect existing oil chamber (or generate random top-half vertical juice bar) for the active vape
  useEffect(() => {
    if (!renderedVapeSrc) {
      setActiveOilWindow(null);
      return;
    }
    let cancelled = false;
    void detectOilWindow(renderedVapeSrc, activeOilKey).then((box) => {
      if (!cancelled) setActiveOilWindow(box);
    });
    return () => {
      cancelled = true;
    };
  }, [renderedVapeSrc, activeOilKey]);

  // Same automatic oil-window detection for the guy's optional secondary vape
  useEffect(() => {
    if (!renderedTopVapeSrc) {
      setTopOilWindow(null);
      return;
    }
    let cancelled = false;
    const topKey = topHistoryEntry?.key ?? 'top-vape';
    void detectOilWindow(renderedTopVapeSrc, topKey).then((box) => {
      if (!cancelled) setTopOilWindow(box);
    });
    return () => {
      cancelled = true;
    };
  }, [renderedTopVapeSrc, topHistoryEntry?.key]);

  if (realmOpen) {
    return <RealmPage onExit={() => setRealmOpen(false)} />;
  }

  return (
    <>
      <button
        id="mb"
        type="button"
        className="menu-btn"
        aria-label="Menu"
        aria-expanded={drawerOpen}
        onClick={() => {
          if (!busy) {
            setShowTgif(false);
            setDrawerOpen((prev) => !prev);
          }
        }}
      >
        ☰
      </button>

      <ModeToggle
        mode={visualMode}
        onChange={setVisualMode}
        className="top-mode-toggle"
        compact
      />

      <div id="now" className="current-readout">
        {selectionMode === 'device' ? activeDevice.label : vapeSelection.b},{' '}
        {vapeSelection.z}
      </div>

      <VapeMemoryCounter
        label={activeLabel}
        hits={activeDeviceHits}
        seenBefore={activeDeviceHits > 0}
      />

      <main className="app-main">
        <div className="nixie-cam-stack">
          <CamPhoneButton
            sizeLabel={vapeSelection.z}
            hitsUsed={liquidHitsUsed}
            vapeImageSrc={camCartImageSrc}
            vapeCategory={activeCategory}
            cartKey={camCartKey}
            paused={gyroPhase !== 'idle' || camOpen}
            onClick={() => {
              if (!busy) {
                setShowTgif(false);
                setShowApril20(false);
                setDrawerOpen(false);
                setSpriteModalOpen(false);
                setCamOpen(true);
              }
            }}
          />
          <NixieClock count={habitState.n} launching={launching} />
        </div>

        <div
          ref={ringRef}
          className={`blue-ring-wrap gyro-phase-${gyroPhase}${
            gyroPhase === 'playing' ? ' blue-ring-surging' : ''
          }`}
          onClick={startGyroSequence}
          title="Click blue gyroscope rings or double-click button"
        >
          <span className="blue-ring-aura" aria-hidden="true" />

          {/* Two 3D orbital gyroscope rings spinning around the bottom button */}
          <div className="gyro-stage" aria-hidden="true">
            <svg viewBox="0 0 220 220" className="gyro-ring gyro-ring-outer">
              <defs>
                <linearGradient id="gyroGradOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="48%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
              </defs>
              <circle
                cx="110"
                cy="110"
                r="100"
                fill="none"
                stroke="url(#gyroGradOuter)"
                strokeWidth="4.5"
                strokeDasharray="110 18 32 18 110 18"
                strokeLinecap="round"
              />
              <circle
                cx="110"
                cy="110"
                r="92"
                fill="none"
                stroke="#7dd3fc"
                strokeWidth="1.5"
                strokeDasharray="4 10"
                opacity="0.85"
              />
              <circle cx="110" cy="10" r="5" fill="#e0f2fe" />
              <circle cx="110" cy="210" r="5" fill="#38bdf8" />
              <circle cx="10" cy="110" r="4" fill="#7dd3fc" />
              <circle cx="210" cy="110" r="4" fill="#7dd3fc" />
            </svg>

            <svg viewBox="0 0 220 220" className="gyro-ring gyro-ring-inner">
              <defs>
                <linearGradient id="gyroGradInner" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#7dd3fc" />
                  <stop offset="50%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#1d4ed8" />
                </linearGradient>
              </defs>
              <circle
                cx="110"
                cy="110"
                r="82"
                fill="none"
                stroke="url(#gyroGradInner)"
                strokeWidth="4"
                strokeDasharray="78 20 78 20 78 20"
                strokeLinecap="round"
              />
              <circle
                cx="110"
                cy="110"
                r="74"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="1.4"
                strokeDasharray="2 12"
                opacity="0.9"
              />
              <polygon points="110,20 115,31 105,31" fill="#e0f2fe" />
              <polygon points="110,200 115,189 105,189" fill="#38bdf8" />
            </svg>

            {gyroPhase === 'locking' && <span className="gyro-lock-flash" />}
          </div>

          {gyroPhase === 'playing' && (
            <div key={geekedSeq} className="geeked-streams-origin" aria-hidden="true">
              <span className="blue-stream stream-left stream-main" />
              <span className="blue-stream stream-left stream-upper" />
              <span className="blue-stream stream-left stream-lower" />
              <span className="blue-stream-spark stream-left" />
              <span className="blue-stream stream-right stream-main" />
              <span className="blue-stream stream-right stream-upper" />
              <span className="blue-stream stream-right stream-lower" />
              <span className="blue-stream-spark stream-right" />
            </div>
          )}

          <button
            id="hit"
            type="button"
            className={`sewing-btn${shaking ? ' shake' : ''}${vapeGone ? ' gone' : ''}${
              blinkerBoostActive ? ' blinker-boost' : ''
            }${activeSprite.stealth ? ' sprite-stealth-btn' : ''}`}
            style={{ ['--c' as string]: '#d93a7c' }}
            aria-label="Log a vape hit (click blue gyroscope ring or double-click button)"
            onClick={(e) => {
              e.stopPropagation();
              const now = performance.now();
              if (now - lastHitClickRef.current < 420) {
                lastHitClickRef.current = 0;
                startGyroSequence();
                return;
              }
              lastHitClickRef.current = now;
              void handleLogHit();
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              lastHitClickRef.current = 0;
              startGyroSequence();
            }}
          >
            <div className="relative w-full h-full">
              <svg viewBox="0 0 100 100">
                <g id="vape">
                  {renderedVapeSrc && (
                    <>
                      <image
                        href={renderedVapeSrc}
                        x={visualMode === 'realistic' ? '18' : '22'}
                        y={visualMode === 'realistic' ? '23' : '26'}
                        width={visualMode === 'realistic' ? '64' : '56'}
                        height={visualMode === 'realistic' ? '50' : '44'}
                        preserveAspectRatio="xMidYMid meet"
                        className="vape-cutout"
                      />
                      <SvgOilWindow
                        idPrefix="btn-vape"
                        boxX={visualMode === 'realistic' ? 18 : 22}
                        boxY={visualMode === 'realistic' ? 23 : 26}
                        boxW={visualMode === 'realistic' ? 64 : 56}
                        boxH={visualMode === 'realistic' ? 50 : 44}
                        oilWindow={activeOilWindow}
                        liquidPct={activeOilState.liquidPct}
                        bubbleLevel={activeOilState.bubbleLevel}
                      />
                    </>
                  )}
                </g>
              </svg>
              <PackagingOverlay
                label={activeLabel}
                category={activeCategory}
                visible={showPackaging}
                dropping={packagingDropping}
                mode={visualMode}
              />
            </div>
          </button>
        </div>
      </main>

      <canvas
        ref={geekedSmokeCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 25,
        }}
      />

      <div
        className={`geeked-stage${gyroPhase === 'playing' ? '' : ' geeked-stage-hidden'}`}
        aria-hidden={gyroPhase !== 'playing'}
      >
        {gyroPhase === 'playing' && (
          <>
            <div key={`flash-l-${geekedSeq}`} className="geeked-side-flash geeked-flash-left" aria-hidden="true" />
            <div key={`flash-r-${geekedSeq}`} className="geeked-side-flash geeked-flash-right" aria-hidden="true" />
          </>
        )}

        <div className="geeked-video-frame">
          <video
            ref={geekedVideoRef}
            src={GEEKED_CLIP_SRC}
            preload="metadata"
            className="geeked-video"
            playsInline
            muted={geekedVideoMuted}
            onEnded={() => {
              if (gyroPhaseRef.current === 'playing') finishGyroEffect();
            }}
            onError={() => {
              if (gyroPhaseRef.current === 'playing') finishGyroEffect();
            }}
          />
          {gyroPhase === 'playing' && (
            <button
              type="button"
              className="geeked-audio-btn"
              onClick={() => setGeekedVideoMuted((m) => !m)}
            >
              {geekedVideoMuted ? 'Unmute clip' : 'Mute clip'}
            </button>
          )}
          {gyroPhase === 'playing' && (
            <button
              type="button"
              className="geeked-close-btn"
              aria-label="Close clip"
              onClick={finishGyroEffect}
            >
              Done
            </button>
          )}
        </div>

        {gyroPhase === 'playing' && (
          <div key={`text-${geekedSeq}`} className="geeked-text" data-text="GEEKED" aria-live="polite">
            GEEKED
          </div>
        )}
      </div>

      <GeekedAfterglow
        active={gyroPhase === 'afterglow'}
        mode={visualMode}
        seq={geekedSeq}
        onComplete={completeAfterglow}
      />

      <EggAndGuy
        eggRef={eggRef}
        guyRef={guyRef}
        smokeCanvasRef={smokeCanvasRef}
        cracked={cracked}
        showEgg={showEgg}
        showGuy={showGuy}
        showGuyVape={showGuyVape}
        vapeSrc={renderedVapeSrc}
        showSecondaryVape={showGuySecondVape}
        secondaryVapeSrc={renderedTopVapeSrc}
        mode={visualMode}
        oilWindow={activeOilWindow}
        secondaryOilWindow={topOilWindow}
        liquidPct={activeOilState.liquidPct}
        bubbleLevel={activeOilState.bubbleLevel}
        goldenEgg={
          habitState.n >= 10 ||
          activeDeviceHits >= 10 ||
          Object.values(vapeHistory).some((count) => count >= 10)
        }
      />

      <DeviceDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        brand={vapeSelection.b}
        category={activeCategory}
        size={vapeSelection.z}
        selectionMode={selectionMode}
        onSelectBrand={handleSelectBrand}
        onSelectSize={(z) => setVapeSelection((prev) => ({ ...prev, z }))}
        devices={devices}
        pickedDeviceId={activeDevice.id}
        onPickDevice={handlePickDevice}
        onUploadPhoto={handleUploadPhoto}
        activeBrandImages={activeBrandImages}
        activeBrandStatus={activeBrandStatus}
        activePhotoIndex={safePhotoIdx}
        onChangePhotoIndex={(idx) =>
          setVapeSelection((prev) => ({ ...prev, photoIdx: idx }))
        }
        onRefreshActivePhoto={refreshActivePhoto}
        activeImageSrc={renderedVapeSrc}
        busy={busy}
        visualMode={visualMode}
        onChangeVisualMode={setVisualMode}
        onPreviewApril20={() => {
          setDrawerOpen(false);
          setShowApril20(true);
        }}
      />

      <April20Overlay
        visible={showApril20}
        onDismiss={() => setShowApril20(false)}
      />

      <FadedTripOverlay
        active={tripActive}
        outcome={tripOutcome}
        onComplete={() => {
          setTripActive(false);
          busyRef.current = false;
          setBusy(false);
        }}
      />

      <button
        type="button"
        className="giga-sprite-btn"
        aria-label={`Open sprite deck (${spriteState.unlocked.length} of ${SPRITES.length} unlocked)`}
        aria-expanded={spriteModalOpen}
        onClick={() => {
          if (!busy) {
            setShowTgif(false);
            setDrawerOpen(false);
            setSpriteModalOpen((prev) => !prev);
          }
        }}
      >
        <img src={GIGA_SPRITE_SRC} alt="" className="giga-sprite-img" draggable={false} />
        <span className="giga-sprite-badge tabular-nums">
          {spriteState.unlocked.length}/{SPRITES.length}
        </span>
      </button>

      {unlockToast && (
        <div role="status" aria-live="polite" className="sprite-toast">
          <div
            className="sprite-cell-thumb w-11 h-11 rounded-lg shrink-0"
            style={{
              ...getSpriteSheetStyle(unlockToast),
              borderColor: unlockToast.accent,
            }}
          />
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: unlockToast.accent }}>
              Sprite Unlocked
            </div>
            <div className="text-sm font-bold text-[#fff1cf] leading-tight truncate">
              {unlockToast.name} · {unlockToast.effectName}
            </div>
          </div>
        </div>
      )}

      <SpriteModal
        open={spriteModalOpen}
        onClose={() => setSpriteModalOpen(false)}
        unlockedIds={spriteState.unlocked}
        activeSpriteId={spriteState.active}
        onSelectSprite={(id) =>
          setSpriteState((prev) => ({ ...prev, active: id }))
        }
      />

      {/* Right-side pastel watercolor sky + Paramour 4 dab rig portal into the separate Realm & Minigames page */}
      <button
        type="button"
        className="realm-portal-btn"
        aria-label="Enter the Dab Rig Realm"
        onClick={() => {
          if (!busy) {
            setDrawerOpen(false);
            setSpriteModalOpen(false);
            setShowApril20(false);
            setShowTgif(false);
            setRealmOpen(true);
          }
        }}
      >
        <img src={PASTEL_SKY_SRC} alt="" className="realm-portal-sky" draggable={false} />
        <img src={renderedDabRigSrc} alt="" className="realm-portal-rig" draggable={false} />
        <span className="realm-portal-label">Realm</span>
      </button>

      <TgifPopup
        visible={showTgif}
        position={tgifPos}
        onDismiss={() => setShowTgif(false)}
      />

      <CamRecordingOverlay
        open={camOpen}
        onClose={() => setCamOpen(false)}
        sizeLabel={vapeSelection.z}
        hitsUsed={liquidHitsUsed}
        vapeImageSrc={camCartImageSrc}
        vapeCategory={activeCategory}
        cartKey={camCartKey}
        onRefill={() => setLiquidHitsUsed(0)}
        onHitCart={incrementCount}
      />
    </>
  );
}
