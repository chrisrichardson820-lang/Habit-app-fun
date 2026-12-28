import { ArrowLeft, Heart, Play, RotateCcw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface RealmGameMeta {
  id: string;
  title: string;
  subtitle: string;
  sceneSrc: string;
  spriteSrc: string;
  accent: string;
  howTo: string;
}

export const REALM_GAMES: RealmGameMeta[] = [
  {
    id: 'sun-stomp',
    title: 'Sun Stomp',
    subtitle: 'Fiery Sun Village',
    sceneSrc: '/assets/realm/scene-sun.jpg',
    spriteSrc: '/assets/realm/sprite-sun.jpg',
    accent: '#fb923c',
    howTo: 'Slide the fiery sun to catch golden puffs and dodge angry red suns.',
  },
  {
    id: 'shroom-dash',
    title: 'Shroom Dash',
    subtitle: 'Gnome Forest',
    sceneSrc: '/assets/realm/scene-gnome.jpg',
    spriteSrc: '/assets/realm/sprite-gnome.jpg',
    accent: '#a78bfa',
    howTo: 'Tap lanes or use arrow keys to grab purple blooms and dodge goblins.',
  },
  {
    id: 'bridge-zap',
    title: 'Bridge Zap',
    subtitle: 'Lightning Bridge',
    sceneSrc: '/assets/realm/scene-wizard.jpg',
    spriteSrc: '/assets/realm/sprite-wizard.jpg',
    accent: '#22d3ee',
    howTo: 'Slide the wizard to zap falling demons & red suns off the glowing bridge.',
  },
  {
    id: 'cauldron-stir',
    title: 'Cauldron Stir',
    subtitle: 'Goblin Brew',
    sceneSrc: '/assets/realm/scene-goblin.jpg',
    spriteSrc: '/assets/realm/sprite-goblin.jpg',
    accent: '#4ade80',
    howTo: 'Pop glowing green brew bubbles fast before they boil over!',
  },
  {
    id: 'kings-trial',
    title: "King's Trial",
    subtitle: 'Demon King Hall',
    sceneSrc: '/assets/realm/scene-king.jpg',
    spriteSrc: '/assets/realm/sprite-king.jpg',
    accent: '#facc15',
    howTo: 'Tap to feed gems while his eyes glow GOLD. Stop when they flash RED!',
  },
  {
    id: 'castle-run',
    title: 'Spiral Castle Run',
    subtitle: 'Rainbow Spire',
    sceneSrc: '/assets/realm/scene-castle.jpg',
    spriteSrc: '/assets/realm/sprite-redsun.jpg',
    accent: '#f472b6',
    howTo: 'Switch lanes down the spiral path to dodge grinning red suns & grab stars.',
  },
];

interface MinigamePlayerProps {
  game: RealmGameMeta;
  bestScore: number;
  onScoreSaved: (gameId: string, score: number) => void;
  onBackToHub: () => void;
  onNextGame: () => void;
}

interface Entity {
  id: number;
  x: number; // % or lane index (0..2)
  y: number; // % (0..100)
  speed: number;
  kind: 'good' | 'bad' | 'bonus';
  size?: number;
  life?: number;
  maxLife?: number;
  vx?: number;
}

const GAME_DURATION_S = 25;

export function RealmMinigamePlayer({
  game,
  bestScore,
  onScoreSaved,
  onBackToHub,
  onNextGame,
}: MinigamePlayerProps) {
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_S);
  const [playerX, setPlayerX] = useState(50); // 12..88 %
  const [lane, setLane] = useState(1); // 0, 1, 2
  const [entities, setEntities] = useState<Entity[]>([]);
  const [bolts, setBolts] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [kingChomp, setKingChomp] = useState(false);
  const [hitFlash, setHitFlash] = useState<'good' | 'bad' | null>(null);
  const [combo, setCombo] = useState(0);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);
  const entitiesRef = useRef<Entity[]>([]);
  const boltsRef = useRef<Array<{ id: number; x: number; y: number }>>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const playerXRef = useRef(50);
  const laneRef = useRef(1);
  const kingChompRef = useRef(false);
  const statusRef = useRef<'ready' | 'playing' | 'over'>('ready');
  const finishGameRef = useRef<(finalScore: number) => void>(() => {});

  entitiesRef.current = entities;
  boltsRef.current = bolts;
  scoreRef.current = score;
  livesRef.current = lives;
  playerXRef.current = playerX;
  laneRef.current = lane;
  kingChompRef.current = kingChomp;
  statusRef.current = status;

  const flash = useCallback((kind: 'good' | 'bad') => {
    setHitFlash(kind);
    window.setTimeout(() => setHitFlash(null), 150);
  }, []);

  const finishGame = useCallback(
    (finalScore: number) => {
      if (statusRef.current === 'over') return;
      statusRef.current = 'over';
      setStatus('over');
      onScoreSaved(game.id, finalScore);
    },
    [game.id, onScoreSaved]
  );
  finishGameRef.current = finishGame;

  const startGame = useCallback(() => {
    nextIdRef.current = 1;
    entitiesRef.current = [];
    boltsRef.current = [];
    setScore(0);
    setLives(3);
    setTimeLeft(GAME_DURATION_S);
    setPlayerX(50);
    setLane(1);
    setEntities([]);
    setBolts([]);
    setKingChomp(false);
    setCombo(0);
    setHitFlash(null);
    statusRef.current = 'playing';
    setStatus('playing');
  }, []);

  // Countdown timer
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishGameRef.current(scoreRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Keyboard controls for lane & horizontal movement
  useEffect(() => {
    if (status !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (game.id === 'shroom-dash' || game.id === 'castle-run') {
          setLane((l) => Math.max(0, l - 1));
        } else {
          setPlayerX((x) => Math.max(12, x - 11));
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (game.id === 'shroom-dash' || game.id === 'castle-run') {
          setLane((l) => Math.min(2, l + 1));
        } else {
          setPlayerX((x) => Math.min(88, x + 11));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, game.id]);

  // Core game loop tailored to each of the 6 video scenes
  useEffect(() => {
    if (status !== 'playing') return;

    let spawnTimer = 0;
    let boltTimer = 0;
    let kingTimer = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      spawnTimer += dt;
      boltTimer += dt;
      kingTimer += dt;

      if (game.id === 'sun-stomp') {
        if (spawnTimer > 0.56) {
          spawnTimer = 0;
          const bad = Math.random() < 0.34;
          setEntities((prev) => [
            ...prev,
            {
              id: nextIdRef.current++,
              x: 12 + Math.random() * 76,
              y: -8,
              speed: bad ? 38 + Math.random() * 22 : 34 + Math.random() * 18,
              kind: bad ? 'bad' : 'good',
            },
          ]);
        }
        setEntities((prev) => {
          const next: Entity[] = [];
          for (const e of prev) {
            const ny = e.y + e.speed * dt;
            if (ny >= 74 && ny <= 90 && Math.abs(e.x - playerXRef.current) < 13) {
              if (e.kind === 'good') {
                setScore((s) => s + 15);
                flash('good');
              } else {
                flash('bad');
                setLives((l) => {
                  const nl = l - 1;
                  if (nl <= 0) finishGameRef.current(scoreRef.current);
                  return Math.max(0, nl);
                });
              }
              continue;
            }
            if (ny < 108) next.push({ ...e, y: ny });
          }
          return next;
        });
      } else if (game.id === 'shroom-dash' || game.id === 'castle-run') {
        const baseInterval = game.id === 'castle-run' ? 0.54 : 0.6;
        if (spawnTimer > baseInterval) {
          spawnTimer = 0;
          const bad = Math.random() < 0.44;
          setEntities((prev) => [
            ...prev,
            {
              id: nextIdRef.current++,
              x: Math.floor(Math.random() * 3),
              y: -6,
              speed: (game.id === 'castle-run' ? 48 : 42) + Math.random() * 16,
              kind: bad ? 'bad' : 'good',
            },
          ]);
        }
        setEntities((prev) => {
          const next: Entity[] = [];
          for (const e of prev) {
            const ny = e.y + e.speed * dt;
            if (ny >= 72 && ny <= 90 && e.x === laneRef.current) {
              if (e.kind === 'good') {
                setScore((s) => s + (game.id === 'castle-run' ? 25 : 20));
                flash('good');
              } else {
                flash('bad');
                setLives((l) => {
                  const nl = l - 1;
                  if (nl <= 0) finishGameRef.current(scoreRef.current);
                  return Math.max(0, nl);
                });
              }
              continue;
            }
            if (ny < 108) next.push({ ...e, y: ny });
          }
          return next;
        });
      } else if (game.id === 'bridge-zap') {
        let nextBolts = boltsRef.current
          .map((b) => ({ ...b, y: b.y - 92 * dt }))
          .filter((b) => b.y > -6);
        if (boltTimer > 0.28) {
          boltTimer = 0;
          nextBolts = [
            ...nextBolts,
            { id: nextIdRef.current++, x: playerXRef.current, y: 76 },
          ];
        }

        let nextEntities = entitiesRef.current.map((e) => ({
          ...e,
          y: e.y + e.speed * dt,
        }));
        if (spawnTimer > 0.66) {
          spawnTimer = 0;
          const bonus = Math.random() < 0.22;
          nextEntities = [
            ...nextEntities,
            {
              id: nextIdRef.current++,
              x: 12 + Math.random() * 76,
              y: -6,
              speed: bonus ? 28 : 30 + Math.random() * 18,
              kind: bonus ? 'bonus' : 'bad',
            },
          ];
        }

        const hitBoltIds = new Set<number>();
        const survivors: Entity[] = [];
        let gained = 0;
        let lost = 0;
        for (const e of nextEntities) {
          const hitBolt = nextBolts.find(
            (b) => !hitBoltIds.has(b.id) && Math.abs(b.x - e.x) < 10 && Math.abs(b.y - e.y) < 10
          );
          if (hitBolt) {
            hitBoltIds.add(hitBolt.id);
            gained += e.kind === 'bonus' ? 35 : 15;
            continue;
          }
          if (e.y >= 82) {
            if (e.kind === 'bad') lost += 1;
            continue;
          }
          survivors.push(e);
        }

        nextBolts = nextBolts.filter((b) => !hitBoltIds.has(b.id));
        boltsRef.current = nextBolts;
        entitiesRef.current = survivors;
        setBolts(nextBolts);
        setEntities(survivors);

        if (gained > 0) {
          setScore((s) => s + gained);
          flash('good');
        }
        if (lost > 0) {
          flash('bad');
          setLives((l) => {
            const nl = Math.max(0, l - lost);
            if (nl <= 0) finishGameRef.current(scoreRef.current);
            return nl;
          });
        }
      } else if (game.id === 'cauldron-stir') {
        if (spawnTimer > 0.48) {
          spawnTimer = 0;
          const isBonus = Math.random() < 0.16;
          setEntities((prev) => {
            if (prev.length >= 7) return prev;
            return [
              ...prev,
              {
                id: nextIdRef.current++,
                x: 16 + Math.random() * 68,
                y: 26 + Math.random() * 52,
                speed: 0,
                kind: isBonus ? 'bonus' : 'good',
                size: isBonus ? 66 : 58 + Math.random() * 20,
                life: 0,
                maxLife: isBonus ? 1.55 : 2.1,
              },
            ];
          });
        }
        setEntities((prev) => {
          const next: Entity[] = [];
          for (const e of prev) {
            const nl = (e.life ?? 0) + dt;
            if (nl >= (e.maxLife ?? 2)) {
              if (e.kind === 'good') {
                setCombo(0);
                flash('bad');
                setLives((l) => {
                  const rem = l - 1;
                  if (rem <= 0) finishGameRef.current(scoreRef.current);
                  return Math.max(0, rem);
                });
              }
              continue;
            }
            next.push({ ...e, life: nl });
          }
          return next;
        });
      } else if (game.id === 'kings-trial') {
        const switchEvery = kingChompRef.current ? 1.15 : 1.7 + Math.random() * 0.9;
        if (kingTimer > switchEvery) {
          kingTimer = 0;
          setKingChomp((c) => !c);
        }
        // Gentle floating gems decay
        setEntities((prev) =>
          prev
            .map((e) => ({ ...e, y: e.y - 68 * dt }))
            .filter((e) => e.y > 20)
        );
      }

      if (statusRef.current === 'playing') {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, game.id, flash]);

  const handlePointerMove = (clientX: number) => {
    if (status !== 'playing') return;
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    if (game.id === 'shroom-dash' || game.id === 'castle-run') {
      setLane(pct < 33.3 ? 0 : pct < 66.6 ? 1 : 2);
    } else {
      setPlayerX(Math.max(12, Math.min(88, pct)));
    }
  };

  const handleArenaTap = (clientX: number) => {
    if (status !== 'playing') return;
    handlePointerMove(clientX);
    if (game.id === 'kings-trial') {
      if (kingChompRef.current) {
        setCombo(0);
        flash('bad');
        setLives((l) => {
          const nl = l - 1;
          if (nl <= 0) finishGame(scoreRef.current);
          return Math.max(0, nl);
        });
      } else {
        setCombo((c) => c + 1);
        setScore((s) => s + 20);
        flash('good');
        setEntities((prev) => [
          ...prev,
          { id: nextIdRef.current++, x: 42 + Math.random() * 16, y: 82, speed: 0, kind: 'bonus' },
        ]);
      }
    }
  };

  const popBubble = (entity: Entity) => {
    setEntities((prev) => prev.filter((e) => e.id !== entity.id));
    setCombo((c) => c + 1);
    setScore((s) => s + (entity.kind === 'bonus' ? 50 : 15));
    flash('good');
  };

  const lanePct = (l: number) => (l === 0 ? 19 : l === 1 ? 50 : 81);

  return (
    <div className={`realm-game-shell${hitFlash ? ` realm-flash-${hitFlash}` : ''}`}>
      {/* Authentic scene backdrop straight from Video 2 */}
      <img src={game.sceneSrc} alt="" className="realm-game-bg" draggable={false} />
      <div className="realm-game-scrim" />

      {/* Top HUD */}
      <div className="realm-hud">
        <button type="button" className="realm-pill-btn" onClick={onBackToHub}>
          <ArrowLeft size={15} />
          Games
        </button>

        <div className="realm-hud-stats">
          <span className="realm-stat tabular-nums">
            <Trophy size={13} className="text-amber-300" />
            {score}
          </span>
          <span className="realm-stat tabular-nums">{timeLeft}s</span>
          <span className="realm-stat" aria-label={`${lives} lives left`}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                size={13}
                className={i < lives ? 'fill-rose-500 text-rose-500' : 'text-white/25'}
              />
            ))}
          </span>
        </div>
      </div>

      {/* Playable Arena */}
      <div
        ref={arenaRef}
        className="realm-arena"
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'mouse') {
            handlePointerMove(e.clientX);
          }
        }}
        onPointerDown={(e) => handleArenaTap(e.clientX)}
      >
        {/* Falling / Lane Entities */}
        {(game.id === 'sun-stomp' ||
          game.id === 'shroom-dash' ||
          game.id === 'castle-run' ||
          game.id === 'bridge-zap') && (
          <>
            {(game.id === 'shroom-dash' || game.id === 'castle-run') && (
              <div className="realm-lane-guides" aria-hidden="true">
                <div className="realm-lane-line" />
                <div className="realm-lane-line" />
              </div>
            )}

            {entities.map((e) => {
              const x =
                game.id === 'shroom-dash' || game.id === 'castle-run'
                  ? lanePct(e.x)
                  : e.x;
              const imgSrc =
                game.id === 'sun-stomp'
                  ? e.kind === 'bad'
                    ? '/assets/realm/sprite-redsun.jpg'
                    : null
                  : game.id === 'shroom-dash'
                    ? e.kind === 'bad'
                      ? '/assets/realm/sprite-goblin.jpg'
                      : null
                    : game.id === 'castle-run'
                      ? e.kind === 'bad'
                        ? '/assets/realm/sprite-redsun.jpg'
                        : null
                      : e.kind === 'bonus'
                        ? '/assets/realm/sprite-sun.jpg'
                        : '/assets/realm/sprite-king.jpg';

              return (
                <div
                  key={e.id}
                  className={`realm-entity ${
                    e.kind === 'bad' ? 'realm-entity-bad' : 'realm-entity-good'
                  }`}
                  style={{ left: `${x}%`, top: `${e.y}%` }}
                >
                  {imgSrc ? (
                    <img src={imgSrc} alt="" className="realm-sprite-round" draggable={false} />
                  ) : (
                    <span className="realm-orb-good">
                      {game.id === 'shroom-dash' ? '✿' : game.id === 'castle-run' ? '★' : '✦'}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Wizard Lightning Bolts */}
            {game.id === 'bridge-zap' &&
              bolts.map((b) => (
                <div
                  key={b.id}
                  className="realm-bolt"
                  style={{ left: `${b.x}%`, top: `${b.y}%` }}
                />
              ))}

            {/* Player Sprite */}
            <div
              className="realm-player"
              style={{
                left: `${
                  game.id === 'shroom-dash' || game.id === 'castle-run'
                    ? lanePct(lane)
                    : playerX
                }%`,
              }}
            >
              <img
                src={
                  game.id === 'castle-run'
                    ? '/assets/realm/sprite-wizard.jpg'
                    : game.spriteSrc
                }
                alt=""
                className="realm-player-sprite"
                draggable={false}
                style={{ borderColor: game.accent }}
              />
            </div>
          </>
        )}

        {/* Cauldron Stir: Tap bubbles rapidly */}
        {game.id === 'cauldron-stir' && (
          <>
            {combo > 1 && (
              <div className="realm-combo-badge tabular-nums">{combo}x BREW</div>
            )}
            {entities.map((e) => {
              const pctLeft = Math.max(0, 1 - (e.life ?? 0) / (e.maxLife ?? 2));
              return (
                <button
                  key={e.id}
                  type="button"
                  onPointerDown={(ev) => {
                    ev.stopPropagation();
                    popBubble(e);
                  }}
                  aria-label="Pop potion bubble"
                  className={`realm-bubble${e.kind === 'bonus' ? ' realm-bubble-bonus' : ''}`}
                  style={{
                    left: `${e.x}%`,
                    top: `${e.y}%`,
                    width: e.size ?? 64,
                    height: e.size ?? 64,
                    transform: `translate(-50%, -50%) scale(${0.82 + (1 - pctLeft) * 0.28})`,
                  }}
                >
                  {e.kind === 'bonus' ? (
                    <img
                      src="/assets/realm/sprite-goblin.jpg"
                      alt=""
                      className="w-full h-full object-cover rounded-full"
                      draggable={false}
                    />
                  ) : (
                    <span className="realm-bubble-shine" />
                  )}
                </button>
              );
            })}
          </>
        )}

        {/* King's Trial: Feed when GOLD, freeze when RED */}
        {game.id === 'kings-trial' && (
          <div className="realm-king-stage">
            <div className={`realm-king-frame${kingChomp ? ' realm-king-chomp' : ' realm-king-open'}`}>
              <img
                src="/assets/realm/sprite-king.jpg"
                alt="Demon King"
                className="w-full h-full object-cover rounded-full"
                draggable={false}
              />
            </div>
            <div className={`realm-king-signal${kingChomp ? ' is-chomp' : ' is-open'}`}>
              {kingChomp ? 'HOLD — CHOMP!' : 'TAP TO FEED GEM!'}
            </div>
            {entities.map((e) => (
              <div
                key={e.id}
                className="realm-gem-fly"
                style={{ left: `${e.x}%`, top: `${e.y}%` }}
              >
                ◆
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Start Overlay */}
      {status === 'ready' && (
        <div className="realm-modal-scrim">
          <div className="realm-modal-card">
            <img
              src={game.spriteSrc}
              alt=""
              className="w-24 h-24 rounded-full object-cover border-2 mx-auto shadow-lg"
              style={{ borderColor: game.accent }}
            />
            <h2 className="text-2xl font-bold text-white mt-3">{game.title}</h2>
            <p className="text-xs uppercase tracking-widest mt-0.5" style={{ color: game.accent }}>
              {game.subtitle}
            </p>
            <p className="text-sm text-white/85 mt-3 leading-relaxed">{game.howTo}</p>
            {bestScore > 0 && (
              <div className="text-xs text-amber-300 mt-2 tabular-nums">Best: {bestScore}</div>
            )}
            <button
              type="button"
              onClick={startGame}
              className="realm-cta-btn mt-4"
              style={{ background: game.accent }}
            >
              <Play size={16} fill="currentColor" />
              Play
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {status === 'over' && (
        <div className="realm-modal-scrim">
          <div className="realm-modal-card">
            <h2 className="text-2xl font-bold text-white">Round Over</h2>
            <div className="text-4xl font-extrabold text-amber-300 mt-2 tabular-nums">{score}</div>
            <div className="text-xs text-white/75 mt-1 tabular-nums">
              Best: {Math.max(bestScore, score)}
            </div>
            <div className="flex gap-2.5 justify-center mt-5 flex-wrap">
              <button type="button" onClick={startGame} className="realm-cta-btn" style={{ background: game.accent }}>
                <RotateCcw size={15} />
                Retry
              </button>
              <button type="button" onClick={onNextGame} className="realm-pill-btn min-h-[42px] px-4">
                Next Game
              </button>
              <button type="button" onClick={onBackToHub} className="realm-pill-btn min-h-[42px] px-4">
                All Games
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
