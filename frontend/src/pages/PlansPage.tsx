import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import PixelCard from '../components/PixelCard';
import type { GymPlan } from '../components/MembershipPlansFolder';

export default function PlansPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    apiFetch<{ settings: any }>('/public/overview')
      .then((res) => setSettings(res.settings))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const plans: GymPlan[] = settings?.plans || [];
  const requestedPlan = searchParams.get('plan');

  // Highlight whichever plan was passed via ?plan=..., or default to Popular (index 1)
  const activePlanName =
    plans.find((p) => p.name.toLowerCase() === String(requestedPlan || '').toLowerCase())?.name ??
    plans[1]?.name ??
    plans[0]?.name ??
    '';

  useEffect(() => {
    if (!loading && requestedPlan && activePlanName) {
      const el = document.getElementById(`plan-card-${activePlanName.replace(/\s+/g, '-').toLowerCase()}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      }
    }
  }, [loading, requestedPlan, activePlanName]);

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
                Tap any plan to highlight it. Zero hidden joining fees, automated due reminders, and instant GST tax
                invoices inside the member portal.
              </p>
            </div>

            {loading ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                  gap: 18,
                }}
              >
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="obsidian-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="skeleton" style={{ height: 22, width: '60%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                    <div className="skeleton" style={{ height: 34, width: '45%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                    <div className="skeleton" style={{ height: 70, width: '100%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                  gap: 18,
                }}
              >
                {plans.map((plan, i) => {
                  const isActive = plan.name === activePlanName;
                  const cardId = `plan-card-${plan.name.replace(/\s+/g, '-').toLowerCase()}`;
                  const cardInner = (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <h3 style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--text-on-obsidian)' }}>
                            {plan.name}
                          </h3>
                          {isActive ? (
                            <span className="badge badge-accent">Selected</span>
                          ) : i === 1 ? (
                            <span className="badge badge-neutral">Popular</span>
                          ) : null}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                          <span className="mono tabular" style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--text-on-obsidian)' }}>
                            ₹{plan.price.toLocaleString('en-IN')}
                          </span>
                          <span style={{ color: 'var(--text-muted-on-obsidian)', fontSize: '0.86rem' }}>
                            / {plan.durationDays} days
                          </span>
                        </div>

                        <ul
                          style={{
                            listStyle: 'none',
                            padding: 0,
                            margin: '4px 0 0',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {plan.perks.map((perk) => (
                            <li
                              key={perk}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                fontSize: '0.88rem',
                                color: 'var(--text-muted-on-obsidian)',
                              }}
                            >
                              <Check size={15} color="#34d399" style={{ flexShrink: 0 }} />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Link
                        to={`/login?mode=register&plan=${encodeURIComponent(plan.name)}`}
                        onClick={(e) => e.stopPropagation()}
                        className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                        style={{
                          width: '100%',
                          ...(!isActive
                            ? {
                                backgroundColor: 'rgba(255,255,255,0.07)',
                                borderColor: 'rgba(255,255,255,0.18)',
                                color: 'var(--text-on-obsidian)',
                              }
                            : {}),
                        }}
                      >
                        Start {plan.name}
                        <ArrowRight size={15} />
                      </Link>
                    </>
                  );

                  if (isActive) {
                    return (
                      <div key={plan.name} id={cardId} onClick={() => setSearchParams({ plan: plan.name })} style={{ cursor: 'pointer' }}>
                        <PixelCard
                          variant="crimson"
                          active
                          className="obsidian-card panel-interactive"
                          style={{
                            height: '100%',
                            padding: 24,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 18,
                            borderColor: 'var(--accent)',
                            boxShadow: '0 0 0 1px var(--accent), 0 0 28px rgba(234, 0, 41, 0.25), var(--shadow-elevated)',
                          }}
                        >
                          {cardInner}
                        </PixelCard>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={plan.name}
                      id={cardId}
                      onClick={() => setSearchParams({ plan: plan.name })}
                      className="obsidian-card panel-interactive"
                      style={{
                        padding: 24,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 18,
                        border: '1px solid rgba(245, 242, 235, 0.12)',
                        cursor: 'pointer',
                      }}
                    >
                      {cardInner}
                    </div>
                  );
                })}
              </div>
            )}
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
