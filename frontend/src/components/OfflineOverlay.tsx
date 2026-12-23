import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Exact Uiverse retro CRT TV "Check Your Network :(" card by Sophiek9h
 * (https://uiverse.io/Sophiek9h/black-pug-58).
 * Automatically shown whenever the device loses network connectivity.
 */
export default function OfflineOverlay() {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="No internet connection"
      className="uiverse-tv-backdrop"
    >
      <div className="uiverse-tv-wrap">
        <div className="main_wrapper">
          <div className="main">
            <div className="antenna">
              <div className="antenna_shadow" />
              <div className="a1" />
              <div className="a1d" />
              <div className="a2" />
              <div className="a2d" />
              <div className="a_base" />
            </div>
            <div className="tv">
              <div className="cruve">
                <svg
                  className="curve_svg"
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  xmlnsXlink="http://www.w3.org/1999/xlink"
                  viewBox="0 0 189.929 189.929"
                  xmlSpace="preserve"
                >
                  <path d="M70.343,70.343c-30.554,30.553-44.806,72.7-39.102,115.635l-29.738,3.951C-5.442,137.659,11.917,86.34,49.129,49.13C86.34,11.918,137.664-5.445,189.928,1.502l-3.95,29.738C143.041,25.54,100.895,39.789,70.343,70.343z" />
                </svg>
              </div>
              <div className="display_div">
                <div className="screen_out">
                  <div className="screen_out1">
                    <div className="screen">
                      <span className="notfound_text">Check Your Network :(</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="lines">
                <div className="line1" />
                <div className="line2" />
                <div className="line3" />
              </div>
              <div className="buttons_div">
                <div className="b1">
                  <div />
                </div>
                <div className="b2" />
                <div className="speakers">
                  <div className="g1">
                    <div className="g11" />
                    <div className="g12" />
                    <div className="g13" />
                  </div>
                  <div className="g" />
                  <div className="g" />
                </div>
              </div>
            </div>
            <div className="bottom">
              <div className="base1" />
              <div className="base2" />
              <div className="base3" />
            </div>
          </div>
        </div>
      </div>

      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '38ch', textAlign: 'center', margin: 0 }}>
        You appear to be offline. Reconnect to Wi-Fi or mobile data to keep syncing with FORGE &amp; IRON.
      </p>

      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          if (navigator.onLine) {
            setOffline(false);
          } else {
            window.location.reload();
          }
        }}
      >
        <RefreshCw size={16} />
        Retry Connection
      </button>
    </div>
  );
}
