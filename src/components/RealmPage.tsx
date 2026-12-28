import { ArrowLeft, Film, Play, SkipForward, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { REALM_GAMES, RealmMinigamePlayer } from './realm/RealmMinigames';
import { ThreeRealm } from './ThreeRealm';

const WALKWAY_VIDEO_SRC = '/assets/realm/walkway.mp4';
const SECOND_VIDEO_SRC = '/assets/aistudio/ssstik.io_1798303196372_985df5fd.mp4';
const PASTEL_SKY_SRC =
  '/assets/aistudio/hand-painted-watercolor-sky-cloud-background-with-pastel-colored_41066-3403_08489589.png';

type RealmStage = 'walkway' | 'video2' | 'hub' | 'game' | '3d';

interface RealmPageProps {
  onExit: () => void;
}

function loadHighScores(): Record<string, number> {
  try {
    const raw = localStorage.getItem('creepRealmScores');
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const clean: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) clean[k] = Math.floor(v);
      }
      return clean;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function RealmPage({ onExit }: RealmPageProps) {
  const [stage, setStage] = useState<RealmStage>('walkway');
  const [activeGameId, setActiveGameId] = useState<string>(REALM_GAMES[0].id);
  const [muted, setMuted] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>(loadHighScores);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [show3D, setShow3D] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('creepRealmScores', JSON.stringify(scores));
    } catch {
      // ignore storage errors
    }
  }, [scores]);

  // Attempt autoplay with sound; gracefully fall back to muted if browser blocks unmuted autoplay
  useEffect(() => {
    if (stage !== 'walkway' && stage !== 'video2') return;
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    vid.muted = muted;
    vid.play().catch(() => {
      vid.muted = true;
      setMuted(true);
      vid.play().catch(() => {});
    });
  }, [stage, muted]);

  const handleSaveScore = useCallback((gameId: string, newScore: number) => {
    setScores((prev) => ({
      ...prev,
      [gameId]: Math.max(prev[gameId] ?? 0, newScore),
    }));
  }, []);

  const activeGame = REALM_GAMES.find((g) => g.id === activeGameId) ?? REALM_GAMES[0];

  const handleNextGame = () => {
    const idx = REALM_GAMES.findIndex((g) => g.id === activeGame.id);
    const next = REALM_GAMES[(idx + 1) % REALM_GAMES.length];
    setActiveGameId(next.id);
  };

  if (stage === 'walkway' || stage === 'video2') {
    const isWalkway = stage === 'walkway';
    return (
      <div className="realm-video-page">
        <video
          key={stage}
          ref={videoRef}
          src={isWalkway ? WALKWAY_VIDEO_SRC : SECOND_VIDEO_SRC}
          playsInline
          autoPlay
          muted={muted}
          onEnded={() => setStage(isWalkway ? 'video2' : 'hub')}
          className="realm-video-el"
        />

        <div className="realm-video-top">
          <button type="button" className="realm-pill-btn" onClick={onExit}>
            <ArrowLeft size={15} />
            Back
          </button>

          <button
            type="button"
            className="realm-pill-btn"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>

        <div className="realm-video-bottom">
          <div className="realm-stage-caption">
            {isWalkway ? 'Walkway' : 'The Realm — All 6 Parts'}
          </div>
          <button
            type="button"
            className="realm-pill-btn"
            onClick={() => setStage(isWalkway ? 'video2' : 'hub')}
          >
            {isWalkway ? 'Next' : 'Play Minigames'}
            <SkipForward size={15} />
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'game') {
    return (
      <RealmMinigamePlayer
        key={activeGame.id}
        game={activeGame}
        bestScore={scores[activeGame.id] ?? 0}
        onScoreSaved={handleSaveScore}
        onBackToHub={() => setStage('hub')}
        onNextGame={handleNextGame}
      />
    );
  }

  if (stage === '3d') {
    return (
      <ThreeRealm
        onExit={() => {
          setShow3D(false);
          setStage('hub');
        }}
      />
    );
  }

  return (
    <div className="realm-hub-page">
      <img src={PASTEL_SKY_SRC} alt="" className="realm-hub-sky" draggable={false} />
      <div className="realm-hub-scrim" />

      <div className="realm-hub-inner">
        <header className="realm-hub-header">
          <button type="button" className="realm-pill-btn" onClick={onExit}>
            <ArrowLeft size={15} />
            Main
          </button>
          <div className="text-center">
            <h1 className="realm-hub-title">The Dab Realm</h1>
            <p className="text-xs text-white/80">6 arcade minigames from the video</p>
          </div>
          <button
            type="button"
            className="realm-pill-btn"
            onClick={() => setStage('walkway')}
          >
            <Film size={15} />
            Replay
          </button>
          <button
            type="button"
            className="realm-pill-btn"
            onClick={() => {
              setShow3D(true);
              setStage('3d');
            }}
          >
            <Zap size={15} />
            3D Realm
          </button>
        </header>

        <div className="realm-hub-grid">
          {REALM_GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              className="realm-game-card"
              onClick={() => {
                setActiveGameId(g.id);
                setStage('game');
              }}
            >
              <img src={g.sceneSrc} alt="" className="realm-card-bg" draggable={false} />
              <div className="realm-card-shade" />
              <div className="realm-card-body">
                <img
                  src={g.spriteSrc}
                  alt=""
                  className="realm-card-sprite"
                  style={{ borderColor: g.accent }}
                  draggable={false}
                />
                <div className="realm-card-title">{g.title}</div>
                <div className="realm-card-sub" style={{ color: g.accent }}>
                  {g.subtitle}
                </div>
                <div className="realm-card-meta">
                  <span className="flex items-center gap-1 tabular-nums">
                    <Trophy size={11} />
                    {scores[g.id] ?? 0}
                  </span>
                  <span className="realm-card-play" style={{ background: g.accent }}>
                    <Play size={11} fill="currentColor" />
                    Play
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
