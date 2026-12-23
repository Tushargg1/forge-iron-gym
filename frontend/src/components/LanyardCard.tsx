import { useRef, useState, type CSSProperties, type ReactNode } from 'react';

interface LanyardCardProps {
  children: ReactNode;
  label?: string;
  style?: CSSProperties;
  className?: string;
}

/**
 * React Bits-style interactive Lanyard ID badge card.
 * Features a woven crimson lanyard strap, metallic swivel clasp, punch-hole slot,
 * gentle idle sway, 3D pointer tilt, and a moving holographic foil glare.
 */
export default function LanyardCard({
  children,
  label = 'FORGE & IRON',
  style,
  className = '',
}: LanyardCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 25, active: false });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  }

  function handleLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 25, active: false });
  }

  return (
    <div
      className={`lanyard-wrap ${tilt.active ? 'is-tilting' : ''} ${className}`}
      style={style}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {/* Hanging Woven Lanyard Strap + Metal Clasp */}
      <div className="lanyard-assembly" aria-hidden="true">
        <div className="lanyard-strap">
          <span className="lanyard-strap-text">{label}</span>
        </div>
        <div className="lanyard-ring" />
        <div className="lanyard-clasp" />
      </div>

      {/* Swinging 3D ID Badge Body */}
      <div
        ref={cardRef}
        className="lanyard-badge panel"
        style={{
          transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Punch-hole slot at top of ID card */}
        <div className="lanyard-slot-bar" aria-hidden="true">
          <span className="lanyard-slot" />
        </div>

        {/* Moving holographic sheen overlay */}
        <div
          className="lanyard-glare"
          aria-hidden="true"
          style={{
            opacity: tilt.active ? 0.55 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.42), transparent 58%)`,
          }}
        />

        <div className="lanyard-content">{children}</div>
      </div>
    </div>
  );
}
