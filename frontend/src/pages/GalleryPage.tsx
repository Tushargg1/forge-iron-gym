import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import BrandLoader from '../components/BrandLoader';
import BlurFade from '../components/BlurFade';

export default function GalleryPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => {
    apiFetch<{ settings: any }>('/public/overview')
      .then((res) => setSettings(res.settings))
      .finally(() => setLoading(false));
  }, []);

  const images = settings?.galleryImages || [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader gymName={settings?.gymName} openHours={settings?.openHours} />

      <main className="container page-main" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <span className="badge badge-accent">Facility Tour</span>
          <h1 style={{ fontFamily: 'var(--font-slab)', fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 400, textTransform: 'uppercase', marginTop: 8 }}>
            Club Facilities &amp; Training Zones
          </h1>
          <div className="accent-rule" />
          <p style={{ color: 'var(--text-secondary)', maxWidth: '60ch' }}>
            Explore all {images.length} training floors, lifting platforms, conditioning turf, combat studio, and recovery zones. Tap any photo to enlarge.
          </p>
        </div>

        {loading ? (
          <BrandLoader label="Loading Gym Gallery" sublabel="Preparing high-resolution facility photos..." />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
              gap: 18,
            }}
          >
            {images.map((img: any, idx: number) => (
              <BlurFade key={img.id} delay={0.05 + idx * 0.07} offset={16}>
                <button
                  type="button"
                  onClick={() => setSelected(img)}
                  className="panel panel-interactive"
                  style={{ width: '100%', height: '100%', overflow: 'hidden', textAlign: 'left', padding: 0, display: 'flex', flexDirection: 'column' }}
                >
                  <img
                    src={img.url}
                    alt={img.title}
                    style={{ width: '100%', height: 230, objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{ padding: 18 }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{img.title}</h2>
                    {img.caption && (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {img.caption}
                      </p>
                    )}
                  </div>
                </button>
              </BlurFade>
            ))}
          </div>
        )}
      </main>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            backgroundColor: 'rgba(10, 12, 16, 0.9)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <button
            type="button"
            aria-label="Close expanded photo"
            onClick={() => setSelected(null)}
            style={{
              position: 'fixed',
              top: 16,
              right: 16,
              zIndex: 96,
              width: 38,
              height: 38,
              borderRadius: '50%',
              backgroundColor: 'rgba(15, 17, 21, 0.78)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              display: 'grid',
              placeItems: 'center',
              padding: 0,
            }}
          >
            <X size={18} />
          </button>

          <img
            src={selected.url}
            alt={selected.title}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '94vw',
              maxHeight: '88vh',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
              display: 'block',
            }}
          />
        </div>
      )}
    </div>
  );
}
