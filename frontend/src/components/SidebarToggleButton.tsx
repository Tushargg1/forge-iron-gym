import { useId } from 'react';

interface SidebarToggleButtonProps {
  open: boolean;
  onToggle: () => void;
  ariaLabel?: string;
}

/**
 * Exact Uiverse "Rounded Corner Creative Checkbox" by risabbir (https://uiverse.io/risabbir/slippery-squid-60)
 * 3D flip rounded-corner button used to open/close the side navigation drawer.
 */
export default function SidebarToggleButton({
  open,
  onToggle,
  ariaLabel = 'Toggle navigation menu',
}: SidebarToggleButtonProps) {
  const id = useId();

  return (
    <div className="uiverse-flip-nav-container">
      <div className="uiverse-flip-nav-wrapper">
        <input
          className="uiverse-flip-nav-checkbox"
          id={id}
          type="checkbox"
          checked={open}
          onChange={onToggle}
          aria-label={ariaLabel}
        />
        <label className="uiverse-flip-nav-label" htmlFor={id} title={ariaLabel}>
          <div className="uiverse-flip-nav-flip">
            <div className="uiverse-flip-nav-front" aria-hidden="true">
              <svg fill="white" height="22" width="22" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 13H12V19H11V13H5V12H11V6H12V12H19V13Z" className="uiverse-flip-nav-icon" />
              </svg>
            </div>
            <div className="uiverse-flip-nav-back" aria-hidden="true">
              <svg fill="white" height="22" width="22" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 19l-7-7 1.41-1.41L9 16.17l11.29-11.3L22 6l-13 13z" className="uiverse-flip-nav-icon" />
              </svg>
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}
