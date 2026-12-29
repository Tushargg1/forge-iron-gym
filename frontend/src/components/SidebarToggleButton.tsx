import { Menu, X } from 'lucide-react';

interface SidebarToggleButtonProps {
  open: boolean;
  onToggle: () => void;
  ariaLabel?: string;
}

export default function SidebarToggleButton({
  open,
  onToggle,
  ariaLabel = 'Toggle navigation menu',
}: SidebarToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-expanded={open}
      title={ariaLabel}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 34,
        height: 34,
        padding: 0,
        border: 'none',
        background: 'transparent',
        color: 'var(--text-primary)',
        cursor: 'pointer',
        flexShrink: 0,
        boxShadow: 'none',
      }}
    >
      {open ? <X size={22} strokeWidth={2.2} /> : <Menu size={22} strokeWidth={2.2} />}
    </button>
  );
}
