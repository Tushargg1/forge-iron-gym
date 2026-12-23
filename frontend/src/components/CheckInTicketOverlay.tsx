import { useEffect } from 'react';
import { formatClockTime, formatDuration } from '../utils/timeFormat';

export interface CheckInTicketData {
  action: 'checkin' | 'checkout';
  userName: string;
  date: string;
  timeIso?: string | null;
  workoutType?: string;
  streakDays?: number | null;
  durationMinutes?: number | null;
}

interface CheckInTicketOverlayProps {
  ticket: CheckInTicketData;
  onClose: () => void;
}

/**
 * Exact Uiverse "Holographic ticket" by dexter-st (https://uiverse.io/dexter-st/slippery-bird-76).
 * Displays daily check-in/exit details for 3 seconds or until the user clicks/taps anywhere.
 */
export default function CheckInTicketOverlay({ ticket, onClose }: CheckInTicketOverlayProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const isExit = ticket.action === 'checkout';
  const displayDate = (() => {
    try {
      return new Date(`${ticket.date}T00:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return ticket.date;
    }
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daily Check-In Ticket"
      className="holo-ticket-backdrop"
      onClick={onClose}
    >
      <div className="holo-ticket-card">
        <div className="holo-ticket-notes" aria-hidden="true">♪♪♪♪♪</div>
        <div className="holo-ticket-notes" aria-hidden="true">♪♪♪♪</div>
        <div className="holo-ticket-notes" aria-hidden="true">♪♪♪♪♪</div>

        <div className="holo-ticket-header">
          {isExit ? 'EXIT' : 'PASS'}
          <div className="holo-ticket-symbol">✁</div>
        </div>

        <div className="holo-ticket-body">
          <em>{isExit ? 'Session complete' : 'Day pass'}</em>
          <br />
          <strong style={{ fontWeight: 700 }}>{ticket.userName}</strong>
          <br />
          {displayDate}
          <br />
          {ticket.timeIso ? formatClockTime(ticket.timeIso) : ''}
          {ticket.workoutType ? (
            <>
              <br />
              <span style={{ fontSize: '0.82rem' }}>{ticket.workoutType}</span>
            </>
          ) : null}
        </div>

        <div className="holo-ticket-footer">
          <div className="holo-ticket-number">
            {isExit && ticket.durationMinutes ? (
              <>
                Time <span className="bold">{formatDuration(ticket.durationMinutes)}</span>
              </>
            ) : (
              <>
                Streak <span className="bold">{ticket.streakDays ?? 1}d</span>
              </>
            )}
          </div>
          <div className="holo-ticket-barcode" />
        </div>

        <div className="holo-ticket-bg holo-ticket-holographic" />
        <svg className="holo-ticket-filter" width="0" height="0" aria-hidden="true">
          <filter id="holo-ticket-bump">
            <feTurbulence
              result="noise"
              numOctaves="3"
              baseFrequency="0.7"
              type="fractalNoise"
            />
            <feSpecularLighting
              in="noise"
              result="specular"
              lightingColor="#fffffc"
              specularExponent="25"
              specularConstant="0.8"
              surfaceScale="0.15"
            >
              <fePointLight z="210" y="100" x="100" />
            </feSpecularLighting>
            <feComposite
              result="noise2"
              operator="in"
              in="specular"
              in2="SourceGraphic"
            />
            <feBlend mode="screen" in2="noise2" in="SourceGraphic" />
          </filter>
        </svg>
      </div>

      <span className="holo-ticket-hint">Tap anywhere to continue</span>
    </div>
  );
}
