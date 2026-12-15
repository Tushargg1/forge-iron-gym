interface ExerciseVisualProps {
  exerciseId: string;
  name: string;
  size?: number;
}

export interface ExerciseGuide {
  steps: string[];
  breathing: string;
}

const EXERCISE_GUIDES: Record<string, ExerciseGuide> = {
  ex_bench: {
    steps: [
      'Lie flat with eyes under the bar, feet planted, and shoulder blades pinched together.',
      'Lower the bar with control to mid-chest, keeping elbows at roughly 45 degrees.',
      'Drive feet into the floor and press the bar back up to full lockout.',
    ],
    breathing: 'Inhale on the descent, brace core, exhale as you press up.',
  },
  ex_incline_db: {
    steps: [
      'Set bench to 30–45 degrees and press dumbbells up over your upper chest.',
      'Lower dumbbells slowly until elbows are just below shoulder level.',
      'Press back up in a slight arc without clanking the weights together.',
    ],
    breathing: 'Inhale while lowering, exhale smoothly on the press.',
  },
  ex_ohp: {
    steps: [
      'Grip just outside shoulder width, brace abs and glutes tight.',
      'Press straight overhead, tucking your chin slightly as the weight passes your face.',
      'Lock out with biceps beside your ears, then lower under control.',
    ],
    breathing: 'Big breath and brace before pressing; exhale at the top.',
  },
  ex_lat_raise: {
    steps: [
      'Stand tall holding dumbbells at your sides with a soft elbow bend.',
      'Raise arms out to the sides until parallel to the floor, leading with elbows.',
      'Lower slowly over 2 seconds without swinging your torso.',
    ],
    breathing: 'Exhale as you lift, inhale as you lower.',
  },
  ex_tricep_push: {
    steps: [
      'Keep elbows pinned tightly to your ribs and torso upright.',
      'Push the handle down until your arms are fully straight and triceps squeeze.',
      'Control the return until forearms are parallel to the floor.',
    ],
    breathing: 'Exhale on the push down, inhale on the return.',
  },
  ex_pushups: {
    steps: [
      'Hands slightly wider than shoulders, body in a rigid straight line.',
      'Lower chest toward the floor over 2 seconds with elbows angled at 45 degrees.',
      'Push through your palms back to full plank lockout.',
    ],
    breathing: 'Inhale on the way down, exhale as you push up.',
  },
  ex_lat_pulldown: {
    steps: [
      'Grip the bar slightly wider than shoulder width and secure knees under the pad.',
      'Pull elbows down toward your hips until the bar reaches upper chest.',
      'Control the bar back up to a full overhead stretch.',
    ],
    breathing: 'Exhale as you pull down, inhale on the controlled stretch.',
  },
  ex_barbell_row: {
    steps: [
      'Hinge at the hips with a flat back and chest proud.',
      'Pull the bar or handle toward your lower ribs, squeezing shoulder blades together.',
      'Lower fully without rounding your lower back.',
    ],
    breathing: 'Exhale as you row, inhale as you extend.',
  },
  ex_face_pull: {
    steps: [
      'Set cable at upper-chest height with a rope attachment.',
      'Pull the rope toward your forehead while rotating thumbs backward.',
      'Pause 1 second at peak contraction before returning.',
    ],
    breathing: 'Exhale on the pull, inhale on the return.',
  },
  ex_bicep_curl: {
    steps: [
      'Stand tall with elbows fixed beside your torso.',
      'Curl the weight up by flexing only at the elbow, squeezing biceps at the top.',
      'Lower slowly all the way down without swinging.',
    ],
    breathing: 'Exhale while curling up, inhale while lowering.',
  },
  ex_hammer_curl: {
    steps: [
      'Hold dumbbells with a neutral (palms facing each other) grip.',
      'Curl smoothly up toward your shoulders while keeping elbows still.',
      'Lower under control to full arm extension.',
    ],
    breathing: 'Exhale on the curl up, inhale on the descent.',
  },
  ex_squat: {
    steps: [
      'Stand shoulder-width apart with toes slightly turned out and chest upright.',
      'Push hips back and bend knees until thighs are at least parallel to the floor.',
      'Drive through mid-foot back up to standing lockout.',
    ],
    breathing: 'Deep brace at the top, squat down, exhale past the sticking point.',
  },
  ex_leg_press: {
    steps: [
      'Place feet shoulder-width on the sled and keep lower back pressed into the pad.',
      'Unlock safeties and lower the sled until knees reach 90 degrees.',
      'Press through heels without locking knees hard at the top.',
    ],
    breathing: 'Inhale as the sled comes down, exhale as you press away.',
  },
  ex_rdl: {
    steps: [
      'Hold the bar at hip level with a slight knee bend and braced lats.',
      'Push hips straight back while sliding the bar down your thighs/shins.',
      'Stop when you feel a deep hamstring stretch, then drive hips forward.',
    ],
    breathing: 'Inhale during the hinge, exhale as you stand tall.',
  },
  ex_leg_curl: {
    steps: [
      'Align knees with the machine pivot and secure the lap pad.',
      'Curl heels back smoothly toward your glutes.',
      'Return slowly for a 2-second eccentric.',
    ],
    breathing: 'Exhale on the curl, inhale on the return.',
  },
  ex_calf_raise: {
    steps: [
      'Stand on the edge of a step with heels hanging slightly below parallel.',
      'Push up onto the balls of your feet and pause 1 second at the top.',
      'Lower slowly for a full calf stretch.',
    ],
    breathing: 'Exhale pushing up, inhale lowering.',
  },
  ex_incline_walk: {
    steps: [
      'Set treadmill incline to 10–12% and a brisk, sustainable pace.',
      'Walk tall without leaning heavily on the handrails.',
      'Maintain steady nasal/rhythmic breathing throughout.',
    ],
    breathing: 'Steady rhythmic inhales and exhales.',
  },
  ex_cycling: {
    steps: [
      'Adjust seat height so your knee has a slight bend at the bottom of the stroke.',
      'Alternate 45s high-cadence / high-resistance efforts with 45s easy spinning.',
      'Keep shoulders relaxed and core engaged.',
    ],
    breathing: 'Controlled deep breaths during recovery intervals.',
  },
  ex_rowing: {
    steps: [
      'Drive powerfully through your legs first, then lean back slightly and pull to lower ribs.',
      'Reverse the sequence: arms forward, hinge torso, then bend knees.',
      'Keep a smooth 1:2 drive-to-recovery tempo.',
    ],
    breathing: 'Exhale on the pull, inhale on the recovery.',
  },
  ex_hiit_sled: {
    steps: [
      'Grip sled handles with arms slightly bent and torso angled at 45 degrees.',
      'Drive with short, powerful steps across the turf.',
      'Rest 45–60 seconds between rounds.',
    ],
    breathing: 'Short forceful exhales on each stride.',
  },
  ex_plank_core: {
    steps: [
      'Elbows directly under shoulders, glutes and abs squeezed tight.',
      'Keep hips level — avoid sagging or piking up.',
      'Hold steady tension for the full prescribed duration.',
    ],
    breathing: 'Slow, controlled breaths while keeping abs braced.',
  },
  ex_mobility: {
    steps: [
      'Move slowly through hip 90/90s, thoracic rotations, and shoulder pass-throughs.',
      'Pause 5 seconds at end-range without forcing pain.',
      'Focus on smooth joint control.',
    ],
    breathing: 'Long 4-second inhales and 6-second exhales.',
  },
};

export function getExerciseGuide(exerciseId: string): ExerciseGuide {
  return (
    EXERCISE_GUIDES[exerciseId] || {
      steps: [
        'Set up with balanced posture and a braced core.',
        'Move through the full range of motion under control.',
        'Avoid momentum and focus on the target muscle.',
      ],
      breathing: 'Exhale on exertion, inhale on the controlled return.',
    }
  );
}

/**
 * Animated form-demonstration illustration for every exercise in the library,
 * showing athlete posture, equipment, and live rep motion.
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
        const shoulderY = isIncline ? '35' : '42';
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
            {/* Articulated arm connected from shoulder to bar */}
            <line
              x1="36"
              y1={shoulderY}
              x2="36"
              y2="20"
              stroke="var(--text-primary)"
              strokeWidth="2.8"
              strokeLinecap="round"
            >
              <animate attributeName="y2" values="30;17;30" dur="1.6s" repeatCount="indefinite" />
            </line>
            {/* Moving barbell */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 10; 0 -3; 0 10"
                dur="1.6s"
                repeatCount="indefinite"
              />
              <line x1="20" y1="20" x2="52" y2="20" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
              <rect x="17" y="15" width="4" height="10" rx="1" fill="var(--accent)" />
              <rect x="51" y="15" width="4" height="10" rx="1" fill="var(--accent)" />
            </g>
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
                <g className="anim-wing-left">
                  <line x1="32" y1="27" x2="14" y2="27" stroke="var(--text-primary)" strokeWidth="2.6" strokeLinecap="round" />
                  <rect x="10" y="24" width="5" height="6" rx="1" fill="var(--accent)" />
                </g>
                <g className="anim-wing-right">
                  <line x1="32" y1="27" x2="50" y2="27" stroke="var(--text-primary)" strokeWidth="2.6" strokeLinecap="round" />
                  <rect x="49" y="24" width="5" height="6" rx="1" fill="var(--accent)" />
                </g>
              </>
            ) : (
              <>
                <line x1="26" y1="28" x2="24" y2="14" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round">
                  <animate attributeName="y2" values="23;11;23" dur="1.6s" repeatCount="indefinite" />
                </line>
                <line x1="38" y1="28" x2="40" y2="14" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round">
                  <animate attributeName="y2" values="23;11;23" dur="1.6s" repeatCount="indefinite" />
                </line>
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0 9; 0 -3; 0 9"
                    dur="1.6s"
                    repeatCount="indefinite"
                  />
                  <line x1="16" y1="14" x2="48" y2="14" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
                  <rect x="14" y="10" width="4" height="8" rx="1" fill="var(--accent)" />
                  <rect x="46" y="10" width="4" height="8" rx="1" fill="var(--accent)" />
                </g>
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
            {isSquat ? (
              <>
                {/* Squatting upper body + knees */}
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0 0; 0 11; 0 0"
                    dur="1.8s"
                    repeatCount="indefinite"
                  />
                  <circle cx="32" cy="18" r="4.5" fill="var(--text-primary)" />
                  <line x1="14" y1="23" x2="50" y2="23" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
                  <rect x="12" y="18" width="4" height="10" rx="1" fill="var(--accent)" />
                  <rect x="48" y="18" width="4" height="10" rx="1" fill="var(--accent)" />
                  <line x1="32" y1="23" x2="26" y2="37" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
                </g>
                {/* Articulated knee-to-ankle */}
                <line x1="26" y1="37" x2="36" y2="45" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round">
                  <animate attributeName="y1" values="37;48;37" dur="1.8s" repeatCount="indefinite" />
                  <animate attributeName="x1" values="26;23;26" dur="1.8s" repeatCount="indefinite" />
                </line>
                <line x1="36" y1="45" x2="32" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <g className="anim-press">
                <circle cx="32" cy="16" r="4.5" fill="var(--text-primary)" />
                <line x1="14" y1="21" x2="50" y2="21" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
                <rect x="12" y="16" width="4" height="10" rx="1" fill="var(--accent)" />
                <rect x="48" y="16" width="4" height="10" rx="1" fill="var(--accent)" />
                <line x1="32" y1="21" x2="32" y2="40" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="32" y1="40" x2="28" y2="54" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
                <line x1="32" y1="40" x2="36" y2="54" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
              </g>
            )}
            <line x1="20" y1="57" x2="44" y2="57" stroke="var(--text-muted)" strokeWidth="2.5" />
          </g>
        );
      }

      case 'ex_rdl':
      case 'ex_barbell_row': {
        return (
          <g>
            <g className="anim-hinge">
              <circle cx="43" cy="24" r="4.5" fill="var(--text-primary)" />
              <line x1="40" y1="27" x2="25" y2="38" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="36" y1="30" x2="36" y2="46" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="24" y1="47" x2="48" y2="47" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
              <circle cx="24" cy="47" r="4" fill="var(--accent)" />
              <circle cx="48" cy="47" r="4" fill="var(--accent)" />
            </g>
            <line x1="25" y1="38" x2="23" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="25" y1="38" x2="31" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      }

      case 'ex_leg_press':
      case 'ex_leg_curl': {
        return (
          <g>
            <line x1="14" y1="52" x2="50" y2="52" stroke="var(--text-muted)" strokeWidth="2.5" />
            <line x1="16" y1="52" x2="24" y2="36" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="20" cy="30" r="4" fill="var(--text-primary)" />
            <line x1="22" y1="34" x2="28" y2="46" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="28" y1="46" x2="44" y2="26" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round">
              <animate attributeName="x2" values="38;47;38" dur="1.5s" repeatCount="indefinite" />
              <animate attributeName="y2" values="33;23;33" dur="1.5s" repeatCount="indefinite" />
            </line>
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="-5 6; 4 -4; -5 6"
                dur="1.5s"
                repeatCount="indefinite"
              />
              <line x1="41" y1="18" x2="49" y2="32" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        );
      }

      case 'ex_lat_pulldown':
      case 'ex_tricep_push':
      case 'ex_face_pull': {
        return (
          <g>
            <line x1="48" y1="10" x2="48" y2="56" stroke="var(--text-muted)" strokeWidth="3" />
            <line x1="30" y1="10" x2="48" y2="10" stroke="var(--text-muted)" strokeWidth="3" />
            <line x1="32" y1="10" x2="32" y2="22" stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 2">
              <animate attributeName="y2" values="18;30;18" dur="1.6s" repeatCount="indefinite" />
            </line>
            <line x1="22" y1="22" x2="42" y2="22" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round">
              <animate attributeName="y1" values="18;30;18" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="y2" values="18;30;18" dur="1.6s" repeatCount="indefinite" />
            </line>
            <circle cx="28" cy="28" r="4" fill="var(--text-primary)" />
            <line x1="28" y1="33" x2="28" y2="46" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="28" y1="46" x2="22" y2="56" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="28" y1="34" x2="36" y2="22" stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round">
              <animate attributeName="y2" values="18;30;18" dur="1.6s" repeatCount="indefinite" />
            </line>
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
            <line x1="28" y1="26" x2="36" y2="34" stroke="var(--text-primary)" strokeWidth="2.8" strokeLinecap="round" />
            <g className="anim-curl">
              <line x1="36" y1="34" x2="44" y2="34" stroke="var(--text-primary)" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="45" cy="34" r="4" fill="var(--accent)" />
            </g>
          </g>
        );
      }

      case 'ex_pushups':
      case 'ex_plank_core':
      case 'ex_mobility': {
        return (
          <g>
            <line x1="10" y1="52" x2="54" y2="52" stroke="var(--text-muted)" strokeWidth="2.5" />
            <g className={exerciseId === 'ex_pushups' ? 'anim-squat' : 'anim-press'}>
              <circle cx="46" cy="34" r="4" fill="var(--text-primary)" />
              <line x1="42" y1="37" x2="16" y2="47" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="40" y1="38" x2="40" y2="50" stroke="var(--accent)" strokeWidth="2.8" strokeLinecap="round" />
            </g>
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
            <line x1="12" y1="52" x2="52" y2="44" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" />
            <g className="anim-stride">
              <circle cx="34" cy="18" r="4.5" fill="var(--text-primary)" />
              <line x1="33" y1="23" x2="29" y2="36" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="29" y1="36" x2="20" y2="48" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
              <line x1="29" y1="36" x2="40" y2="44" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
              <path d="M44 24 L52 24 L48 18" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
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
        overflow: 'hidden',
      }}
    >
      <svg
        width={size - 8}
        height={size - 8}
        viewBox="0 0 64 64"
        role="img"
        aria-label={`${name} animated form illustration`}
      >
        {renderScene()}
      </svg>
    </div>
  );
}
