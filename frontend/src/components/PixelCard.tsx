import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

class Pixel {
  private ctx: CanvasRenderingContext2D;
  private x: number;
  private y: number;
  private color: string;
  private speed: number;
  private size: number;
  private sizeStep: number;
  private minSize: number;
  private maxSizeInteger: number;
  private maxSize: number;
  private delay: number;
  private counter: number;
  private counterStep: number;
  public isIdle: boolean;
  private isReverse: boolean;
  private isShimmer: boolean;

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    speed: number,
    delay: number
  ) {
    this.ctx = ctx;
    this.x = x;
    this.y = y;
    this.color = color;
    this.speed = (Math.random() * 0.8 + 0.1) * speed;
    this.size = 0;
    this.sizeStep = Math.random() * 0.4;
    this.minSize = 0.5;
    this.maxSizeInteger = 2;
    this.maxSize = Math.random() * (this.maxSizeInteger - this.minSize) + this.minSize;
    this.delay = delay;
    this.counter = 0;
    this.counterStep = Math.random() * 4 + (canvas.width + canvas.height) * 0.01;
    this.isIdle = false;
    this.isReverse = false;
    this.isShimmer = false;
  }

  private draw() {
    const centerOffset = this.maxSizeInteger * 0.5 - this.size * 0.5;
    this.ctx.fillStyle = this.color;
    this.ctx.fillRect(this.x + centerOffset, this.y + centerOffset, this.size, this.size);
  }

  public appear() {
    this.isIdle = false;
    if (this.counter <= this.delay) {
      this.counter += this.counterStep;
      return;
    }
    if (this.size >= this.maxSize) {
      this.isShimmer = true;
    }
    if (this.isShimmer) {
      this.shimmer();
    } else {
      this.size += this.sizeStep;
    }
    this.draw();
  }

  public disappear() {
    this.isShimmer = false;
    this.counter = 0;
    if (this.size <= 0) {
      this.isIdle = true;
      return;
    }
    this.size -= 0.1;
    this.draw();
  }

  private shimmer() {
    if (this.size >= this.maxSize) {
      this.isReverse = true;
    } else if (this.size <= this.minSize) {
      this.isReverse = false;
    }
    if (this.isReverse) {
      this.size -= this.speed;
    } else {
      this.size += this.speed;
    }
  }
}

const VARIANTS = {
  default: {
    gap: 6,
    speed: 32,
    colors: ['#f8fafc', '#cbd5e1', '#64748b'],
  },
  crimson: {
    gap: 6,
    speed: 38,
    colors: ['#fecdd3', '#ff6b85', '#ea0029'],
  },
};

interface PixelCardProps {
  variant?: 'default' | 'crimson';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * React Bits-style Pixel Card component.
 * Animates a radial field of shimmering canvas pixels on hover / focus.
 */
export default function PixelCard({
  variant = 'default',
  className = '',
  style,
  children,
}: PixelCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixelsRef = useRef<Pixel[]>([]);
  const rafRef = useRef<number | null>(null);
  const timePrevRef = useRef(0);
  const cfg = VARIANTS[variant];

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const initPixels = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const pixels: Pixel[] = [];
      for (let x = 0; x < width; x += cfg.gap) {
        for (let y = 0; y < height; y += cfg.gap) {
          const color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
          const dx = x - width / 2;
          const dy = y - height / 2;
          const distance = Math.sqrt(dx * dx + dy * dy);
          pixels.push(new Pixel(canvas, ctx, x, y, color, cfg.speed * 0.001, distance));
        }
      }
      pixelsRef.current = pixels;
    };

    initPixels();
    const ro = new ResizeObserver(initPixels);
    ro.observe(container);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [cfg.gap, cfg.speed, cfg.colors]);

  const animate = (fnName: 'appear' | 'disappear') => {
    rafRef.current = requestAnimationFrame(() => animate(fnName));
    const timeNow = performance.now();
    const elapsed = timeNow - timePrevRef.current;
    if (elapsed < 1000 / 60) return;
    timePrevRef.current = timeNow - (elapsed % (1000 / 60));

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let allIdle = true;
    for (const p of pixelsRef.current) {
      p[fnName]();
      if (!p.isIdle) allIdle = false;
    }
    if (allIdle && rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const trigger = (fnName: 'appear' | 'disappear') => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    timePrevRef.current = performance.now();
    rafRef.current = requestAnimationFrame(() => animate(fnName));
  };

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
      onMouseEnter={() => trigger('appear')}
      onMouseLeave={() => trigger('disappear')}
      onFocus={() => trigger('appear')}
      onBlur={() => trigger('disappear')}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.48,
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 22,
          height: '100%',
          flex: 1,
        }}
      >
        {children}
      </div>
    </div>
  );
}
