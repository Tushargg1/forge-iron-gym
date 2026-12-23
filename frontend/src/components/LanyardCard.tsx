import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

interface LanyardCardProps {
  children: ReactNode;
  label?: string;
  style?: CSSProperties;
  className?: string;
}

/**
 * Interactive draggable spring-physics Lanyard ID badge (inspired by React Bits Lanyard).
 * Grab and pull the card with mouse or touch — the flexible SVG strap bends and the badge
 * swings back with damped spring-pendulum physics.
 */
export default function LanyardCard({
  children,
  label = 'FORGE & IRON',
  style,
  className = '',
}: LanyardCardProps) {
  const draggingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });
  const posRef = useRef({ x: 0, y: 0 });
  const velRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);

  const [renderState, setRenderState] = useState({ x: 0, y: 0, rot: 0, dragging: false });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function startSpringLoop() {
    if (rafRef.current !== null) return;
    const step = () => {
      if (draggingRef.current) {
        rafRef.current = null;
        return;
      }
      const stiffness = 0.085;
      const damping = 0.84;
      const ax = -posRef.current.x * stiffness;
      const ay = -posRef.current.y * stiffness;
      velRef.current.x = (velRef.current.x + ax) * damping;
      velRef.current.y = (velRef.current.y + ay) * damping;
      posRef.current.x += velRef.current.x;
      posRef.current.y += velRef.current.y;

      const rot = Math.max(-24, Math.min(24, posRef.current.x * 0.22 - velRef.current.x * 0.35));
      setRenderState({
        x: posRef.current.x,
        y: posRef.current.y,
        rot,
        dragging: false,
      });

      const moving =
        Math.abs(posRef.current.x) > 0.15 ||
        Math.abs(posRef.current.y) > 0.15 ||
        Math.abs(velRef.current.x) > 0.15 ||
        Math.abs(velRef.current.y) > 0.15;

      if (moving) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        posRef.current = { x: 0, y: 0 };
        velRef.current = { x: 0, y: 0 };
        setRenderState({ x: 0, y: 0, rot: 0, dragging: false });
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Don't hijack clicks on buttons/links inside the ID card
    if ((e.target as HTMLElement)?.closest('button, a, input, select, textarea')) return;
    draggingRef.current = true;
    startRef.current = {
      x: e.clientX - posRef.current.x,
      y: e.clientY - posRef.current.y,
    };
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setRenderState((prev) => ({ ...prev, dragging: true }));
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const rawX = e.clientX - startRef.current.x;
    const rawY = e.clientY - startRef.current.y;
    const clampedX = Math.max(-130, Math.min(130, rawX));
    const clampedY = Math.max(-24, Math.min(90, rawY));
    velRef.current = {
      x: (clampedX - posRef.current.x) * 0.45,
      y: (clampedY - posRef.current.y) * 0.45,
    };
    posRef.current = { x: clampedX, y: clampedY };
    const rot = Math.max(-22, Math.min(22, clampedX * 0.18));
    setRenderState({ x: clampedX, y: clampedY, rot, dragging: true });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
    startSpringLoop();
  }

  // Dynamic quadratic Bezier SVG strap connecting ceiling pin (100, 0) to card clasp (100+x, 78+y)
  const endX = 100 + renderState.x * 0.85;
  const endY = 78 + renderState.y * 0.85;
  const ctrlX = 100 + renderState.x * 0.25;
  const ctrlY = 40 + Math.abs(renderState.x) * 0.12 + renderState.y * 0.45;
  const strapPath = `M 100 0 Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;

  return (
    <div
      className={`lanyard-physics-wrap ${className}`}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 68,
        userSelect: 'none',
        ...style,
      }}
    >
      {/* Dynamic Curved SVG Lanyard Strap anchored at top */}
      <svg
        width="200"
        height="160"
        viewBox="0 0 200 160"
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          overflow: 'visible',
          pointerEvents: 'none',
          zIndex: 4,
        }}
      >
        <defs>
          <linearGradient id="lanyard-strap-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="50%" stopColor="#ea0029" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        </defs>
        {/* Soft shadow strap */}
        <path
          d={strapPath}
          fill="none"
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="22"
          strokeLinecap="butt"
          transform="translate(2, 4)"
        />
        {/* Woven crimson strap */}
        <path
          d={strapPath}
          fill="none"
          stroke="url(#lanyard-strap-grad)"
          strokeWidth="20"
          strokeLinecap="butt"
        />
        {/* Woven stitch edge lines */}
        <path
          d={strapPath}
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {/* Top ceiling anchor grommet */}
        <circle cx="100" cy="4" r="5" fill="#18181b" stroke="#d4d4d8" strokeWidth="2" />
      </svg>

      {/* Draggable Swinging Card Body */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          position: 'relative',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translate3d(${renderState.x}px, ${renderState.y}px, 0) rotate(${renderState.rot}deg)`,
          transformOrigin: 'top center',
          cursor: renderState.dragging ? 'grabbing' : 'grab',
          touchAction: 'pan-y',
          zIndex: renderState.dragging ? 10 : 2,
          willChange: 'transform',
        }}
      >
        {/* Metallic Swivel Clasp */}
        <div className="lanyard-clasp-group" aria-hidden="true">
          <div className="lanyard-ring" />
          <div className="lanyard-clasp" />
        </div>

        {/* Badge Surface */}
        <div className="lanyard-badge panel" style={{ width: '100%' }}>
          <div className="lanyard-slot-bar" aria-hidden="true">
            <span className="lanyard-slot" />
            <span className="lanyard-drag-hint">{label} · Drag me</span>
          </div>
          <div className="lanyard-content">{children}</div>
        </div>
      </div>
    </div>
  );
}
