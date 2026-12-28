import { useCallback, useEffect, useState } from 'react';

export interface BrandImageItem {
  url: string;
  title: string;
  source: string;
}

export interface BrandImageState {
  status: 'idle' | 'loading' | 'ready' | 'empty';
  images: BrandImageItem[];
}

const memoryCache = new Map<string, BrandImageItem[]>();
const pendingMap = new Map<string, Promise<BrandImageItem[]>>();

function makeKey(brand: string, category: string) {
  return `${brand.toLowerCase()}::${category.toLowerCase()}`;
}

async function fetchBrandImageList(
  brand: string,
  category: string,
  refresh = false
): Promise<BrandImageItem[]> {
  const key = makeKey(brand, category);
  if (!refresh) {
    const hit = memoryCache.get(key);
    if (hit && hit.length > 0) return hit;
    const inflight = pendingMap.get(key);
    if (inflight) return inflight;
  }

  const job = (async () => {
    try {
      const params = new URLSearchParams({
        brand,
        category,
        ...(refresh ? { refresh: '1' } : {}),
      });
      const res = await fetch(`/api/brand-image?${params.toString()}`);
      if (!res.ok) return [];
      const data = (await res.json()) as { images?: BrandImageItem[] };
      const images = Array.isArray(data.images) ? data.images : [];
      if (images.length > 0) {
        memoryCache.set(key, images);
      }
      return images;
    } catch {
      return [];
    } finally {
      pendingMap.delete(key);
    }
  })();

  pendingMap.set(key, job);
  return job;
}

export function useBrandImages(
  brand: string,
  category: string,
  enabled = true
): BrandImageState & { refresh: () => void } {
  const key = makeKey(brand, category);
  const [state, setState] = useState<BrandImageState>(() => {
    const cached = memoryCache.get(key);
    if (cached && cached.length > 0) {
      return { status: 'ready', images: cached };
    }
    return { status: enabled ? 'loading' : 'idle', images: [] };
  });

  useEffect(() => {
    if (!enabled || !brand.trim()) return;
    let cancelled = false;
    const cached = memoryCache.get(key);
    if (cached && cached.length > 0) {
      setState({ status: 'ready', images: cached });
      return;
    }
    setState({ status: 'loading', images: [] });
    fetchBrandImageList(brand, category, false).then((images) => {
      if (cancelled) return;
      setState({ status: images.length > 0 ? 'ready' : 'empty', images });
    });
    return () => {
      cancelled = true;
    };
  }, [brand, category, enabled, key]);

  const refresh = useCallback(() => {
    if (!brand.trim()) return;
    setState({ status: 'loading', images: [] });
    fetchBrandImageList(brand, category, true).then((images) => {
      setState({ status: images.length > 0 ? 'ready' : 'empty', images });
    });
  }, [brand, category]);

  return { ...state, refresh };
}
