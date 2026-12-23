import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import MembershipPlansFolder, { type GymPlan } from '../components/MembershipPlansFolder';

export default function PlansPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ settings: any }>('/public/overview')
      .then((res) => setSettings(res.settings))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const plans: GymPlan[] = settings?.plans || [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader gymName={settings?.gymName} openHours={settings?.openHours} />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <section className="obsidian-band" style={{ padding: '56px 0 72px' }}>
          <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div style={{ maxWidth: 680 }}>
              <span className="badge badge-accent" style={{ marginBottom: 12 }}>
                Transparent INR Pricing
              </span>
              <h1
                style={{
                  fontFamily: 'var(--font-slab)',
                  fontSize: 'clamp(1.9rem, 4vw, 3rem)',
                  fontWeight: 400,
                  textTransform: 'uppercase',
                  color: 'var(--text-on-obsidian)',
                  lineHeight: 1.05,
                }}
              >
                Fees &amp; Membership Plans
              </h1>
              <p style={{ color: 'var(--text-muted-on-obsidian)', marginTop: 10, fontSize: '1rem', lineHeight: 1.6 }}>
                Open the plans folder below to explore every tier. Zero hidden joining fees, automated due reminders,
                and instant GST tax invoices inside the member portal.
              </p>
            </div>

            <MembershipPlansFolder plans={plans} loading={loading} darkSurface />
          </div>
        </section>

        {!loading && plans.length > 0 && (
          <section className="container" style={{ padding: '52px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Compare All Tiers</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
                Every membership starts from the date your payment is approved by reception.
              </p>
            </div>

            <div className="panel table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Price (INR)</th>
                    <th>Duration</th>
                    <th>Included Perks</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.map((plan) => (
                    <tr key={plan.name}>
                      <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{plan.name}</td>
                      <td className="mono tabular" style={{ fontWeight: 700, color: 'var(--accent)', whiteSpace: 'nowrap' }}>
                        ₹{plan.price.toLocaleString('en-IN')}
                      </td>
                      <td className="mono tabular" style={{ whiteSpace: 'nowrap' }}>
                        {plan.durationDays} days
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {plan.perks.map((perk) => (
                            <span
                              key={perk}
                              className="badge badge-neutral"
                              style={{ fontWeight: 500, gap: 4 }}
                            >
                              <Check size={12} color="#10b981" />
                              {perk}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <Link
                          to={`/login?mode=register&plan=${encodeURIComponent(plan.name)}`}
                          className="btn btn-primary btn-sm"
                        >
                          Choose
                          <ArrowRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              className="panel"
              style={{
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldCheck size={20} color="var(--accent)" />
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Pay via cash, card, or UPI at reception. Official GST invoice generated instantly after approval.
                </span>
              </div>
              <Link to="/checkin" className="btn btn-secondary btn-sm">
                Visit &amp; Check In
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
