import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

export interface AnimatedSelectOption {
  value: string;
  label: string;
  subtitle?: string;
}

interface AnimatedSelectProps {
  value: string;
  options: AnimatedSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  placeholder?: string;
  itemHeight?: number;
  itemGap?: number;
  triggerHeight?: number;
}

const ChevronMorph = ({ isOpen }: { isOpen: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    width={16}
    height={16}
    style={{ flexShrink: 0, color: isOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
    aria-hidden="true"
  >
    <motion.path
      animate={{ d: isOpen ? 'M 6 6 L 18 18' : 'M 6 10 L 12 16' }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
    />
    <motion.path
      animate={{ d: isOpen ? 'M 6 18 L 18 6' : 'M 12 16 L 18 10' }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
    />
  </svg>
);

/**
 * Adapted from 21st.dev "Great UI Animated Select" (https://21st.dev/@saurabh-2607/components/great-ui-animated-select)
 * Spring-based expanding dropdown menu with morphing chevron-to-X icon and staggered list items.
 */
export default function AnimatedSelect({
  value,
  options,
  onChange,
  disabled = false,
  ariaLabel,
  placeholder = 'Select option',
  itemHeight = 46,
  itemGap = 4,
  triggerHeight = 42,
}: AnimatedSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) || null;
  const menuHeight = (itemHeight + itemGap) * options.length + itemGap + 4;

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const handleSelect = (val: string) => {
    setIsOpen(false);
    if (val !== value) onChange(val);
  };

  return (
    <div
      ref={rootRef}
      className={`aselect-root${isOpen ? ' is-open' : ''}${disabled ? ' is-disabled' : ''}`}
    >
      <motion.div
        className="aselect-panel"
        style={{ top: triggerHeight }}
        initial={false}
        animate={{
          height: isOpen ? menuHeight : 0,
          opacity: isOpen ? 1 : 0,
        }}
        transition={{ type: 'spring', stiffness: 240, damping: 28 }}
        aria-hidden={!isOpen}
      />

      <div className="aselect-items" role="listbox" aria-label={ariaLabel}>
        {options.map((opt, i) => {
          const isSelected = opt.value === value;
          const yPos = triggerHeight + itemGap + i * (itemHeight + itemGap);
          return (
            <motion.button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => handleSelect(opt.value)}
              initial={false}
              animate={{
                y: isOpen ? yPos : 0,
                scale: isOpen ? 1 : 0.9,
                opacity: isOpen ? 1 : 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 250,
                damping: 26,
                delay: isOpen ? i * 0.035 : (options.length - 1 - i) * 0.015,
              }}
              style={{
                height: itemHeight,
                pointerEvents: isOpen ? 'auto' : 'none',
              }}
              className={`aselect-item${isSelected ? ' is-selected' : ''}`}
            >
              <span className="aselect-item-text">
                <span className="aselect-item-label">{opt.label}</span>
                {opt.subtitle && <span className="aselect-item-sub">{opt.subtitle}</span>}
              </span>
              {isSelected && <Check size={15} className="aselect-check" aria-hidden="true" />}
            </motion.button>
          );
        })}

        <motion.button
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={ariaLabel}
          onClick={() => !disabled && setIsOpen((v) => !v)}
          style={{ height: triggerHeight }}
          className={`aselect-trigger${isOpen ? ' is-open' : ''}`}
        >
          <span className="aselect-trigger-label">
            {selected ? selected.label : placeholder}
          </span>
          <ChevronMorph isOpen={isOpen} />
        </motion.button>
      </div>
    </div>
  );
}
