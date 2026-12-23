import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import BrandLoader from '../components/BrandLoader';
import Masonry, { type MasonryItem } from '../components/official/Masonry';

// Varied aspect ratios create an editorial burst masonry layout
const MASONRY_RATIOS: Array<{ width: number; height: number }> = [
  { width: 4, height: 5 },
  { width: 4, height: 3 },
  { width: 3, height: 4 },
  { width: 16, height: 10 },
  { width: 1, height: 1 },
  { width: 4, height: 5 },
  { width: 3, height: 2 },
  { width: 4, height: 6 },
];

export default function GalleryPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ settings: any }>('/public/overview')
      .then((res) => setSettings(res.settings))
      .finally(() => setLoading(false));
  }, []);

  const images = settings?.galleryImages || [];

  const masonryItems: MasonryItem[] = useMemo(
    () =>
      images.map((img: any, idx: number) => {
        const ratio = MASONRY_RATIOS[idx % MASONRY_RATIOS.length];
        return {
          id: img.id || `gallery-${idx}`,
          img: img.url,
          width: ratio.width,
          height: ratio.height,
          title: img.title,
          description: img.caption,
          alt: img.title || 'FORGE & IRON facility photo',
        };
      }),
    [images]
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader gymName={settings?.gymName} openHours={settings?.openHours} />

      <main className="container page-main" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <span className="badge badge-accent">Facility Tour</span>
          <h1
            style={{
              fontFamily: 'var(--font-slab)',
              fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)',
              fontWeight: 400,
              textTransform: 'uppercase',
              marginTop: 8,
            }}
          >
            Club Facilities &amp; Training Zones
          </h1>
          <div className="accent-rule" />
          <p style={{ color: 'var(--text-secondary)', maxWidth: '60ch' }}>
            Explore all {images.length} training floors, lifting platforms, conditioning turf, combat studio, and
            recovery zones in full color. Tap any photo to enlarge.
          </p>
        </div>

        {loading ? (
          <BrandLoader label="Loading Gym Gallery" sublabel="Preparing high-resolution facility photos..." />
        ) : (
          <Masonry
            items={masonryItems}
            columns="auto"
            columnWidth={240}
            gap={12}
            radius={14}
            animateFrom="center"
            stagger={0.03}
            duration={0.8}
            bounce={0.35}
            blurToFocus
            hoverEffect="zoom"
            focusOnHover={false}
            captions="hover"
            lightbox
          />
        )}
      </main>
    </div>
  );
}
