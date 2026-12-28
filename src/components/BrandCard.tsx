import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getFallbackArtwork } from '../data/devices';
import { useBrandImages } from '../hooks/useBrandImages';
import { useCutoutImage } from '../hooks/useCutoutImage';

interface BrandCardProps {
  brand: string;
  category: string;
  selected: boolean;
  onSelect: () => void;
}

export function BrandCard({ brand, category, selected, onSelect }: BrandCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  const { status, images } = useBrandImages(brand, category, visible);
  const fallbackSrc = getFallbackArtwork(brand, category);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    setImgIndex(0);
    setExhausted(false);
  }, [images]);

  const currentImg = !exhausted ? images[imgIndex] : undefined;
  const displaySrc = currentImg?.url ?? fallbackSrc;
  const showingRealPhoto = Boolean(currentImg?.url);
  const { src: cutoutSrc, ready: cutoutReady } = useCutoutImage(
    showingRealPhoto ? displaySrc : fallbackSrc
  );
  const renderedSrc = showingRealPhoto ? cutoutSrc : fallbackSrc;

  useEffect(() => {
    setImgLoaded(false);
  }, [renderedSrc]);

  const handleImgError = () => {
    if (imgIndex < images.length - 1) {
      setImgIndex((prev) => prev + 1);
    } else {
      setExhausted(true);
      setImgLoaded(true);
    }
  };

  const showShimmer = status === 'loading' || (showingRealPhoto && !cutoutReady);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`product-card${selected ? ' product-card-selected' : ''}`}
    >
      <div
        className={`relative w-full aspect-square rounded-lg overflow-hidden flex items-center justify-center p-2 ${
          showShimmer ? 'img-shimmer' : 'studio-stage'
        }`}
      >
        {renderedSrc && (
          <img
            src={renderedSrc}
            alt={brand}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={handleImgError}
            className={`w-full h-full object-contain transition-opacity duration-200 ${
              imgLoaded || !showingRealPhoto ? 'opacity-100' : 'opacity-0'
            } ${showingRealPhoto ? 'vape-cutout' : 'opacity-80 scale-90'}`}
          />
        )}
        {selected && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#ff9d3b] text-[#1a0b05] flex items-center justify-center shadow"
          >
            <Check size={14} strokeWidth={3} />
          </span>
        )}
      </div>

      <div className="pt-2 px-0.5 min-w-0">
        <div className="text-[13px] leading-snug font-semibold text-[#fff1cf] truncate">
          {brand}
        </div>
        <div className="text-[11px] leading-tight text-[#d9c3a3]/75 truncate mt-0.5">
          {currentImg?.source || (status === 'loading' ? 'Finding photo…' : category)}
        </div>
      </div>
    </button>
  );
}
