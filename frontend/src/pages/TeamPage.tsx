import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import TrainerShowcase from '../components/TrainerShowcase';
import BrandLoader from '../components/BrandLoader';

export default function TeamPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ settings: any }>('/public/overview')
      .then((res) => setSettings(res.settings))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader gymName={settings?.gymName} openHours={settings?.openHours} />

      <main className="container" style={{ padding: '40px 24px 72px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <span className="badge badge-accent">Coaching Roster</span>
            <h1 style={{ fontFamily: 'var(--font-slab)', fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 400, textTransform: 'uppercase', marginTop: 8 }}>
              Certified Coaches &amp; Trainers
            </h1>
            <div className="accent-rule" />
            <p style={{ color: 'var(--text-secondary)', maxWidth: '60ch' }}>
              Every coach ID card displays live shift timings, credentials, and anonymous active-member ratings.
            </p>
          </div>
          <Link to="/portal?tab=pt" className="btn btn-primary btn-sm">
            Book 1-on-1 PT Slot
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <BrandLoader label="Loading Coaching Team" sublabel="Fetching coach IDs, timings, and ratings..." />
        ) : (
          <TrainerShowcase trainers={settings?.trainers || []} />
        )}
      </main>
    </div>
  );
}
