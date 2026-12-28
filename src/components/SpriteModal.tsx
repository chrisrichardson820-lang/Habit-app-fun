import { Check, Lock, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  getSpriteById,
  getSpriteSheetStyle,
  SPRITES,
  type SpriteDef,
} from '../data/sprites';

interface SpriteModalProps {
  open: boolean;
  onClose: () => void;
  unlockedIds: string[];
  activeSpriteId: string;
  onSelectSprite: (id: string) => void;
}

export function SpriteModal({
  open,
  onClose,
  unlockedIds,
  activeSpriteId,
  onSelectSprite,
}: SpriteModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const unlockedSet = new Set(unlockedIds);
  const activeSprite: SpriteDef = getSpriteById(activeSpriteId);
  const activeUnlocked = unlockedSet.has(activeSprite.id);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 14,
          background: 'rgba(6, 4, 14, 0.7)',
          backdropFilter: 'blur(4px)',
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sprite collection"
        className="steampunk-panel sprite-modal"
      >
        <div className="sprite-modal-header">
          <div className="min-w-0">
            <h2 className="catalog-title text-lg font-bold text-[#ffb347] m-0 leading-tight">
              Sprite Deck
            </h2>
            <div className="text-xs text-[#d9c3a3]/80 mt-0.5 tabular-nums">
              {unlockedSet.size} / {SPRITES.length} unlocked · explore vapes in the menu to unlock more
            </div>
          </div>
          <button
            type="button"
            className="brass-btn min-h-[36px] px-2.5"
            onClick={onClose}
            aria-label="Close sprite menu"
          >
            <X size={15} />
            Close
          </button>
        </div>

        {/* Active Sprite Effect Text Box */}
        <div className="sprite-active-box">
          <div
            className="sprite-cell-thumb shrink-0 w-16 h-16 rounded-xl"
            style={{
              ...getSpriteSheetStyle(activeSprite),
              borderColor: activeSprite.accent,
              boxShadow: `0 0 16px ${activeSprite.accent}44`,
            }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#fff1cf]">
                {activeSprite.name}
              </span>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{
                  background: `${activeSprite.accent}24`,
                  color: activeSprite.accent,
                  border: `1px solid ${activeSprite.accent}66`,
                }}
              >
                {activeSprite.effectName}
              </span>
            </div>
            <p className="text-xs text-[#f1e5cf]/90 leading-relaxed mt-1 m-0">
              {activeUnlocked ? activeSprite.effectText : activeSprite.hint}
            </p>
          </div>
        </div>

        {/* 20-Sprite Grid */}
        <div className="sprite-grid-scroll">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {SPRITES.map((sprite) => {
              const unlocked = unlockedSet.has(sprite.id);
              const equipped = sprite.id === activeSpriteId;

              return (
                <button
                  key={sprite.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) onSelectSprite(sprite.id);
                  }}
                  aria-pressed={equipped}
                  className={`sprite-card${equipped ? ' sprite-card-active' : ''}${
                    unlocked ? '' : ' sprite-card-locked'
                  }`}
                >
                  <div className="relative flex justify-center">
                    <div
                      className={`sprite-cell-thumb w-20 h-20 rounded-xl${
                        unlocked ? '' : ' sprite-silhouette'
                      }`}
                      style={{
                        ...getSpriteSheetStyle(sprite),
                        borderColor: equipped
                          ? sprite.accent
                          : unlocked
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(255,255,255,0.08)',
                      }}
                    />
                    {!unlocked && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="w-8 h-8 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white/80">
                          <Lock size={14} />
                        </span>
                      </span>
                    )}
                    {equipped && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-[#120904] shadow"
                        style={{ background: sprite.accent }}
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <div className="mt-2 text-center min-w-0">
                    <div className="text-[12px] font-bold text-[#fff1cf] truncate">
                      {unlocked ? sprite.name : '???'}
                    </div>
                    <div
                      className="text-[10px] font-semibold mt-0.5 truncate"
                      style={{ color: unlocked ? sprite.accent : 'rgba(217,195,163,0.55)' }}
                    >
                      {unlocked ? sprite.effectName : sprite.theme}
                    </div>
                  </div>

                  {/* Dedicated text box shown ONLY once the sprite is unlocked */}
                  {unlocked ? (
                    <div className="sprite-effect-textbox">
                      {sprite.effectText}
                    </div>
                  ) : (
                    <div className="sprite-locked-hint">
                      {sprite.hint}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
