import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';

export default function AboutPage() {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    apiFetch<{ settings: any }>('/public/overview')
      .then((res) => setSettings(res.settings))
      .catch(() => {});
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader gymName={settings?.gymName} openHours={settings?.openHours} />

      <main className="container" style={{ padding: '40px 24px 72px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: 28,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge badge-accent">Est. 2024 · Indiranagar, Bengaluru</span>
            <h1 style={{ fontFamily: 'var(--font-slab)', fontSize: 'clamp(1.9rem, 3.8vw, 2.8rem)', fontWeight: 400, textTransform: 'uppercase' }}>
              Built for Lifters Who Respect the Craft
            </h1>
            <div className="accent-rule" />
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: '1rem' }}>
              FORGE &amp; IRON was founded in Indiranagar to replace overcrowded, sales-driven commercial gyms with a
              disciplined strength &amp; conditioning foundry. Every platform features calibrated plates, competition
              barbells, and certified Indian coaches who track real progress.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 6 }}>
              <Link to="/login?mode=register" className="btn btn-primary">
                Join the Club
                <ArrowRight size={16} />
              </Link>
              <Link to="/team" className="btn btn-secondary">
                Meet Our Coaches
              </Link>
            </div>
          </div>

          <div className="panel" style={{ overflow: 'hidden' }}>
            <img
              src="/images/gym-floor.jpg"
              alt="FORGE & IRON Main Lifting Floor"
              style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block' }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: 16,
          }}
        >
          {[
            ['QR Entry & Exit Tracking', 'Every member, trainer, and staff member logs verified arrival & exit via front-desk QR.'],
            ['Smart Indian Workout & Diet Engine', 'Tailored PPL, Upper/Lower, and Custom splits paired with Indian high-protein meal tracking.'],
            ['Private Coach Chat & 1-on-1 PT', 'Message your coach in-app without sharing personal phone numbers and book 60-min PT slots.'],
            ['GST-Compliant Billing', 'Transparent INR plans, counter or UPI payment approval, and instant printable GST tax invoices.'],
          ].map(([title, desc]) => (
            <div key={title} className="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <CheckCircle2 size={18} color="var(--accent)" />
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{title}</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{desc}</p>
            </div>
          ))}
        </div>

        <div className="panel" style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <MapPin size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700 }}>Club Address</div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {settings?.address || '100 Feet Road, Indiranagar, Bengaluru 560038'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Clock size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700 }}>Operating Hours</div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {settings?.openHours || 'Mon–Sat 5:30 AM – 10:30 PM · Sun 6:30 AM – 9:00 PM'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Phone size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700 }}>Front Desk &amp; GSTIN</div>
              <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {settings?.contactPhone || '+91 80 4120 8800'} · {settings?.gstin || '29AABCF4829K1Z5'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <ShieldCheck size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700 }}>Club Policies</div>
              <Link to="/legal" style={{ fontSize: '0.88rem', color: 'var(--accent)', fontWeight: 600 }}>
                View Terms, DPDP &amp; Safety Rules →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
