import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';

export interface GstBillRecord {
  id: string;
  billNumber?: string;
  paidDate: string;
  nextDueDate?: string;
  plan: string;
  amount: number;
  method?: string;
  status?: string;
  note?: string;
  recordedBy?: string;
  memberName?: string;
}

interface GstInvoiceModalProps {
  bill: GstBillRecord | null;
  memberName?: string;
  settings?: {
    gymName?: string;
    address?: string;
    contactPhone?: string;
    contactEmail?: string;
    gstin?: string;
  } | null;
  onClose: () => void;
}

export default function GstInvoiceModal({
  bill,
  memberName,
  settings,
  onClose,
}: GstInvoiceModalProps) {
  useEffect(() => {
    if (!bill) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bill, onClose]);

  if (!bill) return null;

  const total = Number(bill.amount || 0);
  const taxable = Math.round(total / 1.18);
  const totalTax = total - taxable;
  const cgst = Math.floor(totalTax / 2);
  const sgst = totalTax - cgst;
  const recipientName = bill.memberName || memberName || 'Club Member';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="GST Tax Invoice Receipt"
      className="printable-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        className="panel printable-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 500,
          padding: 26,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>
              {settings?.gymName || 'FORGE & IRON'}
            </div>
            <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              TAX INVOICE (SAC 999729) · GSTIN: {settings?.gstin || '29AABCF4829K1Z5'}
            </div>
            {(settings?.address || settings?.contactPhone) && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {[settings?.address, settings?.contactPhone].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm no-print"
            aria-label="Close invoice"
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: 14,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: '0.86rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Invoice / Bill #</span>
            <strong className="mono tabular">{bill.billNumber || bill.id}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Billed To</span>
            <strong>{recipientName}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Membership Plan</span>
            <span>
              {bill.plan}
              {bill.nextDueDate ? ` (Valid until ${bill.nextDueDate})` : ''}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Payment Date &amp; Mode</span>
            <span className="mono">
              {bill.paidDate} · {bill.method || 'UPI / Counter'}
            </span>
          </div>
          {bill.recordedBy && (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Authorized By</span>
              <span>{bill.recordedBy}</span>
            </div>
          )}

          <div
            style={{
              borderTop: '1px dashed var(--border-subtle)',
              paddingTop: 8,
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Taxable Value</span>
            <span className="mono tabular">₹{taxable.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>CGST (9%)</span>
            <span className="mono tabular">₹{cgst.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>SGST (9%)</span>
            <span className="mono tabular">₹{sgst.toLocaleString('en-IN')}</span>
          </div>
          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 8,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1rem',
            }}
          >
            <strong>Total Paid (INR)</strong>
            <strong className="mono tabular" style={{ color: 'var(--accent)' }}>
              ₹{total.toLocaleString('en-IN')}
            </strong>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
          >
            <Printer size={14} />
            Print / Save PDF
          </button>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
