import { useEffect } from 'react';
import { Download, Dumbbell, Printer, X } from 'lucide-react';

interface QrPosterModalProps {
  open: boolean;
  qrDataUrl: string;
  checkInCode: string;
  settings?: {
    gymName?: string;
    address?: string;
    openHours?: string;
    contactPhone?: string;
  } | null;
  onClose: () => void;
}

export default function QrPosterModal({
  open,
  qrDataUrl,
  checkInCode,
  settings,
  onClose,
}: QrPosterModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleDownloadPng() {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `forge-iron-reception-qr-${checkInCode}.png`;
    link.click();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Printable Reception QR Poster"
      className="printable-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        backgroundColor: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
        overflowY: 'auto',
      }}
    >
      <div
        className="panel printable-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 560,
          backgroundColor: '#ffffff',
          color: '#111215',
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 18,
        }}
      >
        <div className="no-print" style={{ width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            aria-label="Close QR poster"
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: '#ea0029',
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Dumbbell size={19} />
          </span>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.45rem',
              letterSpacing: '0.06em',
              fontWeight: 700,
              color: '#111215',
            }}
          >
            {settings?.gymName || 'FORGE & IRON'}
          </span>
        </div>

        <div>
          <h2
            style={{
              fontFamily: 'var(--font-slab)',
              fontSize: '1.5rem',
              textTransform: 'uppercase',
              color: '#111215',
            }}
          >
            Reception QR Check-In &amp; Exit
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#4b5563', marginTop: 4 }}>
            Scan this code at the front desk to log daily attendance, protect streaks, or clock trainer/staff shifts.
          </p>
        </div>

        {qrDataUrl && (
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              border: '3px solid #111215',
              backgroundColor: '#ffffff',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <img
              src={qrDataUrl}
              alt="Reception Attendance QR Code"
              style={{ width: 240, height: 240, display: 'block' }}
            />
            <span
              className="mono"
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#ea0029',
              }}
            >
              CODE: {checkInCode}
            </span>
          </div>
        )}

        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 10,
            textAlign: 'left',
            fontSize: '0.78rem',
            padding: 14,
            borderRadius: 10,
            backgroundColor: '#f5f4f1',
            border: '1px solid #e4e2dd',
            color: '#1f2937',
          }}
        >
          <div>
            <strong style={{ color: '#ea0029' }}>1. Open Portal</strong>
            <div>Tap QR Scan inside Member or Staff app.</div>
          </div>
          <div>
            <strong style={{ color: '#ea0029' }}>2. Scan Reception QR</strong>
            <div>Marks Entry &amp; opens today&apos;s workout plan.</div>
          </div>
          <div>
            <strong style={{ color: '#ea0029' }}>3. Scan on Exit</strong>
            <div>Logs session duration &amp; shift compliance.</div>
          </div>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#4b5563' }}>
          {[settings?.address, settings?.openHours, settings?.contactPhone]
            .filter(Boolean)
            .join(' · ')}
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', width: '100%' }}>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
          >
            <Printer size={15} />
            Print A4 Poster
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="btn btn-secondary btn-sm"
            style={{ flex: 1, color: '#111215', backgroundColor: '#f3f2ef', borderColor: '#d1d5db' }}
          >
            <Download size={15} />
            Download QR PNG
          </button>
        </div>
      </div>
    </div>
  );
}
