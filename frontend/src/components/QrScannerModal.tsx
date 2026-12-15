import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, X } from 'lucide-react';

interface QrScannerModalProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  title?: string;
}

export default function QrScannerModal({
  onScan,
  onClose,
  title = 'Scan Gym Front-Desk QR (Entry / Exit)',
}: QrScannerModalProps) {
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const regionId = 'forge-qr-reader';

  useEffect(() => {
    let mounted = true;
    const qr = new Html5Qrcode(regionId);
    scannerRef.current = qr;

    qr.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => {
        if (!mounted) return;
        qr.stop().catch(() => {});
        onScan(decodedText);
      },
      () => {
        // ignore frame decode misses
      }
    )
      .then(() => {
        if (mounted) setScanning(true);
      })
      .catch(() => {
        if (mounted) {
          setCameraError(
            'Camera access unavailable or denied. Enter the gym QR code below or use a mobile camera.'
          );
        }
      });

    return () => {
      mounted = false;
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [onScan]);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onScan(manualCode.trim());
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan Gym QR Code"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxWidth: 440,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm" aria-label="Close scanner">
            <X size={16} />
          </button>
        </div>

        <div
          id={regionId}
          style={{
            width: '100%',
            minHeight: cameraError ? 0 : 240,
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        />

        {scanning && !cameraError && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            Point your camera at the Forge &amp; Iron QR stand at reception.
          </p>
        )}

        {cameraError && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--status-warn-soft)',
              color: 'var(--status-warn)',
              fontSize: '0.83rem',
            }}
          >
            {cameraError}
          </div>
        )}

        <form
          onSubmit={handleManualSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <label className="field">
            <span className="field-label">Or enter Gym QR Code / URL manually</span>
            <input
              className="input"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="e.g. FORGE-IRON-CHECKIN"
            />
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
              <QrCode size={15} />
              Verify &amp; Check In
            </button>
            <button
              type="button"
              onClick={() => onScan('FORGE-IRON-CHECKIN')}
              className="btn btn-secondary btn-sm"
            >
              Demo Reception Scan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
