import { useCallback, useEffect, useRef, useState } from 'react';

export const TGIF_SRC = '/assets/aistudio/TGIF_03d20137.jpeg';

interface TgifPopupProps {
  visible: boolean;
  position: { xPct: number; yPct: number; rotate: number };
  onDismiss: () => void;
}

export function TgifPopup({ visible, position, onDismiss }: TgifPopupProps) {
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [exiting, setExiting] = useState(false);
  const isDraggingRef = useRef(false);
  const startPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!visible) {
      setOffset({ x: 0, y: 0 });
      setExiting(false);
      isDraggingRef.current = false;
      movedRef.current = false;
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const triggerDismiss = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      onDismiss();
    }, 240);
  }, [exiting, onDismiss]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (exiting) return;
      isDraggingRef.current = true;
      movedRef.current = false;
      startPointerRef.current = { x: e.clientX, y: e.clientY };
      startOffsetRef.current = { ...offset };
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    },
    [exiting, offset]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - startPointerRef.current.x;
    const dy = e.clientY - startPointerRef.current.y;
    if (Math.hypot(dx, dy) > 5) {
      movedRef.current = true;
    }
    setOffset({
      x: startOffsetRef.current.x + dx,
      y: startOffsetRef.current.y + dy,
    });
  }, []);

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (!movedRef.current) {
        triggerDismiss();
      }
    },
    [triggerDismiss]
  );

  if (!visible) return null;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Dismiss TGIF Thank god I'm faded"
      className={`tgif-popup${exiting ? ' tgif-exiting' : ''}`}
      style={{
        left: `calc(${position.xPct}% + ${offset.x}px)`,
        top: `calc(${position.yPct}% + ${offset.y}px)`,
        ['--tgif-rot' as string]: `${position.rotate}deg`,
        cursor: 'grab',
        touchAction: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          triggerDismiss();
        }
      }}
    >
      <img
        src={TGIF_SRC}
        alt="TGIF Thank god I'm faded"
        className="tgif-img"
        draggable={false}
      />
    </div>
  );
}
