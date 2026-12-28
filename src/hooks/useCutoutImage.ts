import { useEffect, useState } from 'react';
import { getCachedCutoutImage, getCutoutImage } from '../utils/cutout';

export function useCutoutImage(src: string): { src: string; ready: boolean } {
  const [resolved, setResolved] = useState<{ forSrc: string; url: string } | null>(() => {
    const cached = getCachedCutoutImage(src);
    return cached !== null ? { forSrc: src, url: cached } : null;
  });

  const syncCached = getCachedCutoutImage(src);

  useEffect(() => {
    if (!src || src.startsWith('data:image/svg+xml')) return;
    if (getCachedCutoutImage(src) !== null) return;

    let cancelled = false;
    getCutoutImage(src).then((cutoutUrl) => {
      if (!cancelled) {
        setResolved({ forSrc: src, url: cutoutUrl });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src]);

  if (syncCached !== null) {
    return { src: syncCached, ready: true };
  }
  if (resolved && resolved.forSrc === src) {
    return { src: resolved.url, ready: true };
  }
  return { src: '', ready: false };
}
