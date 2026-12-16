import { Link } from 'react-router-dom';
import { ArrowLeft, Dumbbell, FileText, HeartPulse, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';

export default function LegalPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Dumbbell size={18} />
            </span>
            <span>FORGE &amp; IRON</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link to="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} />
              Back to Club
            </Link>
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '40px 24px', maxWidth: 920, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <span className="badge badge-accent">Legal, Safety &amp; Compliance</span>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.4rem)', fontWeight: 700, marginTop: 10 }}>
            Club Policies, DPDP Privacy &amp; Liability Waiver
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
            Effective 2026 · Governed by the laws of India (Bengaluru, Karnataka Jurisdiction) · GSTIN: 29AABCF4829K1Z5
          </p>
        </div>

        {/* Quick Jump Links */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a href="#terms" className="btn btn-secondary btn-sm">Terms &amp; Conditions</a>
          <a href="#privacy" className="btn btn-secondary btn-sm">Privacy Policy (DPDP)</a>
          <a href="#waiver" className="btn btn-secondary btn-sm">Medical &amp; Liability Waiver</a>
          <a href="#refunds" className="btn btn-secondary btn-sm">Refund &amp; Cancellation</a>
          <a href="#safety" className="btn btn-secondary btn-sm">Safety &amp; Club Rules</a>
        </div>

        <section id="terms" className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>1. Membership Terms &amp; Conditions</h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.92rem' }}>
            Memberships at <strong>FORGE &amp; IRON Athletic Club</strong> are personal and non-transferable. Plan validity
            begins on the date of Admin payment approval (whether paid at the front desk counter or via official UPI/scanner).
            Members must scan the front-desk QR code at Entry and Exit to maintain verified attendance and facility safety logs.
          </p>
          <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65 }}>
            <li><strong>Age Requirement:</strong> Minimum age 18 years, or 16–17 years with signed parent/guardian consent on file.</li>
            <li><strong>Membership Freeze:</strong> Quarterly and Annual plans may request a medical/travel freeze via the In-App Admin Query tab.</li>
            <li><strong>Inactive Retention:</strong> Workout &amp; biometric history for inactive accounts is retained for the Admin-configured period (default 50 days) before automatic purge.</li>
            <li><strong>Personal Belongings:</strong> Day lockers are provided for training hours; the club is not liable for unattended valuables.</li>
          </ul>
        </section>

        <section id="privacy" className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lock size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>2. Privacy Policy (India DPDP Act 2023)</h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.92rem' }}>
            We process only the personal data necessary to operate your membership, tailor workout plans, record QR Entry/Exit attendance,
            and issue GST-compliant receipts.
          </p>
          <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65 }}>
            <li><strong>Anonymous Features:</strong> Submissions in the <em>Anonymous Complaint Box</em> and <em>Anonymous Trainer Score</em> never display member names, emails, or IDs to trainers or admins. Ratings from inactive or removed members are automatically purged.</li>
            <li><strong>Phone Number Privacy:</strong> In-App Trainer Chat never shares member or trainer WhatsApp/phone numbers.</li>
            <li><strong>CCTV &amp; Security Notice:</strong> Common training floors and reception desks operate under 24/7 CCTV surveillance for member safety (no cameras inside locker/shower zones).</li>
            <li><strong>Data Rights:</strong> Members may update biometrics/profile details anytime or request account deletion via Admin Query or desk@forgeiron.gym.</li>
          </ul>
        </section>

        <section id="waiver" className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HeartPulse size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>3. Medical Declaration &amp; Liability Waiver (PAR-Q)</h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.92rem' }}>
            Strength training, Olympic weightlifting, boxing, and high-intensity conditioning involve inherent physical exertion.
            By creating an account and training at FORGE &amp; IRON, you confirm that you are medically fit for exercise or have
            obtained physician clearance, and you have provided accurate emergency contact &amp; medical notes in your profile.
          </p>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.92rem' }}>
            Workout routines and calorie estimates generated in-app are educational fitness guidance and do not substitute medical advice.
            Stop exercising immediately if you experience dizziness, chest pain, or acute joint pain and alert a floor coach.
          </p>
        </section>

        <section id="refunds" className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <RefreshCw size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>4. Refund, Cancellation &amp; Billing Policy (INR)</h2>
          </div>
          <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65 }}>
            <li><strong>Plan Activation:</strong> Fees are quoted in Indian Rupees (₹). Online/UPI scanner payments must be verified by Admin before plan activation.</li>
            <li><strong>Cooling-Off / Refunds:</strong> Unused new memberships may request cancellation within 48 hours of activation (less pro-rata onboarding/GST charges if applicable). Personal coaching packages are non-refundable once sessions begin, except for documented medical relocation.</li>
            <li><strong>Grievance Officer:</strong> Vikramaditya Singh (Club Director) · desk@forgeiron.gym · +91 80 4120 8800 (Response within 48 business hours).</li>
          </ul>
        </section>

        <section id="safety" className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>5. Gym Floor Safety &amp; Etiquette</h2>
          </div>
          <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65 }}>
            <li>Clean athletic indoor shoes and a personal sweat towel are mandatory on the lifting floor and turf.</li>
            <li>Always use safety collars on Olympic barbells and re-rack all plates, dumbbells, and kettlebells after use.</li>
            <li>Use spotter arms or request a floor coach when attempting maximal lifts.</li>
            <li>Respect scheduled gym closure dates and holiday hours posted in the Club Calendar.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
