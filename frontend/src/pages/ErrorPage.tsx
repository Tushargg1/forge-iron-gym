import { Link } from 'react-router-dom';
import { ArrowLeft, Home, RefreshCw } from 'lucide-react';

interface ErrorPageProps {
  title?: string;
  message?: string;
  showReload?: boolean;
  onReload?: () => void;
}

/**
 * Error / 404 page featuring the exact animated 404→face CSS/SVG card
 * from Uiverse.io (preet_7613/new-cougar-63).
 */
export default function ErrorPage({
  title = 'Page Not Found',
  message = "We couldn't find the page you were looking for. It may have been moved or the link may be broken.",
  showReload = false,
  onReload,
}: ErrorPageProps) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        textAlign: 'center',
      }}
    >
      {/* Exact Uiverse preet_7613/new-cougar-63 Animated 404 Face */}
      <main className="my-custom-face-container" aria-hidden="true">
        <svg className="face" viewBox="0 0 320 380">
          <g
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="25"
          >
            <g className="face__eyes" transform="translate(0,112.5)">
              <g transform="translate(15,0)">
                <polyline className="face__eye-lid" points="37,0 0,120 75,120" />
                <polyline
                  className="face__pupil"
                  points="55,120 55,155"
                  strokeDasharray="35 35"
                />
              </g>
              <g transform="translate(230,0)">
                <polyline className="face__eye-lid" points="37,0 0,120 75,120" />
                <polyline
                  className="face__pupil"
                  points="55,120 55,155"
                  strokeDasharray="35 35"
                />
              </g>
            </g>
            <rect
              className="face__nose"
              x="132.5"
              y="112.5"
              width="55"
              height="155"
              rx="4"
              ry="4"
            />
            <g transform="translate(65,334)" strokeDasharray="102 102">
              <path className="face__mouth-left" d="M 0 30 C 0 30 40 0 95 0" />
              <path className="face__mouth-right" d="M 95 0 C 150 0 190 30 190 30" />
            </g>
          </g>
        </svg>
      </main>

      <h1
        style={{
          fontFamily: 'var(--font-slab)',
          fontSize: 'clamp(1.6rem, 4vw, 2.3rem)',
          fontWeight: 400,
          textTransform: 'uppercase',
          marginTop: 8,
        }}
      >
        {title}
      </h1>
      <div className="accent-rule" style={{ marginInline: 'auto' }} />
      <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch', fontSize: '0.94rem', lineHeight: 1.55 }}>
        {message}
      </p>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 22 }}>
        {showReload ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (onReload) {
                onReload();
              } else {
                sessionStorage.removeItem('chunk-retry-reloaded');
                window.location.reload();
              }
            }}
          >
            <RefreshCw size={16} />
            Reload Page
          </button>
        ) : (
          <Link to="/" className="btn btn-primary">
            <Home size={16} />
            Back to Home
          </Link>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => window.history.back()}
        >
          <ArrowLeft size={16} />
          Go Back
        </button>
      </div>
    </div>
  );
}
