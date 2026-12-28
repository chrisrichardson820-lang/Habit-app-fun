import { useEffect, useMemo, useRef, useState } from 'react';
import { useCutoutImage } from '../hooks/useCutoutImage';

export type TripOutcome = 'bad' | 'good';

type TripPhase =
  | 'mouth-open'
  | 'trippy-in'
  | 'black-layer'
  | 'bad-trip'
  | 'bad-haunt'
  | 'bad-zoom-out'
  | 'good-trip'
  | 'good-bright';

interface FadedTripOverlayProps {
  active: boolean;
  outcome: TripOutcome;
  onComplete: () => void;
}

const MOUTH_SRC = '/assets/aistudio/feded_twin_9dd8d64a.webp';
const TRIPPY_SRC = '/assets/aistudio/images__9__9b317ab6.jpg';
const REAL_GUY_SRC = '/assets/aistudio/images__8__86d29608.jpg';
const ROSIN_DRIP_SRC = '/assets/aistudio/images__7__b2e83935.jpg';
const ROSIN_STICK_SRC = '/assets/aistudio/images__5__d02d2949.jpg';
const BLACK_VAPE_SRC = '/assets/black-vape.png';

interface PopupCue {
  id: string;
  src: string;
  left: string;
  top: string;
  size: number;
  rotate: number;
  delayMs: number;
  round?: boolean;
}

interface HauntCue {
  id: string;
  src: string;
  kind:
    | 'run-lr'
    | 'run-rl'
    | 'run-diag'
    | 'peek-left'
    | 'peek-right'
    | 'stare-bottom'
    | 'stare-corner'
    | 'jumpscare';
  delayMs: number;
  durationMs: number;
  top?: string;
  size: number;
  round?: boolean;
  cropFace?: boolean;
  flashRed?: boolean;
}

function whisperFadedTwin() {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance("I'm faded, twin");
    utter.rate = 0.72;
    utter.pitch = 0.45;
    utter.volume = 0.45;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /whisper|en-us|david|mark|alex|daniel/i.test(`${v.name} ${v.lang}`)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export function FadedTripOverlay({ active, outcome, onComplete }: FadedTripOverlayProps) {
  const [phase, setPhase] = useState<TripPhase>('mouth-open');
  const [visiblePopups, setVisiblePopups] = useState<string[]>([]);
  const [activeHaunts, setActiveHaunts] = useState<string[]>([]);
  const [scareFlash, setScareFlash] = useState(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const { src: stickCutout } = useCutoutImage(ROSIN_STICK_SRC);
  const { src: vapeCutout } = useCutoutImage(BLACK_VAPE_SRC);

  const popupCues: PopupCue[] = useMemo(
    () => [
      {
        id: 'guy-1',
        src: REAL_GUY_SRC,
        left: '14%',
        top: '20%',
        size: 138,
        rotate: -12,
        delayMs: 180,
        round: true,
      },
      {
        id: 'stick-1',
        src: stickCutout || ROSIN_STICK_SRC,
        left: '72%',
        top: '22%',
        size: 120,
        rotate: 18,
        delayMs: 600,
      },
      {
        id: 'drip-1',
        src: ROSIN_DRIP_SRC,
        left: '58%',
        top: '68%',
        size: 148,
        rotate: -8,
        delayMs: 1020,
        round: true,
      },
      {
        id: 'vape-1',
        src: vapeCutout || BLACK_VAPE_SRC,
        left: '22%',
        top: '64%',
        size: 112,
        rotate: -22,
        delayMs: 1440,
      },
      {
        id: 'guy-2',
        src: REAL_GUY_SRC,
        left: '74%',
        top: '56%',
        size: 162,
        rotate: 9,
        delayMs: 1860,
        round: true,
      },
      {
        id: 'mouth-flash',
        src: MOUTH_SRC,
        left: '48%',
        top: '28%',
        size: 170,
        rotate: -4,
        delayMs: 2280,
        round: true,
      },
    ],
    [stickCutout, vapeCutout]
  );

  // Roaming, creeping, staring & jumpscare choreography after the initial popups
  const hauntCues: HauntCue[] = useMemo(
    () => [
      {
        id: 'h-run-guy',
        src: REAL_GUY_SRC,
        kind: 'run-lr',
        delayMs: 80,
        durationMs: 1250,
        top: '44%',
        size: 190,
        round: true,
        cropFace: true,
      },
      {
        id: 'h-peek-stick',
        src: stickCutout || ROSIN_STICK_SRC,
        kind: 'peek-right',
        delayMs: 520,
        durationMs: 1750,
        top: '26%',
        size: 165,
      },
      {
        id: 'h-stare-guy',
        src: REAL_GUY_SRC,
        kind: 'stare-bottom',
        delayMs: 1180,
        durationMs: 2150,
        size: 270,
        round: true,
        cropFace: true,
      },
      {
        id: 'h-run-vape',
        src: vapeCutout || BLACK_VAPE_SRC,
        kind: 'run-rl',
        delayMs: 1750,
        durationMs: 1150,
        top: '22%',
        size: 145,
      },
      {
        id: 'h-peek-drip',
        src: ROSIN_DRIP_SRC,
        kind: 'peek-left',
        delayMs: 2250,
        durationMs: 1950,
        top: '58%',
        size: 175,
        round: true,
      },
      {
        id: 'h-scare-1',
        src: REAL_GUY_SRC,
        kind: 'jumpscare',
        delayMs: 3050,
        durationMs: 680,
        size: 320,
        round: true,
        cropFace: true,
        flashRed: true,
      },
      {
        id: 'h-stare-mouth',
        src: MOUTH_SRC,
        kind: 'stare-corner',
        delayMs: 3550,
        durationMs: 1650,
        size: 210,
        round: true,
      },
      {
        id: 'h-run-stick',
        src: stickCutout || ROSIN_STICK_SRC,
        kind: 'run-diag',
        delayMs: 3980,
        durationMs: 1100,
        size: 160,
      },
      {
        id: 'h-scare-2',
        src: REAL_GUY_SRC,
        kind: 'jumpscare',
        delayMs: 4920,
        durationMs: 760,
        size: 360,
        round: true,
        cropFace: true,
        flashRed: true,
      },
    ],
    [stickCutout, vapeCutout]
  );

  const popupCuesRef = useRef<PopupCue[]>(popupCues);
  popupCuesRef.current = popupCues;
  const hauntCuesRef = useRef<HauntCue[]>(hauntCues);
  hauntCuesRef.current = hauntCues;

  useEffect(() => {
    const clearAll = () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    };

    if (!active) {
      clearAll();
      setVisiblePopups([]);
      setActiveHaunts([]);
      setScareFlash(false);
      return;
    }

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    setPhase('mouth-open');
    setVisiblePopups([]);
    setActiveHaunts([]);
    setScareFlash(false);
    whisperFadedTwin();

    // Phase 2: Mouth physically opens wide revealing the trippy mandala emerging from inside
    schedule(2500, () => setPhase('trippy-in'));

    // Phase 3: Pitch black with the trippy design layered over it
    schedule(4700, () => setPhase('black-layer'));

    if (outcome === 'bad') {
      // Phase 4 (Bad Trip): "BAD TRIP" text + rapid character popups
      schedule(6300, () => {
        setPhase('bad-trip');
        popupCuesRef.current.forEach((cue) => {
          schedule(cue.delayMs, () => {
            setVisiblePopups((prev) => (prev.includes(cue.id) ? prev : [...prev, cue.id]));
            schedule(520, () => {
              setVisiblePopups((prev) => prev.filter((id) => id !== cue.id));
            });
          });
        });
      });

      // Phase 5 (Bad Haunt): Images run past, creep from edges, stare at camera & jumpscare
      schedule(9200, () => {
        setVisiblePopups([]);
        setPhase('bad-haunt');
        hauntCuesRef.current.forEach((cue) => {
          schedule(cue.delayMs, () => {
            setActiveHaunts((prev) => (prev.includes(cue.id) ? prev : [...prev, cue.id]));
            if (cue.flashRed) {
              setScareFlash(true);
              schedule(220, () => setScareFlash(false));
            }
            schedule(cue.durationMs, () => {
              setActiveHaunts((prev) => prev.filter((id) => id !== cue.id));
            });
          });
        });
      });

      // Phase 6 (Bad Trip Finale): Mouth halves slam shut around the entire screen, then zoom out & reset
      schedule(15000, () => {
        setActiveHaunts([]);
        setScareFlash(false);
        setPhase('bad-zoom-out');
      });

      schedule(17800, () => {
        onCompleteRef.current();
      });
    } else {
      // Phase 4 (Good Trip): No text, just trippy design blooming smoothly
      schedule(6300, () => setPhase('good-trip'));

      // Phase 5 (Good Trip end): Soft warm brightness (not too bright), then cleanly disappears
      schedule(9400, () => setPhase('good-bright'));

      schedule(11400, () => {
        onCompleteRef.current();
      });
    }

    return clearAll;
  }, [active, outcome]);

  if (!active) return null;

  const isMouthOpen = phase === 'mouth-open';
  const isTrippyIn = phase === 'trippy-in';
  const isBlackLayer = phase === 'black-layer';
  const isBadTrip = phase === 'bad-trip';
  const isBadHaunt = phase === 'bad-haunt';
  const isBadZoomOut = phase === 'bad-zoom-out';
  const isGoodTrip = phase === 'good-trip';
  const isGoodBright = phase === 'good-bright';

  const showMouthSplit = isMouthOpen || isTrippyIn || isBadZoomOut;
  const mouthSplitClass = isMouthOpen
    ? 'trip-mouth-split-whisper'
    : isTrippyIn
      ? 'trip-mouth-split-wide'
      : 'trip-mouth-split-closing';

  return (
    <div
      className={`trip-overlay trip-phase-${phase}${scareFlash ? ' trip-scare-shake' : ''}`}
      role="presentation"
      aria-live="assertive"
    >
      {/* Underlying pitch-black canvas (deep throat void behind splitting lips) */}
      <div
        className="trip-black-base"
        style={{
          opacity:
            isBlackLayer || isBadTrip || isBadHaunt || isGoodTrip || isGoodBright ? 1 : 0.94,
        }}
      />

      {/* Trippy mandala layer — emerges from inside the opening mouth during trippy-in, persists under haunts */}
      <div
        className={`trip-mandala-stage${
          isMouthOpen
            ? ' trip-mandala-inside-mouth'
            : isTrippyIn
              ? ' trip-mandala-full'
              : isBlackLayer
                ? ' trip-mandala-layered'
                : isBadTrip
                  ? ' trip-mandala-bad'
                  : isBadHaunt
                    ? ' trip-mandala-haunt'
                    : isBadZoomOut
                      ? ' trip-mandala-zoomout'
                      : isGoodTrip
                        ? ' trip-mandala-good'
                        : ' trip-mandala-bright-out'
        }`}
      >
        <img src={TRIPPY_SRC} alt="" className="trip-mandala-img trip-mandala-a" />
        <img src={TRIPPY_SRC} alt="" className="trip-mandala-img trip-mandala-b" />
      </div>

      {/* Bad Trip text & rapid character popups */}
      {isBadTrip && (
        <>
          <div className="trip-bad-text">BAD TRIP</div>
          <div className="trip-popups-layer" aria-hidden="true">
            {popupCues
              .filter((cue) => visiblePopups.includes(cue.id))
              .map((cue) => (
                <img
                  key={cue.id}
                  src={cue.src}
                  alt=""
                  className={`trip-popup-char${cue.round ? ' trip-popup-round' : ''}`}
                  style={{
                    left: cue.left,
                    top: cue.top,
                    width: cue.size,
                    height: cue.size,
                    ['--rot' as string]: `${cue.rotate}deg`,
                  }}
                />
              ))}
          </div>
        </>
      )}

      {/* Bad Trip haunting phase: running past, creeping edges, staring, and jumpscares */}
      {isBadHaunt && (
        <>
          <div className="trip-bad-text trip-bad-text-echo" aria-hidden="true">
            BAD TRIP
          </div>
          <div className="trip-haunt-layer" aria-hidden="true">
            {hauntCues
              .filter((cue) => activeHaunts.includes(cue.id))
              .map((cue) => (
                <img
                  key={cue.id}
                  src={cue.src}
                  alt=""
                  className={`trip-haunt-item trip-haunt-${cue.kind}${
                    cue.round ? ' trip-popup-round' : ''
                  }${cue.cropFace ? ' trip-haunt-face' : ''}`}
                  style={{
                    width: cue.size,
                    height: cue.size,
                    top: cue.top,
                    animationDuration: `${cue.durationMs}ms`,
                  }}
                />
              ))}
          </div>
          {scareFlash && <div className="trip-scare-flash" aria-hidden="true" />}
        </>
      )}

      {/* Physically split upper & lower halves of the mouth image — genuinely opens wide & slams shut around the screen */}
      {showMouthSplit && (
        <div className={`trip-mouth-split-stage ${mouthSplitClass}`} aria-hidden="true">
          <div className="trip-jaw-half trip-jaw-upper">
            <img src={MOUTH_SRC} alt="" className="trip-mouth-img" />
            <div className="trip-jaw-shade-upper" />
          </div>
          <div className="trip-jaw-half trip-jaw-lower">
            <img src={MOUTH_SRC} alt="" className="trip-mouth-img" />
            <div className="trip-jaw-shade-lower" />
          </div>
          <div className="trip-mouth-vignette" />
          {isMouthOpen && (
            <div className="trip-whisper-text">&ldquo;i&apos;m faded twin&rdquo;</div>
          )}
        </div>
      )}

      {/* Good Trip gentle warm brightness wash (capped so it's never blinding) */}
      {isGoodBright && <div className="trip-soft-bright" aria-hidden="true" />}
    </div>
  );
}
