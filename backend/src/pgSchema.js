/**
 * Normalized relational PostgreSQL schema & row-level diff sync for Forge & Iron.
 *
 * Each collection lives in its own indexed relational table.
 * Core queryable fields use typed SQL columns; optional/evolving fields are preserved in `extra JSONB`
 * so existing API payloads remain 100% lossless while supporting SQL analytics, constraints, and row-level writes.
 */

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'active',
  membership_plan TEXT,
  fee_amount NUMERIC(10, 2) DEFAULT 0,
  last_paid_date TEXT,
  fee_due_date TEXT,
  joined_at TEXT,
  goal TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role, status);

CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  check_in_time TEXT,
  check_out_time TEXT,
  duration_minutes INTEGER,
  workout_type TEXT,
  note TEXT,
  marked_by TEXT,
  exit_marked_by TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance (user_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  trainer TEXT,
  day_of_week TEXT,
  date TEXT,
  start_time TEXT,
  end_time TEXT,
  location TEXT,
  capacity INTEGER,
  description TEXT,
  enrolled_user_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  bill_number TEXT,
  user_id TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  plan TEXT,
  paid_date TEXT,
  next_due_date TEXT,
  method TEXT,
  status TEXT DEFAULT 'paid',
  note TEXT,
  recorded_by TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments (user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT,
  title TEXT,
  message TEXT,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders (user_id);

CREATE TABLE IF NOT EXISTS workout_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  exercise_id TEXT,
  name TEXT,
  muscle_group TEXT,
  duration_min INTEGER,
  calories INTEGER,
  completed_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_workout_logs_user_date ON workout_logs (user_id, date);

CREATE TABLE IF NOT EXISTS complaints (
  id TEXT PRIMARY KEY,
  category TEXT,
  subject TEXT,
  message TEXT,
  status TEXT DEFAULT 'open',
  admin_note TEXT,
  created_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS member_reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  rating INTEGER,
  comment TEXT,
  created_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS member_badges (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  badge_id TEXT,
  label TEXT,
  icon TEXT,
  trainer_id TEXT,
  trainer_name TEXT,
  note TEXT,
  awarded_date TEXT,
  awarded_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_member_badges_member_id ON member_badges (member_id);
CREATE INDEX IF NOT EXISTS idx_member_badges_trainer_id ON member_badges (trainer_id);

CREATE TABLE IF NOT EXISTS trainer_ratings (
  id TEXT PRIMARY KEY,
  trainer_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT,
  updated_at_src TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trainer_ratings_trainer_id ON trainer_ratings (trainer_id);

CREATE TABLE IF NOT EXISTS trainer_chats (
  id TEXT PRIMARY KEY,
  trainer_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  sender_id TEXT,
  sender_role TEXT,
  sender_name TEXT,
  text TEXT,
  created_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trainer_chats_thread ON trainer_chats (trainer_id, member_id, created_at);

CREATE TABLE IF NOT EXISTS admin_queries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_role TEXT,
  category TEXT,
  subject TEXT,
  status TEXT DEFAULT 'open',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TEXT,
  updated_at_src TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_queries_user_id ON admin_queries (user_id);

CREATE TABLE IF NOT EXISTS pt_bookings (
  id TEXT PRIMARY KEY,
  trainer_id TEXT NOT NULL,
  trainer_name TEXT,
  member_id TEXT NOT NULL,
  member_name TEXT,
  date TEXT,
  slot_time TEXT,
  duration_min INTEGER,
  goal_note TEXT,
  status TEXT DEFAULT 'confirmed',
  created_at TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pt_bookings_trainer_date ON pt_bookings (trainer_id, date);

CREATE TABLE IF NOT EXISTS nutrition_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  water_ml INTEGER DEFAULT 0,
  meals JSONB NOT NULL DEFAULT '[]'::jsonb,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_nutrition_logs_user_date ON nutrition_logs (user_id, date);

CREATE TABLE IF NOT EXISTS gym_settings (
  id TEXT PRIMARY KEY,
  gym_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

function splitExtra(obj, knownKeys) {
  const extra = {};
  const known = new Set(knownKeys);
  for (const [k, v] of Object.entries(obj || {})) {
    if (!known.has(k) && v !== undefined) extra[k] = v;
  }
  return extra;
}

const TABLE_SPECS = [
  {
    dbKey: 'users',
    table: 'users',
    columns: [
      'id',
      'email',
      'name',
      'phone',
      'password_hash',
      'role',
      'status',
      'membership_plan',
      'fee_amount',
      'last_paid_date',
      'fee_due_date',
      'joined_at',
      'goal',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (u) => {
      const known = [
        'id',
        'email',
        'name',
        'phone',
        'passwordHash',
        'role',
        'status',
        'membershipPlan',
        'feeAmount',
        'lastPaidDate',
        'feeDueDate',
        'joinedAt',
        'goal',
      ];
      return {
        id: u.id,
        email: String(u.email || '').toLowerCase(),
        name: u.name || '',
        phone: u.phone ?? null,
        password_hash: u.passwordHash ?? null,
        role: u.role || 'member',
        status: u.status || 'active',
        membership_plan: u.membershipPlan ?? null,
        fee_amount: Number(u.feeAmount ?? 0),
        last_paid_date: u.lastPaidDate ?? null,
        fee_due_date: u.feeDueDate ?? null,
        joined_at: u.joinedAt ?? null,
        goal: u.goal ?? null,
        extra: JSON.stringify(splitExtra(u, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      email: r.email,
      name: r.name,
      phone: r.phone ?? '',
      passwordHash: r.password_hash ?? undefined,
      role: r.role,
      status: r.status,
      membershipPlan: r.membership_plan ?? '',
      feeAmount: r.fee_amount !== null ? Number(r.fee_amount) : 0,
      lastPaidDate: r.last_paid_date ?? '',
      feeDueDate: r.fee_due_date ?? '',
      joinedAt: r.joined_at ?? '',
      goal: r.goal ?? '',
    }),
  },
  {
    dbKey: 'attendance',
    table: 'attendance',
    columns: [
      'id',
      'user_id',
      'date',
      'check_in_time',
      'check_out_time',
      'duration_minutes',
      'workout_type',
      'note',
      'marked_by',
      'exit_marked_by',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (a) => {
      const known = [
        'id',
        'userId',
        'date',
        'checkInTime',
        'checkOutTime',
        'durationMinutes',
        'workoutType',
        'note',
        'markedBy',
        'exitMarkedBy',
      ];
      return {
        id: a.id,
        user_id: a.userId,
        date: a.date,
        check_in_time: a.checkInTime ?? null,
        check_out_time: a.checkOutTime ?? null,
        duration_minutes: a.durationMinutes !== null && a.durationMinutes !== undefined ? Number(a.durationMinutes) : null,
        workout_type: a.workoutType ?? null,
        note: a.note ?? null,
        marked_by: a.markedBy ?? null,
        exit_marked_by: a.exitMarkedBy ?? null,
        extra: JSON.stringify(splitExtra(a, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      userId: r.user_id,
      date: r.date,
      checkInTime: r.check_in_time,
      checkOutTime: r.check_out_time,
      durationMinutes: r.duration_minutes,
      workoutType: r.workout_type,
      note: r.note,
      markedBy: r.marked_by,
      exitMarkedBy: r.exit_marked_by,
    }),
  },
  {
    dbKey: 'classes',
    table: 'classes',
    columns: [
      'id',
      'title',
      'category',
      'trainer',
      'day_of_week',
      'date',
      'start_time',
      'end_time',
      'location',
      'capacity',
      'description',
      'enrolled_user_ids',
      'extra',
    ],
    jsonCols: new Set(['enrolled_user_ids', 'extra']),
    toRow: (c) => {
      const known = [
        'id',
        'title',
        'category',
        'trainer',
        'dayOfWeek',
        'date',
        'startTime',
        'endTime',
        'location',
        'capacity',
        'description',
        'enrolledUserIds',
      ];
      return {
        id: c.id,
        title: c.title || '',
        category: c.category ?? null,
        trainer: c.trainer ?? null,
        day_of_week: c.dayOfWeek ?? null,
        date: c.date ?? null,
        start_time: c.startTime ?? null,
        end_time: c.endTime ?? null,
        location: c.location ?? null,
        capacity: c.capacity !== undefined && c.capacity !== null ? Number(c.capacity) : null,
        description: c.description ?? null,
        enrolled_user_ids: JSON.stringify(c.enrolledUserIds || []),
        extra: JSON.stringify(splitExtra(c, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      title: r.title,
      category: r.category,
      trainer: r.trainer,
      dayOfWeek: r.day_of_week,
      date: r.date ?? '',
      startTime: r.start_time,
      endTime: r.end_time,
      location: r.location,
      capacity: r.capacity,
      description: r.description,
      enrolledUserIds: r.enrolled_user_ids || [],
    }),
  },
  {
    dbKey: 'payments',
    table: 'payments',
    columns: [
      'id',
      'bill_number',
      'user_id',
      'amount',
      'plan',
      'paid_date',
      'next_due_date',
      'method',
      'status',
      'note',
      'recorded_by',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (p) => {
      const known = [
        'id',
        'billNumber',
        'userId',
        'amount',
        'plan',
        'paidDate',
        'nextDueDate',
        'method',
        'status',
        'note',
        'recordedBy',
      ];
      return {
        id: p.id,
        bill_number: p.billNumber ?? null,
        user_id: p.userId,
        amount: Number(p.amount ?? 0),
        plan: p.plan ?? null,
        paid_date: p.paidDate ?? null,
        next_due_date: p.nextDueDate ?? null,
        method: p.method ?? null,
        status: p.status ?? 'paid',
        note: p.note ?? null,
        recorded_by: p.recordedBy ?? null,
        extra: JSON.stringify(splitExtra(p, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      ...(r.bill_number ? { billNumber: r.bill_number } : {}),
      userId: r.user_id,
      amount: Number(r.amount),
      plan: r.plan,
      paidDate: r.paid_date,
      nextDueDate: r.next_due_date,
      method: r.method,
      status: r.status || 'paid',
      note: r.note,
      recordedBy: r.recorded_by,
    }),
  },
  {
    dbKey: 'reminders',
    table: 'reminders',
    columns: ['id', 'user_id', 'type', 'title', 'message', 'read', 'created_at', 'extra'],
    jsonCols: new Set(['extra']),
    toRow: (r) => {
      const known = ['id', 'userId', 'type', 'title', 'message', 'read', 'createdAt'];
      return {
        id: r.id,
        user_id: r.userId,
        type: r.type ?? null,
        title: r.title ?? null,
        message: r.message ?? null,
        read: Boolean(r.read),
        created_at: r.createdAt ?? null,
        extra: JSON.stringify(splitExtra(r, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      userId: r.user_id,
      type: r.type,
      title: r.title,
      message: r.message,
      read: Boolean(r.read),
      createdAt: r.created_at,
    }),
  },
  {
    dbKey: 'workoutLogs',
    table: 'workout_logs',
    columns: [
      'id',
      'user_id',
      'date',
      'exercise_id',
      'name',
      'muscle_group',
      'duration_min',
      'calories',
      'completed_at',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (w) => {
      const known = [
        'id',
        'userId',
        'date',
        'exerciseId',
        'name',
        'muscleGroup',
        'durationMin',
        'calories',
        'completedAt',
      ];
      return {
        id: w.id,
        user_id: w.userId,
        date: w.date,
        exercise_id: w.exerciseId ?? null,
        name: w.name ?? null,
        muscle_group: w.muscleGroup ?? null,
        duration_min: w.durationMin !== undefined && w.durationMin !== null ? Number(w.durationMin) : null,
        calories: w.calories !== undefined && w.calories !== null ? Number(w.calories) : null,
        completed_at: w.completedAt ?? null,
        extra: JSON.stringify(splitExtra(w, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      userId: r.user_id,
      date: r.date,
      exerciseId: r.exercise_id,
      name: r.name,
      muscleGroup: r.muscle_group,
      durationMin: r.duration_min,
      calories: r.calories,
      completedAt: r.completed_at,
    }),
  },
  {
    dbKey: 'complaints',
    table: 'complaints',
    columns: ['id', 'category', 'subject', 'message', 'status', 'admin_note', 'created_at', 'extra'],
    jsonCols: new Set(['extra']),
    toRow: (c) => {
      const known = ['id', 'category', 'subject', 'message', 'status', 'adminNote', 'createdAt'];
      return {
        id: c.id,
        category: c.category ?? null,
        subject: c.subject ?? null,
        message: c.message ?? null,
        status: c.status ?? 'open',
        admin_note: c.adminNote ?? '',
        created_at: c.createdAt ?? null,
        extra: JSON.stringify(splitExtra(c, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      category: r.category,
      subject: r.subject,
      message: r.message,
      status: r.status,
      adminNote: r.admin_note ?? '',
      createdAt: r.created_at,
    }),
  },
  {
    dbKey: 'memberReviews',
    table: 'member_reviews',
    columns: ['id', 'user_id', 'rating', 'comment', 'created_at', 'extra'],
    jsonCols: new Set(['extra']),
    toRow: (m) => {
      const known = ['id', 'userId', 'rating', 'comment', 'createdAt'];
      return {
        id: m.id,
        user_id: m.userId ?? null,
        rating: m.rating !== undefined && m.rating !== null ? Number(m.rating) : null,
        comment: m.comment ?? null,
        created_at: m.createdAt ?? null,
        extra: JSON.stringify(splitExtra(m, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      userId: r.user_id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
    }),
  },
  {
    dbKey: 'memberBadges',
    table: 'member_badges',
    columns: [
      'id',
      'member_id',
      'badge_id',
      'label',
      'icon',
      'trainer_id',
      'trainer_name',
      'note',
      'awarded_date',
      'awarded_at',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (b) => {
      const known = [
        'id',
        'memberId',
        'badgeId',
        'label',
        'icon',
        'trainerId',
        'trainerName',
        'note',
        'awardedDate',
        'awardedAt',
      ];
      return {
        id: b.id,
        member_id: b.memberId,
        badge_id: b.badgeId ?? null,
        label: b.label ?? null,
        icon: b.icon ?? null,
        trainer_id: b.trainerId ?? null,
        trainer_name: b.trainerName ?? null,
        note: b.note ?? null,
        awarded_date: b.awardedDate ?? null,
        awarded_at: b.awardedAt ?? null,
        extra: JSON.stringify(splitExtra(b, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      memberId: r.member_id,
      badgeId: r.badge_id,
      label: r.label,
      icon: r.icon,
      trainerId: r.trainer_id,
      trainerName: r.trainer_name,
      note: r.note,
      awardedDate: r.awarded_date,
      awardedAt: r.awarded_at,
    }),
  },
  {
    dbKey: 'trainerRatings',
    table: 'trainer_ratings',
    columns: ['id', 'trainer_id', 'member_id', 'rating', 'comment', 'updated_at_src', 'extra'],
    jsonCols: new Set(['extra']),
    toRow: (t) => {
      const known = ['id', 'trainerId', 'memberId', 'rating', 'comment', 'updatedAt'];
      return {
        id: t.id,
        trainer_id: t.trainerId,
        member_id: t.memberId,
        rating: Number(t.rating ?? 0),
        comment: t.comment ?? null,
        updated_at_src: t.updatedAt ?? null,
        extra: JSON.stringify(splitExtra(t, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      trainerId: r.trainer_id,
      memberId: r.member_id,
      rating: r.rating,
      comment: r.comment,
      updatedAt: r.updated_at_src,
    }),
  },
  {
    dbKey: 'trainerChats',
    table: 'trainer_chats',
    columns: [
      'id',
      'trainer_id',
      'member_id',
      'sender_id',
      'sender_role',
      'sender_name',
      'text',
      'created_at',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (c) => {
      const known = [
        'id',
        'trainerId',
        'memberId',
        'senderId',
        'senderRole',
        'senderName',
        'text',
        'createdAt',
      ];
      return {
        id: c.id,
        trainer_id: c.trainerId,
        member_id: c.memberId,
        sender_id: c.senderId ?? null,
        sender_role: c.senderRole ?? null,
        sender_name: c.senderName ?? null,
        text: c.text ?? '',
        created_at: c.createdAt ?? null,
        extra: JSON.stringify(splitExtra(c, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      trainerId: r.trainer_id,
      memberId: r.member_id,
      senderId: r.sender_id,
      senderRole: r.sender_role,
      senderName: r.sender_name,
      text: r.text,
      createdAt: r.created_at,
    }),
  },
  {
    dbKey: 'adminQueries',
    table: 'admin_queries',
    columns: [
      'id',
      'user_id',
      'user_role',
      'category',
      'subject',
      'status',
      'messages',
      'created_at',
      'updated_at_src',
      'extra',
    ],
    jsonCols: new Set(['messages', 'extra']),
    toRow: (q) => {
      const known = [
        'id',
        'userId',
        'userRole',
        'category',
        'subject',
        'status',
        'messages',
        'createdAt',
        'updatedAt',
      ];
      return {
        id: q.id,
        user_id: q.userId,
        user_role: q.userRole ?? null,
        category: q.category ?? null,
        subject: q.subject ?? null,
        status: q.status ?? 'open',
        messages: JSON.stringify(q.messages || []),
        created_at: q.createdAt ?? null,
        updated_at_src: q.updatedAt ?? null,
        extra: JSON.stringify(splitExtra(q, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      userId: r.user_id,
      userRole: r.user_role,
      category: r.category,
      subject: r.subject,
      status: r.status,
      messages: r.messages || [],
      createdAt: r.created_at,
      updatedAt: r.updated_at_src,
    }),
  },
  {
    dbKey: 'ptBookings',
    table: 'pt_bookings',
    columns: [
      'id',
      'trainer_id',
      'trainer_name',
      'member_id',
      'member_name',
      'date',
      'slot_time',
      'duration_min',
      'goal_note',
      'status',
      'created_at',
      'extra',
    ],
    jsonCols: new Set(['extra']),
    toRow: (b) => {
      const known = [
        'id',
        'trainerId',
        'trainerName',
        'memberId',
        'memberName',
        'date',
        'slotTime',
        'durationMin',
        'goalNote',
        'status',
        'createdAt',
      ];
      return {
        id: b.id,
        trainer_id: b.trainerId,
        trainer_name: b.trainerName ?? null,
        member_id: b.memberId,
        member_name: b.memberName ?? null,
        date: b.date ?? null,
        slot_time: b.slotTime ?? null,
        duration_min: b.durationMin !== undefined && b.durationMin !== null ? Number(b.durationMin) : null,
        goal_note: b.goalNote ?? null,
        status: b.status ?? 'confirmed',
        created_at: b.createdAt ?? null,
        extra: JSON.stringify(splitExtra(b, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      trainerId: r.trainer_id,
      trainerName: r.trainer_name,
      memberId: r.member_id,
      memberName: r.member_name,
      date: r.date,
      slotTime: r.slot_time,
      durationMin: r.duration_min,
      goalNote: r.goal_note,
      status: r.status,
      createdAt: r.created_at,
    }),
  },
  {
    dbKey: 'nutritionLogs',
    table: 'nutrition_logs',
    columns: ['id', 'user_id', 'date', 'water_ml', 'meals', 'extra'],
    jsonCols: new Set(['meals', 'extra']),
    toRow: (n) => {
      const known = ['id', 'userId', 'date', 'waterMl', 'meals'];
      return {
        id: n.id,
        user_id: n.userId,
        date: n.date,
        water_ml: Number(n.waterMl ?? 0),
        meals: JSON.stringify(n.meals || []),
        extra: JSON.stringify(splitExtra(n, known)),
      };
    },
    fromRow: (r) => ({
      ...(r.extra || {}),
      id: r.id,
      userId: r.user_id,
      date: r.date,
      waterMl: r.water_ml,
      meals: r.meals || [],
    }),
  },
];

// Fingerprints of last synced state per table for row-level diffing
const lastFingerprints = new Map();
let lastSettingsFingerprint = null;

function buildUpsertSql(spec) {
  const placeholders = spec.columns.map((c, idx) =>
    spec.jsonCols.has(c) ? `$${idx + 1}::jsonb` : `$${idx + 1}`
  );
  const updates = spec.columns
    .filter((c) => c !== 'id')
    .map((c) => `${c} = EXCLUDED.${c}`);
  updates.push('updated_at = NOW()');
  return `INSERT INTO ${spec.table} (${spec.columns.join(', ')})
          VALUES (${placeholders.join(', ')})
          ON CONFLICT (id) DO UPDATE SET ${updates.join(', ')}`;
}

async function ensureRelationalSchema(pool) {
  await pool.query(SCHEMA_SQL);
}

function recordBaselineFingerprints(data) {
  for (const spec of TABLE_SPECS) {
    const map = new Map();
    const list = Array.isArray(data[spec.dbKey]) ? data[spec.dbKey] : [];
    for (const item of list) {
      if (item && item.id) map.set(item.id, JSON.stringify(item));
    }
    lastFingerprints.set(spec.table, map);
  }
  lastSettingsFingerprint = JSON.stringify(data.settings || {});
}

async function loadFromRelational(pool) {
  const assembled = {};
  let totalRows = 0;

  for (const spec of TABLE_SPECS) {
    const { rows } = await pool.query(`SELECT * FROM ${spec.table}`);
    assembled[spec.dbKey] = rows.map(spec.fromRow);
    totalRows += rows.length;
  }

  const settingsRes = await pool.query(
    `SELECT data FROM gym_settings WHERE id = 'default' LIMIT 1`
  );
  const hasSettings = settingsRes.rows.length > 0;
  if (hasSettings) {
    assembled.settings = settingsRes.rows[0].data || {};
    totalRows += 1;
  }

  return { data: totalRows > 0 ? assembled : null, totalRows, hasSettings };
}

async function loadLegacyJsonbCollections(pool) {
  const existsRes = await pool.query(
    `SELECT to_regclass('public.gym_collections') AS tbl`
  );
  if (!existsRes.rows[0]?.tbl) return null;
  const { rows } = await pool.query('SELECT key, data FROM gym_collections');
  if (rows.length === 0) return null;
  const assembled = {};
  for (const row of rows) {
    assembled[row.key] = row.data;
  }
  return assembled;
}

async function syncRelationalDiff(pool, data, { forceAll = false } = {}) {
  const client = await pool.connect();
  let writes = 0;
  let deletes = 0;
  const nextFingerprints = new Map();

  try {
    await client.query('BEGIN');

    for (const spec of TABLE_SPECS) {
      const prevMap = forceAll ? new Map() : lastFingerprints.get(spec.table) || new Map();
      const currMap = new Map();
      const list = Array.isArray(data[spec.dbKey]) ? data[spec.dbKey] : [];
      const upsertSql = buildUpsertSql(spec);

      for (const item of list) {
        if (!item || !item.id) continue;
        const fp = JSON.stringify(item);
        currMap.set(item.id, fp);
        if (forceAll || prevMap.get(item.id) !== fp) {
          const row = spec.toRow(item);
          const vals = spec.columns.map((c) => row[c]);
          await client.query(upsertSql, vals);
          writes += 1;
        }
      }

      if (!forceAll && prevMap.size > 0) {
        const deletedIds = [];
        for (const prevId of prevMap.keys()) {
          if (!currMap.has(prevId)) deletedIds.push(prevId);
        }
        if (deletedIds.length > 0) {
          await client.query(`DELETE FROM ${spec.table} WHERE id = ANY($1::text[])`, [deletedIds]);
          deletes += deletedIds.length;
        }
      }

      nextFingerprints.set(spec.table, currMap);
    }

    const settingsObj = data.settings || {};
    const settingsFp = JSON.stringify(settingsObj);
    if (forceAll || settingsFp !== lastSettingsFingerprint) {
      await client.query(
        `INSERT INTO gym_settings (id, gym_name, contact_email, contact_phone, data, updated_at)
         VALUES ('default', $1, $2, $3, $4::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET
           gym_name = EXCLUDED.gym_name,
           contact_email = EXCLUDED.contact_email,
           contact_phone = EXCLUDED.contact_phone,
           data = EXCLUDED.data,
           updated_at = NOW()`,
        [
          settingsObj.gymName ?? null,
          settingsObj.contactEmail ?? null,
          settingsObj.contactPhone ?? null,
          settingsFp,
        ]
      );
      writes += 1;
    }

    await client.query('COMMIT');

    // Commit succeeded — advance baseline fingerprints
    for (const [k, v] of nextFingerprints.entries()) {
      lastFingerprints.set(k, v);
    }
    lastSettingsFingerprint = settingsFp;

    return { writes, deletes };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getRelationalTableCounts(pool) {
  const counts = {};
  for (const spec of TABLE_SPECS) {
    const { rows } = await pool.query(`SELECT count(*)::int AS count FROM ${spec.table}`);
    counts[spec.table] = rows[0]?.count ?? 0;
  }
  const s = await pool.query(`SELECT count(*)::int AS count FROM gym_settings`);
  counts.gym_settings = s.rows[0]?.count ?? 0;
  return counts;
}

module.exports = {
  TABLE_SPECS,
  ensureRelationalSchema,
  recordBaselineFingerprints,
  loadFromRelational,
  loadLegacyJsonbCollections,
  syncRelationalDiff,
  getRelationalTableCounts,
};
