interface ExerciseVisualProps {
  exerciseId: string;
  name: string;
  size?: number;
}

/**
 * Crisp form-demonstration illustration for every exercise in the library,
 * showing athlete posture, equipment, and movement path.
 */
export default function ExerciseVisual({
  exerciseId,
  name,
  size = 64,
}: ExerciseVisualProps) {
  const renderScene = () => {
    switch (exerciseId) {
      case 'ex_bench':
      case 'ex_incline_db': {
        const isIncline = exerciseId === 'ex_incline_db';
        return (
          <g>
            {/* Bench */}
            <line
              x1="14"
              y1={isIncline ? '44' : '48'}
              x2="48"
              y2={isIncline ? '36' : '48'}
              stroke="var(--text-muted)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line x1="20" y1="48" x2="20" y2="56" stroke="var(--text-muted)" strokeWidth="2.5" />
            <line x1="44" y1={isIncline ? '38' : '48'} x2="44" y2="56" stroke="var(--text-muted)" strokeWidth="2.5" />
            {/* Athlete lying */}
            <circle cx="46" cy={isIncline ? '28' : '42'} r="4" fill="var(--text-primary)" />
            <line
              x1="42"
              y1={isIncline ? '32' : '44'}
              x2="22"
              y2={isIncline ? '42' : '44'}
              stroke="var(--text-primary)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Arms pressing */}
            <line
              x1="36"
              y1={isIncline ? '35' : '43'}
              x2="36"
              y2="20"
              stroke="var(--text-primary)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Barbell / Dumbbells */}
            <line x1="20" y1="18" x2="52" y2="18" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            <rect x="17" y="13" width="4" height="10" rx="1" fill="var(--accent)" />
            <rect x="51" y="13" width="4" height="10" rx="1" fill="var(--accent)" />
          </g>
        );
      }

      case 'ex_ohp':
      case 'ex_lat_raise': {
        const isLateral = exerciseId === 'ex_lat_raise';
        return (
          <g>
            <circle cx="32" cy="20" r="4.5" fill="var(--text-primary)" />
            <line x1="32" y1="25" x2="32" y2="41" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="32" y1="41" x2="26" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="32" y1="41" x2="38" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            {isLateral ? (
              <>
                <line x1="32" y1="28" x2="14" y2="28" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="32" y1="28" x2="50" y2="28" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="10" y="25" width="5" height="6" rx="1" fill="var(--accent)" />
                <rect x="49" y="25" width="5" height="6" rx="1" fill="var(--accent)" />
              </>
            ) : (
              <>
                <line x1="26" y1="28" x2="24" y2="12" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="38" y1="28" x2="40" y2="12" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="16" y1="11" x2="48" y2="11" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
                <rect x="14" y="7" width="4" height="8" rx="1" fill="var(--accent)" />
                <rect x="46" y="7" width="4" height="8" rx="1" fill="var(--accent)" />
              </>
            )}
          </g>
        );
      }

      case 'ex_squat':
      case 'ex_calf_raise': {
        const isSquat = exerciseId === 'ex_squat';
        return (
          <g>
            <circle cx="32" cy={isSquat ? '22' : '16'} r="4.5" fill="var(--text-primary)" />
            {/* Barbell on shoulders */}
            <line x1="14" y1={isSquat ? '27' : '21'} x2="50" y2={isSquat ? '27' : '21'} stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            <rect x="12" y={isSquat ? '22' : '16'} width="4" height="10" rx="1" fill="var(--accent)" />
            <rect x="48" y={isSquat ? '22' : '16'} width="4" height="10" rx="1" fill="var(--accent)" />
            {isSquat ? (
              <>
                <line x1="32" y1="27" x2="26" y2="41" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="26" y1="41" x2="36" y2="47" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
                <line x1="36" y1="47" x2="32" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="32" y1="21" x2="32" y2="40" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="32" y1="40" x2="28" y2="54" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
                <line x1="32" y1="40" x2="36" y2="54" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
                <line x1="22" y1="56" x2="42" y2="56" stroke="var(--text-muted)" strokeWidth="2.5" />
              </>
            )}
          </g>
        );
      }

      case 'ex_rdl':
      case 'ex_barbell_row': {
        return (
          <g>
            {/* Hip hinge posture */}
            <circle cx="43" cy="24" r="4.5" fill="var(--text-primary)" />
            <line x1="40" y1="27" x2="25" y2="37" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="25" y1="37" x2="23" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="25" y1="37" x2="31" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            {/* Arms holding barbell */}
            <line x1="36" y1="30" x2="36" y2="46" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="24" y1="47" x2="48" y2="47" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="24" cy="47" r="4" fill="var(--accent)" />
            <circle cx="48" cy="47" r="4" fill="var(--accent)" />
          </g>
        );
      }

      case 'ex_leg_press':
      case 'ex_leg_curl': {
        return (
          <g>
            {/* Machine frame */}
            <line x1="14" y1="52" x2="50" y2="52" stroke="var(--text-muted)" strokeWidth="2.5" />
            <line x1="16" y1="52" x2="24" y2="36" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" />
            {/* Seated athlete */}
            <circle cx="20" cy="30" r="4" fill="var(--text-primary)" />
            <line x1="22" y1="34" x2="28" y2="46" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="28" y1="46" x2="44" y2="26" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            {/* Sled plate */}
            <line x1="41" y1="18" x2="49" y2="32" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      }

      case 'ex_lat_pulldown':
      case 'ex_tricep_push':
      case 'ex_face_pull': {
        return (
          <g>
            {/* Cable tower */}
            <line x1="48" y1="10" x2="48" y2="56" stroke="var(--text-muted)" strokeWidth="3" />
            <line x1="30" y1="10" x2="48" y2="10" stroke="var(--text-muted)" strokeWidth="3" />
            <line x1="32" y1="10" x2="32" y2="22" stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 2" />
            <line x1="22" y1="22" x2="42" y2="22" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            {/* Athlete */}
            <circle cx="28" cy="28" r="4" fill="var(--text-primary)" />
            <line x1="28" y1="33" x2="28" y2="46" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="28" y1="46" x2="22" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="28" y1="34" x2="36" y2="22" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      }

      case 'ex_bicep_curl':
      case 'ex_hammer_curl': {
        return (
          <g>
            <circle cx="28" cy="18" r="4.5" fill="var(--text-primary)" />
            <line x1="28" y1="23" x2="28" y2="40" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="28" y1="40" x2="24" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="28" y1="40" x2="33" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            {/* Curling arm */}
            <line x1="28" y1="26" x2="36" y2="34" stroke="var(--text-primary)" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="36" y1="34" x2="42" y2="24" stroke="var(--text-primary)" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="43" cy="22" r="4" fill="var(--accent)" />
          </g>
        );
      }

      case 'ex_pushups':
      case 'ex_plank_core':
      case 'ex_mobility': {
        return (
          <g>
            <line x1="10" y1="50" x2="54" y2="50" stroke="var(--text-muted)" strokeWidth="2.5" />
            <circle cx="46" cy="36" r="4" fill="var(--text-primary)" />
            <line x1="42" y1="39" x2="16" y2="47" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="40" y1="40" x2="40" y2="50" stroke="var(--accent)" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      }

      case 'ex_cycling':
      case 'ex_rowing':
      case 'ex_incline_walk':
      case 'ex_hiit_sled':
      default: {
        return (
          <g>
            {/* Dynamic cardio/conditioning */}
            <line x1="12" y1="52" x2="52" y2="44" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="34" cy="18" r="4.5" fill="var(--text-primary)" />
            <line x1="33" y1="23" x2="29" y2="36" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="29" y1="36" x2="20" y2="48" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="29" y1="36" x2="40" y2="44" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <path d="M44 24 L52 24 L48 18" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
    }
  };

  return (
    <div
      title={name}
      style={{
        width: size,
        height: size,
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        width={size - 8}
        height={size - 8}
        viewBox="0 0 64 64"
        role="img"
        aria-label={`${name} form illustration`}
      >
        {renderScene()}
      </svg>
    </div>
  );
}
