import {
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BRAND_CATEGORIES,
  CATEGORY_SHORT_LABELS,
  type DeviceItem,
  getFallbackArtwork,
  getRealQueryForDevice,
  SIZES,
} from '../data/devices';
import { type BrandImageItem, useBrandImages } from '../hooks/useBrandImages';
import { useCutoutImage } from '../hooks/useCutoutImage';
import { BrandCard } from './BrandCard';
import { ModeToggle, type VisualMode } from './ModeToggle';

function DeviceCutoutThumb({
  device,
  visualMode,
}: {
  device: DeviceItem;
  visualMode: VisualMode;
}) {
  const realQuery =
    visualMode === 'realistic' ? getRealQueryForDevice(device.id) : null;
  const { images } = useBrandImages(
    realQuery?.brand ?? '',
    realQuery?.category ?? '',
    Boolean(realQuery)
  );
  const candidateSrc =
    realQuery && images[0]?.url ? images[0].url : device.src;
  const { src: cutoutSrc, ready } = useCutoutImage(candidateSrc);
  if (!ready && !cutoutSrc) return null;
  return (
    <img
      src={cutoutSrc || candidateSrc}
      alt={device.label}
      referrerPolicy="no-referrer"
      className="w-full h-full object-contain vape-cutout"
    />
  );
}

interface DeviceDrawerProps {
  open: boolean;
  onClose: () => void;
  brand: string;
  category: string;
  size: string;
  selectionMode: 'brand' | 'device';
  onSelectBrand: (brand: string, category: string) => void;
  onSelectSize: (size: string) => void;
  devices: DeviceItem[];
  pickedDeviceId: string;
  onPickDevice: (id: string) => void;
  onUploadPhoto: (dataUrl: string) => void;
  activeBrandImages: BrandImageItem[];
  activeBrandStatus: 'idle' | 'loading' | 'ready' | 'empty';
  activePhotoIndex: number;
  onChangePhotoIndex: (idx: number) => void;
  onRefreshActivePhoto: () => void;
  activeImageSrc: string;
  busy: boolean;
  visualMode: VisualMode;
  onChangeVisualMode: (mode: VisualMode) => void;
  onPreviewApril20: () => void;
}

const ALL_TAB = '__ALL__';
const MINE_TAB = '__MINE__';

export function DeviceDrawer({
  open,
  onClose,
  brand,
  category,
  size,
  selectionMode,
  onSelectBrand,
  onSelectSize,
  devices,
  pickedDeviceId,
  onPickDevice,
  onUploadPhoto,
  activeBrandImages,
  activeBrandStatus,
  activePhotoIndex,
  onChangePhotoIndex,
  onRefreshActivePhoto,
  activeImageSrc,
  busy,
  visualMode,
  onChangeVisualMode,
  onPreviewApril20,
}: DeviceDrawerProps) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);
  const [customBrand, setCustomBrand] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const query = search.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (activeTab === MINE_TAB) return [];
    return Object.entries(BRAND_CATEGORIES)
      .filter(([cat]) => activeTab === ALL_TAB || cat === activeTab)
      .map(([cat, items]) => ({
        cat,
        items: query
          ? items.filter(
              (item) =>
                item.toLowerCase().includes(query) || cat.toLowerCase().includes(query)
            )
          : items,
      }))
      .filter(({ items }) => items.length > 0);
  }, [activeTab, query]);

  const filteredDevices = useMemo(() => {
    if (activeTab !== ALL_TAB && activeTab !== MINE_TAB) return [];
    if (!query) return devices;
    return devices.filter(
      (d) =>
        d.label.toLowerCase().includes(query) || d.group.toLowerCase().includes(query)
    );
  }, [activeTab, devices, query]);

  const totalMatches =
    filteredCategories.reduce((sum, g) => sum + g.items.length, 0) +
    filteredDevices.length;

  if (!open) return null;

  const activeDeviceLabel =
    selectionMode === 'device'
      ? devices.find((d) => d.id === pickedDeviceId)?.label ?? 'My black one'
      : brand;

  const activeMetaText =
    selectionMode === 'device'
      ? `Saved device · ${size}`
      : `${category} · ${size}`;

  const canCyclePhotos = selectionMode === 'brand' && activeBrandImages.length > 1;
  const activeCandidate =
    selectionMode === 'brand' ? activeBrandImages[activePhotoIndex] : undefined;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 360 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      onUploadPhoto(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
    e.target.value = '';
  };

  const handleUseCustomBrand = () => {
    const trimmed = customBrand.trim();
    if (!trimmed) return;
    onSelectBrand(trimmed, 'Custom');
    setCustomBrand('');
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 8,
          background: 'rgba(10, 4, 16, 0.58)',
          backdropFilter: 'blur(3px)',
        }}
      />

      <nav
        id="dr"
        className="steampunk-panel catalog-drawer"
        aria-label="Device catalog"
      >
        {/* Header */}
        <div className="catalog-header">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <h1 className="catalog-title text-xl font-bold text-[#ffb347] tracking-tight m-0 truncate">
              {visualMode === 'realistic' ? 'Device library' : 'Device catalog'}
            </h1>
            <button
              type="button"
              className="brass-btn min-h-[38px]"
              onClick={onClose}
              aria-label="Close menu"
            >
              <X size={15} />
              Close
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 mb-2.5">
            <ModeToggle mode={visualMode} onChange={onChangeVisualMode} />
            <button
              type="button"
              className="brass-btn brass-btn-active min-h-[36px] px-3 text-xs"
              onClick={onPreviewApril20}
              aria-label="Preview April 20th surprise"
            >
              4/20
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#d9c3a3]/60 pointer-events-none"
              />
              <input
                type="search"
                className="catalog-input w-full pl-9 pr-8"
                placeholder="Search brands…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search brands"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#d9c3a3]/75 hover:text-[#fff1cf]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              id="sz"
              className="catalog-select shrink-0"
              aria-label="Select size"
              value={size}
              onChange={(e) => onSelectSize(e.target.value)}
            >
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Single-line Category Filter Strip */}
        <div className="catalog-tabs" role="tablist" aria-label="Filter by category">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === ALL_TAB}
            className={`brass-btn text-xs min-h-[34px] px-3 ${
              activeTab === ALL_TAB ? 'brass-btn-active' : 'brass-btn-dark'
            }`}
            onClick={() => setActiveTab(ALL_TAB)}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === MINE_TAB}
            className={`brass-btn text-xs min-h-[34px] px-3 ${
              activeTab === MINE_TAB ? 'brass-btn-active' : 'brass-btn-dark'
            }`}
            onClick={() => setActiveTab(MINE_TAB)}
          >
            Saved
          </button>
          {Object.keys(BRAND_CATEGORIES).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeTab === cat}
              className={`brass-btn text-xs min-h-[34px] px-3 ${
                activeTab === cat ? 'brass-btn-active' : 'brass-btn-dark'
              }`}
              onClick={() => setActiveTab(cat)}
            >
              {CATEGORY_SHORT_LABELS[cat] || cat}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="catalog-scroll">
          {/* Active Selection Studio Preview */}
          <section className="mb-5 p-3 rounded-xl border border-[#d9a95c]/35 bg-[#190c06]/65 flex gap-3.5 items-center">
            <div
              className={`w-24 h-24 rounded-lg shrink-0 overflow-hidden flex items-center justify-center p-2 ${
                (selectionMode === 'brand' && activeBrandStatus === 'loading') || !activeImageSrc
                  ? 'img-shimmer'
                  : 'studio-stage'
              }`}
            >
              <img
                src={activeImageSrc || getFallbackArtwork(brand, category)}
                alt={activeDeviceLabel}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallback = getFallbackArtwork(brand, category);
                  if (e.currentTarget.src !== fallback) {
                    e.currentTarget.src = fallback;
                  }
                }}
                className="w-full h-full object-contain vape-cutout"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-[#ffb347] mb-0.5">Selected</div>
              <div className="text-base font-bold text-[#fff1cf] truncate leading-tight">
                {activeDeviceLabel}
              </div>
              <div className="text-xs text-[#d9c3a3]/80 truncate mt-0.5">
                {activeMetaText}
              </div>
              {activeCandidate?.source && (
                <div className="text-[11px] text-[#d9c3a3]/60 truncate mt-0.5">
                  Photo from {activeCandidate.source}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {canCyclePhotos && (
                  <>
                    <button
                      type="button"
                      className="brass-btn brass-btn-dark min-h-[30px] px-2 py-1 text-xs"
                      aria-label="Previous photo"
                      onClick={() =>
                        onChangePhotoIndex(
                          (activePhotoIndex - 1 + activeBrandImages.length) %
                            activeBrandImages.length
                        )
                      }
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="text-[11px] text-[#d9c3a3] tabular-nums px-0.5">
                      {activePhotoIndex + 1}/{activeBrandImages.length}
                    </span>
                    <button
                      type="button"
                      className="brass-btn brass-btn-dark min-h-[30px] px-2 py-1 text-xs"
                      aria-label="Next photo"
                      onClick={() =>
                        onChangePhotoIndex(
                          (activePhotoIndex + 1) % activeBrandImages.length
                        )
                      }
                    >
                      <ChevronRight size={14} />
                    </button>
                  </>
                )}

                {selectionMode === 'brand' && (
                  <button
                    type="button"
                    className="brass-btn brass-btn-dark min-h-[30px] px-2.5 py-1 text-xs"
                    disabled={activeBrandStatus === 'loading'}
                    onClick={onRefreshActivePhoto}
                    aria-label="Refresh product photo"
                  >
                    <RefreshCw
                      size={12}
                      className={activeBrandStatus === 'loading' ? 'animate-spin' : ''}
                    />
                    Refresh
                  </button>
                )}

                <button
                  type="button"
                  className="brass-btn brass-btn-dark min-h-[30px] px-2.5 py-1 text-xs"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={12} />
                  Upload
                </button>
                <input
                  ref={fileInputRef}
                  id="up"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </section>

          {/* Saved Devices / Custom Uploads */}
          {filteredDevices.length > 0 && (
            <section className="mb-5">
              <div className="section-heading">
                <span>Saved & classics</span>
                <span className="text-xs font-normal text-[#d9c3a3]/70 tabular-nums">
                  {filteredDevices.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {filteredDevices.map((device) => {
                  const isSelected =
                    selectionMode === 'device' && device.id === pickedDeviceId;
                  return (
                    <button
                      key={device.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        if (!busy) {
                          onPickDevice(device.id);
                          onClose();
                        }
                      }}
                      className={`product-card${isSelected ? ' product-card-selected' : ''}`}
                    >
                      <div className="relative w-full aspect-square rounded-lg overflow-hidden studio-stage flex items-center justify-center p-2">
                        <DeviceCutoutThumb device={device} visualMode={visualMode} />
                        {isSelected && (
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
                          {device.label}
                        </div>
                        <div className="text-[11px] leading-tight text-[#d9c3a3]/75 truncate mt-0.5">
                          {device.group}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Brand Categories with Real-Life Photos */}
          {filteredCategories.map(({ cat, items }) => (
            <section key={cat} className="mb-5">
              <div className="section-heading">
                <span>{cat}</span>
                <span className="text-xs font-normal text-[#d9c3a3]/70 tabular-nums">
                  {items.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {items.map((item) => (
                  <BrandCard
                    key={`${cat}-${item}`}
                    brand={item}
                    category={cat}
                    selected={
                      selectionMode === 'brand' &&
                      item === brand &&
                      cat === category
                    }
                    onSelect={() => {
                      if (!busy) {
                        onSelectBrand(item, cat);
                        onClose();
                      }
                    }}
                  />
                ))}
              </div>
            </section>
          ))}

          {totalMatches === 0 && (
            <div className="text-center py-8 text-[#d9c3a3]/80 text-sm">
              No brands match &ldquo;{search}&rdquo;. Add it below to look up its photo.
            </div>
          )}

          {/* Custom Brand Entry */}
          <section className="mt-4 pt-4 border-t border-[#d9a95c]/30">
            <div className="text-sm font-semibold text-[#ffb347] mb-2">
              Custom brand
            </div>
            <div className="flex items-center gap-2">
              <input
                id="own"
                type="text"
                className="catalog-input flex-1 min-w-0"
                placeholder="Type any brand name…"
                value={customBrand}
                onChange={(e) => setCustomBrand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleUseCustomBrand();
                }}
              />
              <button
                type="button"
                id="add"
                className="brass-btn brass-btn-active min-h-[40px]"
                onClick={handleUseCustomBrand}
              >
                Use it
              </button>
            </div>
          </section>
        </div>
      </nav>
    </>
  );
}
