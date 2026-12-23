const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const { toDateStr, addDays } = require('./utils/streaks');
const { computeBmi } = require('./utils/workoutEngine');

let pgPool = null;
function getPgPool() {
  if (!process.env.DATABASE_URL) return null;
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('localhost')
        ? false
        : { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 30000,
    });
  }
  return pgPool;
}

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'gym-db.json');

function id(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
}

function createSeedData() {
  const today = toDateStr(new Date());
  const adminPass = bcrypt.hashSync('admin123', 10);
  const memberPass = bcrypt.hashSync('member123', 10);

  const plans = [
    {
      name: 'Monthly Iron',
      price: 1999,
      durationDays: 30,
      perks: ['24/7 Floor Access', 'Daily Attendance & Streaks', 'Open Turf & Conditioning'],
    },
    {
      name: 'Quarterly Performance',
      price: 4999,
      durationDays: 90,
      perks: ['All Monthly Iron Perks', 'Unlimited Group Classes', 'Monthly InBody Scan'],
    },
    {
      name: 'Annual Elite',
      price: 14999,
      durationDays: 365,
      perks: ['All Quarterly Perks', 'Priority Event Access', '2 Guest Passes / Month'],
    },
    {
      name: 'Personal Coaching',
      price: 6999,
      durationDays: 30,
      perks: ['4x 1-on-1 Sessions', 'Custom Programming', 'Unlimited Classes & Recovery'],
    },
  ];

  const users = [
    {
      id: 'usr_admin',
      name: 'Vikramaditya Singh',
      email: 'admin@forgeiron.gym',
      phone: '+91 98201 44500',
      passwordHash: adminPass,
      role: 'admin',
      membershipPlan: 'Annual Elite',
      feeAmount: 0,
      lastPaidDate: addDays(today, -30),
      feeDueDate: addDays(today, 335),
      status: 'active',
      avatarColor: '#E85D26',
      joinedAt: addDays(today, -420),
      goal: 'Head Coach & Director',
    },
    {
      id: 'usr_trainer_vikram',
      name: 'Vikramaditya Singh (Coach)',
      email: 'vikram@forgeiron.gym',
      phone: '+91 98201 44501',
      passwordHash: bcrypt.hashSync('trainer123', 10),
      role: 'trainer',
      designation: 'Head Strength & Powerlifting Coach',
      department: 'Coaching',
      shiftTiming: '05:30 AM – 01:30 PM',
      membershipPlan: 'Staff Access',
      feeAmount: 0,
      lastPaidDate: today,
      feeDueDate: addDays(today, 365),
      status: 'active',
      avatarColor: '#E85D26',
      joinedAt: addDays(today, -400),
      goal: 'Head Strength & Powerlifting Coach',
    },
    {
      id: 'usr_trainer_arjun',
      name: 'Arjun Rathore (Coach)',
      email: 'arjun@forgeiron.gym',
      phone: '+91 98450 22190',
      passwordHash: bcrypt.hashSync('trainer123', 10),
      role: 'trainer',
      designation: 'HIIT & Metabolic Conditioning Lead',
      department: 'Coaching',
      shiftTiming: '01:00 PM – 09:00 PM',
      membershipPlan: 'Staff Access',
      feeAmount: 0,
      lastPaidDate: today,
      feeDueDate: addDays(today, 365),
      status: 'active',
      avatarColor: '#2E9E6B',
      joinedAt: addDays(today, -310),
      goal: 'HIIT & Metabolic Conditioning Lead',
    },
    {
      id: 'usr_worker_suresh',
      name: 'Suresh Nair',
      email: 'suresh@forgeiron.gym',
      phone: '+91 98802 61740',
      passwordHash: bcrypt.hashSync('worker123', 10),
      role: 'worker',
      designation: 'Front Desk & Floor Operations',
      department: 'Operations',
      shiftTiming: '05:30 AM – 02:00 PM',
      membershipPlan: 'Staff Access',
      feeAmount: 0,
      lastPaidDate: today,
      feeDueDate: addDays(today, 365),
      status: 'active',
      avatarColor: '#3B82F6',
      joinedAt: addDays(today, -280),
      goal: 'Front Desk & Floor Operations',
    },
    {
      id: 'usr_worker_ramesh',
      name: 'Ramesh Yadav',
      email: 'ramesh@forgeiron.gym',
      phone: '+91 97401 33980',
      passwordHash: bcrypt.hashSync('worker123', 10),
      role: 'worker',
      designation: 'Equipment Maintenance & Hygiene',
      department: 'Facility',
      shiftTiming: '01:30 PM – 10:30 PM',
      membershipPlan: 'Staff Access',
      feeAmount: 0,
      lastPaidDate: today,
      feeDueDate: addDays(today, 365),
      status: 'active',
      avatarColor: '#14B8A6',
      joinedAt: addDays(today, -210),
      goal: 'Equipment Maintenance & Hygiene',
    },
    {
      id: 'usr_aarav',
      name: 'Aarav Mehta',
      email: 'aarav@forgeiron.gym',
      phone: '+91 98204 31290',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Quarterly Performance',
      feeAmount: 4999,
      lastPaidDate: addDays(today, -86),
      feeDueDate: addDays(today, 4), // Due soon!
      status: 'active',
      avatarColor: '#E85D26',
      joinedAt: addDays(today, -180),
      goal: 'Strength & Hypertrophy',
      age: 26,
      heightCm: 176,
      heightFixed: false,
      weightKg: 74,
      lastHeightUpdatedAt: addDays(today, -120),
      lastWeightUpdatedAt: addDays(today, -32), // Triggers monthly weight reminder!
      daysPerWeek: 5,
      workoutPlanType: 'Push Pull Legs',
      customSchedule: null,
      emergencyContactName: 'Rajesh Mehta',
      emergencyContactPhone: '+91 98204 11200',
      medicalNotes: 'None (Cleared for heavy barbell training)',
      waiverAcceptedAt: `${addDays(today, -180)}T06:00:00.000Z`,
      personalRecords: {
        squatKg: 135,
        benchKg: 95,
        deadliftKg: 165,
        ohpKg: 62.5,
      },
      weightHistory: [
        { date: addDays(today, -92), weightKg: 76.5, bmi: computeBmi(76.5, 176) },
        { date: addDays(today, -62), weightKg: 75.2, bmi: computeBmi(75.2, 176) },
        { date: addDays(today, -32), weightKg: 74.0, bmi: computeBmi(74.0, 176) },
      ],
      inactiveSince: null,
    },
    {
      id: 'usr_elena',
      name: 'Ananya Sharma',
      email: 'ananya@forgeiron.gym',
      phone: '+91 98112 76450',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Annual Elite',
      feeAmount: 14999,
      lastPaidDate: addDays(today, -120),
      feeDueDate: addDays(today, 245),
      status: 'active',
      avatarColor: '#2E9E6B',
      joinedAt: addDays(today, -240),
      goal: 'Olympic Lifting',
    },
    {
      id: 'usr_devon',
      name: 'Rohan Kulkarni',
      email: 'rohan@forgeiron.gym',
      phone: '+91 97654 21890',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Monthly Iron',
      feeAmount: 1999,
      lastPaidDate: addDays(today, -34),
      feeDueDate: addDays(today, -4), // Overdue!
      status: 'active',
      avatarColor: '#D97706',
      joinedAt: addDays(today, -95),
      goal: 'Athletic Conditioning',
    },
    {
      id: 'usr_priya',
      name: 'Priya Nair',
      email: 'priya@forgeiron.gym',
      phone: '+91 98450 67213',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Personal Coaching',
      feeAmount: 6999,
      lastPaidDate: addDays(today, -12),
      feeDueDate: addDays(today, 18),
      status: 'active',
      avatarColor: '#3B82F6',
      joinedAt: addDays(today, -150),
      goal: 'Powerlifting Total',
    },
    {
      id: 'usr_lucas',
      name: 'Kabir Malhotra',
      email: 'kabir@forgeiron.gym',
      phone: '+91 99103 88421',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Monthly Iron',
      feeAmount: 1999,
      lastPaidDate: addDays(today, -28),
      feeDueDate: addDays(today, 2), // Due soon!
      status: 'active',
      avatarColor: '#8B5CF6',
      joinedAt: addDays(today, -60),
      goal: 'Endurance & Mobility',
    },
    {
      id: 'usr_maya',
      name: 'Meera Iyer',
      email: 'meera@forgeiron.gym',
      phone: '+91 98841 55092',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Annual Elite',
      feeAmount: 14999,
      lastPaidDate: addDays(today, -45),
      feeDueDate: addDays(today, 320),
      status: 'active',
      avatarColor: '#EC4899',
      joinedAt: addDays(today, -300),
      goal: 'Functional Fitness',
    },
    {
      id: 'usr_omar',
      name: 'Omar Farooq',
      email: 'omar@forgeiron.gym',
      phone: '+91 98332 10948',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Quarterly Performance',
      feeAmount: 4999,
      lastPaidDate: addDays(today, -95),
      feeDueDate: addDays(today, -5), // Overdue!
      status: 'active',
      avatarColor: '#14B8A6',
      joinedAt: addDays(today, -110),
      goal: 'Body Recomposition',
    },
    {
      id: 'usr_zara',
      name: 'Zara Kapoor',
      email: 'zara@forgeiron.gym',
      phone: '+91 98219 77340',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Annual Elite',
      feeAmount: 14999,
      lastPaidDate: addDays(today, -60),
      feeDueDate: addDays(today, 305),
      status: 'active',
      avatarColor: '#F59E0B',
      joinedAt: addDays(today, -210),
      goal: 'Kettlebell & Conditioning',
    },
    {
      id: 'usr_noah',
      name: 'Siddharth Verma',
      email: 'siddharth@forgeiron.gym',
      phone: '+91 98710 66234',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Monthly Iron',
      feeAmount: 1999,
      lastPaidDate: addDays(today, -25),
      feeDueDate: addDays(today, 5),
      status: 'active',
      avatarColor: '#6366F1',
      joinedAt: addDays(today, -85),
      goal: 'Strength & Mobility',
    },
    {
      id: 'usr_sofia',
      name: 'Diya Chatterjee',
      email: 'diya@forgeiron.gym',
      phone: '+91 98301 44812',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Personal Coaching',
      feeAmount: 6999,
      lastPaidDate: addDays(today, -8),
      feeDueDate: addDays(today, 22),
      status: 'active',
      avatarColor: '#EC4899',
      joinedAt: addDays(today, -140),
      goal: 'Half-Marathon & Core',
    },
    {
      id: 'usr_kiran',
      name: 'Kiran Desai',
      email: 'kiran@forgeiron.gym',
      phone: '+91 98250 33197',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Monthly Iron',
      feeAmount: 1999,
      lastPaidDate: addDays(today, -40),
      feeDueDate: addDays(today, -10),
      status: 'paused',
      avatarColor: '#10B981',
      joinedAt: addDays(today, -130),
      goal: 'General Fitness',
      inactiveSince: addDays(today, -10),
    },
    {
      id: 'usr_nikhil',
      name: 'Nikhil Joshi',
      email: 'nikhil@forgeiron.gym',
      phone: '+91 98209 55112',
      passwordHash: memberPass,
      role: 'member',
      membershipPlan: 'Quarterly Performance',
      feeAmount: 4999,
      lastPaidDate: '',
      feeDueDate: today,
      status: 'pending',
      avatarColor: '#F97316',
      joinedAt: today,
      goal: 'Strength & Hypertrophy',
      age: 24,
      heightCm: 175,
      heightFixed: false,
      weightKg: 71,
      daysPerWeek: 4,
      workoutPlanType: 'Push Pull Legs',
    },
  ];

  // Build realistic attendance streaks
  const attendance = [];
  const sampleNotes = [
    'Barbell compound session + 15m sled work',
    'Upper push/pull hypertrophy block',
    'Zone 2 row + core stability',
    'Heavy triples & accessory work',
    'Morning mobility + kettlebell flow',
  ];
  const addStreakDays = (
    userId,
    consecutiveDays,
    workoutTypes,
    includeToday = true,
    utcCheckInHour = 6,
    shiftHours = 1
  ) => {
    const startOffset = includeToday ? 0 : 1;
    for (let i = startOffset; i < consecutiveDays + startOffset; i++) {
      const d = addDays(today, -i);
      const minStr = String(5 + (i % 10)).padStart(2, '0');
      const checkInIso = `${d}T${String(utcCheckInHour).padStart(2, '0')}:${minStr}:00.000Z`;
      const hasExited = i > 0;
      const outHour = (utcCheckInHour + shiftHours) % 24;
      const checkOutIso = hasExited
        ? `${d}T${String(outHour).padStart(2, '0')}:${minStr}:00.000Z`
        : null;
      attendance.push({
        id: id('att'),
        userId,
        date: d,
        checkInTime: checkInIso,
        checkOutTime: checkOutIso,
        durationMinutes: hasExited ? shiftHours * 60 : null,
        workoutType: workoutTypes[i % workoutTypes.length],
        note: sampleNotes[i % sampleNotes.length],
        markedBy: 'self',
        exitMarkedBy: hasExited ? 'self' : null,
      });
    }
  };

  // Elena leads with 19-day streak
  addStreakDays('usr_elena', 19, ['Olympic Lifting', 'Strength', 'Mobility'], true);
  // Maya has 14-day streak
  addStreakDays('usr_maya', 14, ['HIIT', 'Functional', 'Conditioning'], true);
  // Aarav has 11-day streak (not yet checked in today so he can test clicking Check-In!)
  addStreakDays('usr_aarav', 11, ['Strength', 'Hypertrophy', 'Conditioning'], false);
  // Zara has 9-day streak
  addStreakDays('usr_zara', 9, ['Kettlebell', 'Conditioning', 'Strength'], true);
  // Priya has 8-day streak
  addStreakDays('usr_priya', 8, ['Powerlifting', 'Strength', 'Mobility'], true);
  // Sofia has 6-day streak
  addStreakDays('usr_sofia', 6, ['Cardio', 'Core', 'Mobility'], true);
  // Lucas has 5-day streak
  addStreakDays('usr_lucas', 5, ['Cardio', 'Mobility', 'Open Gym'], false);
  // Noah has 4-day streak
  addStreakDays('usr_noah', 4, ['Strength', 'Mobility'], true);
  // Devon has 3-day streak
  addStreakDays('usr_devon', 3, ['HIIT', 'Boxing', 'Open Gym'], true);
  // Omar has 2-day streak
  addStreakDays('usr_omar', 2, ['Strength', 'Cardio'], false);
  // Seed Trainer & Worker shift attendance (UTC 00:05 = 05:35 AM IST, UTC 07:35 = 01:05 PM IST)
  addStreakDays('usr_trainer_vikram', 12, ['Coaching Shift Duty'], false, 0, 8);
  addStreakDays('usr_trainer_arjun', 9, ['Evening Coaching Shift'], true, 7, 8);
  addStreakDays('usr_worker_suresh', 14, ['Front Desk Operations'], false, 0, 8);
  addStreakDays('usr_worker_ramesh', 10, ['Facility Maintenance'], true, 8, 8);

  const classes = [
    {
      id: 'cls_1',
      title: 'Iron Foundations & Barbell Technique',
      category: 'Class',
      trainer: 'Vikramaditya Singh',
      dayOfWeek: 'Monday',
      date: '',
      startTime: '06:30',
      endTime: '07:30',
      location: 'Main Lifting Platform',
      capacity: 16,
      description: 'Compound barbell mechanics focusing on squat, press, and deadlift bracing.',
      enrolledUserIds: ['usr_aarav', 'usr_elena', 'usr_priya'],
    },
    {
      id: 'cls_2',
      title: 'Metabolic Engine HIIT',
      category: 'Class',
      trainer: 'Arjun Rathore',
      dayOfWeek: 'Tuesday',
      date: '',
      startTime: '18:00',
      endTime: '18:50',
      location: 'Turf Conditioning Zone',
      capacity: 20,
      description: 'High-output sleds, rowers, ski-ergs, and kettlebell intervals.',
      enrolledUserIds: ['usr_maya', 'usr_devon', 'usr_lucas'],
    },
    {
      id: 'cls_3',
      title: 'Olympic Snatch & Clean Clinic',
      category: 'Class',
      trainer: 'Ananya Sharma',
      dayOfWeek: 'Wednesday',
      date: '',
      startTime: '07:00',
      endTime: '08:15',
      location: 'Platform Bay B',
      capacity: 12,
      description: 'Technical speed under the bar, pulling mechanics, and overhead stability.',
      enrolledUserIds: ['usr_elena', 'usr_priya'],
    },
    {
      id: 'cls_4',
      title: 'Boxing & Footwork Conditioning',
      category: 'Class',
      trainer: 'Farhan Qureshi',
      dayOfWeek: 'Thursday',
      date: '',
      startTime: '19:00',
      endTime: '20:00',
      location: 'Combat Studio',
      capacity: 18,
      description: 'Heavy bag combinations, defensive footwork, and rotational core power.',
      enrolledUserIds: ['usr_devon', 'usr_aarav', 'usr_omar'],
    },
    {
      id: 'cls_5',
      title: 'Athletic Mobility & Breathwork',
      category: 'Class',
      trainer: 'Neha Joshi',
      dayOfWeek: 'Friday',
      date: '',
      startTime: '17:30',
      endTime: '18:30',
      location: 'Recovery Loft',
      capacity: 22,
      description: 'End-range joint control, thoracic decompression, and parasympathetic recovery.',
      enrolledUserIds: ['usr_lucas', 'usr_maya'],
    },
    {
      id: 'evt_1',
      title: 'Winter Strength Classic — Internal Meet',
      category: 'Event',
      trainer: 'Vikramaditya Singh',
      dayOfWeek: 'Saturday',
      date: addDays(today, 5),
      startTime: '09:00',
      endTime: '13:00',
      location: 'Main Floor',
      capacity: 40,
      description: 'Friendly three-lift showcase with calibrated plates, judges, and leaderboard points.',
      enrolledUserIds: ['usr_elena', 'usr_priya', 'usr_aarav', 'usr_maya'],
    },
    {
      id: 'evt_2',
      title: 'Performance Nutrition & Recovery Workshop',
      category: 'Workshop',
      trainer: 'Dr. Kavita Rao',
      dayOfWeek: 'Sunday',
      date: addDays(today, 9),
      startTime: '11:00',
      endTime: '12:30',
      location: 'Lounge & Mezzanine',
      capacity: 30,
      description: 'Practical protein timing, hydration electrolytes, and sleep protocols for lifters.',
      enrolledUserIds: ['usr_aarav', 'usr_lucas'],
    },
  ];

  const payments = [
    {
      id: 'pay_1',
      userId: 'usr_aarav',
      amount: 4999,
      plan: 'Quarterly Performance',
      paidDate: addDays(today, -86),
      nextDueDate: addDays(today, 4),
      method: 'Card',
      note: 'Q3 renewal',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_2',
      userId: 'usr_elena',
      amount: 14999,
      plan: 'Annual Elite',
      paidDate: addDays(today, -120),
      nextDueDate: addDays(today, 245),
      method: 'Bank Transfer',
      note: 'Annual upfront',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_3',
      userId: 'usr_priya',
      amount: 6999,
      plan: 'Personal Coaching',
      paidDate: addDays(today, -12),
      nextDueDate: addDays(today, 18),
      method: 'UPI',
      note: 'Monthly coaching cycle',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_4',
      userId: 'usr_aarav',
      amount: 4999,
      plan: 'Quarterly Performance',
      paidDate: addDays(today, -176),
      nextDueDate: addDays(today, -86),
      method: 'Card',
      note: 'Q2 renewal',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_5',
      userId: 'usr_maya',
      amount: 14999,
      plan: 'Annual Elite',
      paidDate: addDays(today, -45),
      nextDueDate: addDays(today, 320),
      method: 'Card',
      note: 'Annual Elite renewal',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_6',
      userId: 'usr_zara',
      amount: 14999,
      plan: 'Annual Elite',
      paidDate: addDays(today, -60),
      nextDueDate: addDays(today, 305),
      method: 'Bank Transfer',
      note: 'Annual membership',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_7',
      userId: 'usr_sofia',
      amount: 6999,
      plan: 'Personal Coaching',
      paidDate: addDays(today, -8),
      nextDueDate: addDays(today, 22),
      method: 'Card',
      note: 'Coaching cycle',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_8',
      billNumber: 'INV-2026-0108',
      userId: 'usr_noah',
      amount: 1999,
      plan: 'Monthly Iron',
      paidDate: addDays(today, -25),
      nextDueDate: addDays(today, 5),
      method: 'UPI',
      status: 'paid',
      note: 'Monthly renewal',
      recordedBy: 'Vikramaditya Singh',
    },
    {
      id: 'pay_9',
      billNumber: 'INV-2026-0109',
      userId: 'usr_nikhil',
      amount: 4999,
      plan: 'Quarterly Performance',
      paidDate: today,
      nextDueDate: addDays(today, 90),
      method: 'Pending Payment',
      status: 'pending',
      note: 'New membership bill — awaiting admin approval',
      recordedBy: 'Self-Signup',
    },
  ];

  const reminders = [
    {
      id: 'rem_1',
      userId: 'usr_aarav',
      type: 'fee_due',
      title: 'Membership Fee Due in 4 Days',
      message: `Your Quarterly Performance plan (₹4,999) is due on ${addDays(today, 4)}. Renew at the front desk or contact admin.`,
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rem_2',
      userId: 'usr_devon',
      type: 'fee_overdue',
      title: 'Membership Fee Overdue',
      message: `Your Monthly Iron plan (₹1,999) was due on ${addDays(today, -4)}. Please settle your balance to keep uninterrupted floor access.`,
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rem_3',
      userId: 'usr_lucas',
      type: 'fee_due',
      title: 'Membership Fee Due in 2 Days',
      message: `Your Monthly Iron plan (₹1,999) is due on ${addDays(today, 2)}.`,
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rem_4',
      userId: 'usr_omar',
      type: 'fee_overdue',
      title: 'Membership Fee Overdue',
      message: `Your Quarterly Performance plan (₹4,999) was due on ${addDays(today, -5)}.`,
      read: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const settings = {
    gymName: 'FORGE & IRON',
    subtitle: 'Athletic Club & Strength Foundry',
    openHours: 'Mon–Sat 5:30 AM – 10:30 PM · Sun 6:30 AM – 9:00 PM',
    address: '100 Feet Road, Indiranagar, Bengaluru 560038',
    contactEmail: 'desk@forgeiron.gym',
    contactPhone: '+91 80 4120 8800',
    whatsappNumber: '+91 80 4120 8800',
    googleMapsUrl: 'https://maps.google.com/?q=100+Feet+Road+Indiranagar+Bengaluru+560038',
    instagramUrl: 'https://instagram.com/forgeandirongym',
    youtubeUrl: 'https://youtube.com/@forgeandirongym',
    facebookUrl: '',
    xUrl: '',
    gstin: '29AABCF4829K1Z5',
    grievanceOfficer: 'Vikramaditya Singh (Club Director)',
    announcement: `Winter Strength Classic is scheduled for ${addDays(today, 5)} at 09:00 AM. Reserve your platform slot in Classes & Events.`,
    checkInCode: 'FORGE-IRON-CHECKIN',
    inactiveRetentionDays: 50,
    lateThresholdMinutes: 15,
    earlyExitThresholdMinutes: 15,
    calendarOverrides: {
      [addDays(today, 9)]: {
        closed: true,
        openTime: '',
        closeTime: '',
        reason: 'Christmas Holiday',
      },
      [addDays(today, 5)]: {
        closed: false,
        openTime: '07:00',
        closeTime: '18:00',
        reason: 'Winter Strength Classic — Special Event Hours',
      },
    },
    plans,
    galleryImages: [
      {
        id: 'img_1',
        title: 'Main Lifting Platform',
        caption: 'Calibrated competition plates, Olympic squat racks, and deadlift bays.',
        url: '/images/gym-floor.jpg',
      },
      {
        id: 'img_2',
        title: 'Turf & Conditioning Zone',
        caption: 'Concept2 rowers, heavy sleds, kettlebells, and coach-led metabolic lanes.',
        url: '/images/training-zone.jpg',
      },
      {
        id: 'img_3',
        title: 'Combat & Boxing Studio',
        caption: 'Heavy leather bags, footwork turf lanes, and rotational core conditioning.',
        url: '/images/combat-studio.jpg',
      },
      {
        id: 'img_4',
        title: 'Free Weights & Dumbbell Wall',
        caption: 'Full knurled urethane dumbbell run from 2.5 kg to 60 kg with competition benches.',
        url: '/images/dumbbell-zone.jpg',
      },
      {
        id: 'img_5',
        title: 'Mobility & Recovery Loft',
        caption: 'Sunlit stretching loft with stall bars, mobility bands, and breathwork zones.',
        url: '/images/recovery-lounge.jpg',
      },
    ],
    trainers: [
      {
        id: 'trn_vikram',
        name: 'Vikramaditya Singh',
        designation: 'Head Strength & Powerlifting Coach',
        specialty: 'Barbell Mechanics & Competition Prep',
        experience: '11 yrs · CSCS & NIS Certified',
        bio: 'Former national powerlifting medalist specializing in raw squat, bench, and deadlift technique and multi-week strength periodization.',
        photoUrl: '/images/trainer-vikram.jpg',
      },
      {
        id: 'trn_ananya',
        name: 'Ananya Sharma',
        designation: 'Olympic Weightlifting Coach',
        specialty: 'Snatch, Clean & Jerk, Overhead Stability',
        experience: '8 yrs · IWLF Level-2 Coach',
        bio: 'Guides athletes through technical barbell velocity, pulling mechanics, and explosive hip drive with video bar-path breakdowns.',
        photoUrl: '/images/trainer-ananya.jpg',
      },
      {
        id: 'trn_arjun',
        name: 'Arjun Rathore',
        designation: 'HIIT & Metabolic Conditioning Lead',
        specialty: 'Sleds, Ergs, Fat Loss & Engine Building',
        experience: '9 yrs · CrossFit L2 & ACE CPT',
        bio: 'Designs high-output interval blocks pairing Concept2 ergs, kettlebells, and turf sleds for peak aerobic and anaerobic capacity.',
        photoUrl: '/images/trainer-arjun.jpg',
      },
      {
        id: 'trn_neha',
        name: 'Neha Joshi',
        designation: 'Mobility, Rehab & Recovery Specialist',
        specialty: 'Joint Longevity, Breathwork & Boxing Conditioning',
        experience: '7 yrs · FRCms & Sports Physio',
        bio: 'Combines end-range joint control, thoracic decompression, and rotational core conditioning so lifters train pain-free year-round.',
        photoUrl: '/images/trainer-neha.jpg',
      },
    ],
  };

  // Seed 14 days of workout exercise completion logs for Aarav so weekly/monthly calorie charts are populated
  const workoutLogs = [];
  const sampleExercises = [
    { exerciseId: 'ex_bench', name: 'Barbell Bench Press', muscleGroup: 'Chest', durationMin: 14, calories: 104 },
    { exerciseId: 'ex_incline_db', name: 'Incline Dumbbell Press', muscleGroup: 'Chest', durationMin: 12, calories: 81 },
    { exerciseId: 'ex_ohp', name: 'Overhead Barbell / DB Press', muscleGroup: 'Shoulders', durationMin: 11, calories: 75 },
    { exerciseId: 'ex_lat_pulldown', name: 'Lat Pulldown / Assisted Pull-Up', muscleGroup: 'Back', durationMin: 12, calories: 81 },
    { exerciseId: 'ex_squat', name: 'Barbell / Goblet Squat', muscleGroup: 'Quads', durationMin: 15, calories: 120 },
  ];
  for (let i = 1; i <= 14; i++) {
    const d = addDays(today, -i);
    const count = 2 + (i % 3);
    for (let j = 0; j < count; j++) {
      const ex = sampleExercises[(i + j) % sampleExercises.length];
      workoutLogs.push({
        id: id('wlog'),
        userId: 'usr_aarav',
        date: d,
        exerciseId: ex.exerciseId,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        durationMin: ex.durationMin,
        calories: ex.calories,
        completedAt: `${d}T07:30:00.000Z`,
      });
    }
  }

  const complaints = [
    {
      id: 'cmp_1',
      category: 'Equipment',
      subject: 'Extra 15 kg bumper plate pair on Platform 3',
      message: 'During evening peak hours (6–8 PM), Platform 3 runs short on 15 kg plates. Adding one more pair would help.',
      status: 'open',
      adminNote: '',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'cmp_2',
      category: 'Cleanliness',
      subject: 'Locker room bench near shower bay 2',
      message: 'One bolt on the wooden bench feels slightly loose. Otherwise the locker area is spotless.',
      status: 'in_review',
      adminNote: 'Maintenance scheduled for Saturday morning.',
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
  ];

  const trainerRatings = [
    {
      id: 'trat_1',
      trainerId: 'trn_vikram',
      memberId: 'usr_aarav',
      rating: 5,
      comment: 'Corrected my squat bracing in 10 minutes — added 15 kg safely.',
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'trat_2',
      trainerId: 'trn_vikram',
      memberId: 'usr_priya',
      rating: 5,
      comment: 'Best powerlifting cues and structured peaking blocks.',
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'trat_3',
      trainerId: 'trn_ananya',
      memberId: 'usr_elena',
      rating: 5,
      comment: 'Super attentive with snatch bar-path drills.',
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'trat_4',
      trainerId: 'trn_arjun',
      memberId: 'usr_maya',
      rating: 5,
      comment: 'High-energy conditioning blocks with great pacing.',
      updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
    {
      id: 'trat_5',
      trainerId: 'trn_neha',
      memberId: 'usr_zara',
      rating: 4,
      comment: 'Shoulder mobility warmups helped my overhead press.',
      updatedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
  ];

  const trainerChats = [
    {
      id: 'tchat_1',
      trainerId: 'usr_trainer_vikram',
      memberId: 'usr_aarav',
      senderId: 'usr_aarav',
      senderRole: 'member',
      senderName: 'Aarav Mehta',
      text: 'Hi Coach, should I keep barbell squats at 5x5 this week or switch to tempo squats?',
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
    {
      id: 'tchat_2',
      trainerId: 'usr_trainer_vikram',
      memberId: 'usr_aarav',
      senderId: 'usr_trainer_vikram',
      senderRole: 'trainer',
      senderName: 'Vikramaditya Singh (Coach)',
      text: 'Stick with 5x5 at RPE 8 today, and add a 2-second pause on your last warm-up set. Ping me here once done!',
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
  ];

  const adminQueries = [
    {
      id: 'qry_1',
      userId: 'usr_aarav',
      userRole: 'member',
      category: 'Membership & Billing',
      subject: 'Freeze option for 1 week travel next month',
      status: 'in_progress',
      messages: [
        {
          id: 'qmsg_1',
          senderId: 'usr_aarav',
          senderRole: 'member',
          senderName: 'Aarav Mehta',
          text: 'Hi Admin, I will be travelling for 7 days next month. Can my Quarterly Performance plan be paused?',
          createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
        },
        {
          id: 'qmsg_2',
          senderId: 'usr_admin',
          senderRole: 'admin',
          senderName: 'Vikramaditya Singh',
          text: 'Hi Aarav, yes! Quarterly plans include up to 10 freeze days. Reply here with your travel dates and we will schedule it.',
          createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 10).toISOString(),
    },
  ];

  const ptBookings = [
    {
      id: 'pt_1',
      trainerId: 'usr_trainer_vikram',
      trainerName: 'Vikramaditya Singh (Coach)',
      memberId: 'usr_aarav',
      memberName: 'Aarav Mehta',
      date: addDays(today, 1),
      slotTime: '07:00',
      durationMin: 60,
      goalNote: 'Squat depth & bracing check',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    },
  ];

  const nutritionLogs = [
    {
      id: 'nut_1',
      userId: 'usr_aarav',
      date: today,
      waterMl: 1750,
      meals: [
        {
          id: 'meal_1',
          name: '4 Egg Whites + 2 Whole Eggs & 2 Toast',
          proteinG: 26,
          calories: 360,
          time: '08:15',
        },
        {
          id: 'meal_2',
          name: 'Paneer Bhurji (150g) + 2 Multigrain Roti',
          proteinG: 28,
          calories: 520,
          time: '13:30',
        },
        {
          id: 'meal_3',
          name: 'Whey Isolate Scoop (Post-Workout)',
          proteinG: 25,
          calories: 120,
          time: '18:00',
        },
      ],
    },
  ];

  const memberBadges = [
    {
      id: 'mbdg_1',
      memberId: 'usr_aarav',
      badgeId: 'streak_7',
      label: '7-Day Iron Streak',
      icon: 'flame',
      trainerId: 'usr_trainer_vikram',
      trainerName: 'Vikramaditya Singh (Coach)',
      note: 'Verified 7+ consecutive morning check-ins',
      awardedDate: addDays(today, -4),
      awardedAt: `${addDays(today, -4)}T07:30:00.000Z`,
    },
    {
      id: 'mbdg_2',
      memberId: 'usr_aarav',
      badgeId: 'squat_100',
      label: '100 kg Squat Club',
      icon: 'dumbbell',
      trainerId: 'usr_trainer_vikram',
      trainerName: 'Vikramaditya Singh (Coach)',
      note: 'Witnessed full-depth 135 kg squat on Main Platform',
      awardedDate: addDays(today, -3),
      awardedAt: `${addDays(today, -3)}T08:15:00.000Z`,
    },
    {
      id: 'mbdg_3',
      memberId: 'usr_aarav',
      badgeId: 'deadlift_140',
      label: '140 kg Deadlift Club',
      icon: 'dumbbell',
      trainerId: 'usr_trainer_vikram',
      trainerName: 'Vikramaditya Singh (Coach)',
      note: 'Clean 165 kg conventional lockout verified in person',
      awardedDate: addDays(today, -2),
      awardedAt: `${addDays(today, -2)}T07:45:00.000Z`,
    },
    {
      id: 'mbdg_4',
      memberId: 'usr_aarav',
      badgeId: 'kcal_1000',
      label: '1,000+ kcal Torched',
      icon: 'zap',
      trainerId: 'usr_trainer_arjun',
      trainerName: 'Arjun Rathore (Coach)',
      note: 'Completed HIIT sled & conditioning benchmark',
      awardedDate: addDays(today, -1),
      awardedAt: `${addDays(today, -1)}T18:40:00.000Z`,
    },
    {
      id: 'mbdg_5',
      memberId: 'usr_elena',
      badgeId: 'streak_7',
      label: '7-Day Iron Streak',
      icon: 'flame',
      trainerId: 'usr_trainer_vikram',
      trainerName: 'Vikramaditya Singh (Coach)',
      note: 'Verified 19-day morning consistency',
      awardedDate: addDays(today, -5),
      awardedAt: `${addDays(today, -5)}T06:50:00.000Z`,
    },
    {
      id: 'mbdg_6',
      memberId: 'usr_elena',
      badgeId: 'sessions_15',
      label: '15+ Sessions',
      icon: 'check',
      trainerId: 'usr_trainer_arjun',
      trainerName: 'Arjun Rathore (Coach)',
      note: 'Completed 15+ supervised conditioning & barbell blocks',
      awardedDate: addDays(today, -2),
      awardedAt: `${addDays(today, -2)}T19:10:00.000Z`,
    },
  ];

  return {
    users,
    attendance,
    classes,
    payments,
    reminders,
    workoutLogs,
    complaints,
    memberReviews: [],
    memberBadges,
    trainerRatings,
    trainerChats,
    adminQueries,
    ptBookings,
    nutritionLogs,
    settings,
  };
}

function purgeExpiredInactiveData(db) {
  const retentionDays = Number(db.settings?.inactiveRetentionDays ?? 50);
  const cutoff = addDays(toDateStr(new Date()), -retentionDays);
  let purgedUsers = 0;

  db.users.forEach((u) => {
    if (u.role === 'member' && u.status !== 'active' && u.inactiveSince && u.inactiveSince <= cutoff) {
      db.workoutLogs = (db.workoutLogs || []).filter((l) => l.userId !== u.id);
      db.attendance = (db.attendance || []).filter((a) => a.userId !== u.id);
      u.weightHistory = [];
      u.customSchedule = null;
      u.purgedAt = toDateStr(new Date());
      purgedUsers += 1;
    }
  });

  // Always remove trainer ratings belonging to inactive or deleted members
  const activeMemberIds = new Set(
    (db.users || [])
      .filter((u) => u.role === 'member' && u.status === 'active')
      .map((u) => u.id)
  );
  const beforeRatings = (db.trainerRatings || []).length;
  db.trainerRatings = (db.trainerRatings || []).filter((r) => activeMemberIds.has(r.memberId));
  const prunedRatings = db.trainerRatings.length !== beforeRatings;

  if (purgedUsers > 0 || prunedRatings) {
    saveDb(db);
  }
  return purgedUsers;
}

let dbCache = null;
let pgSyncChain = Promise.resolve();
let pgInitialized = false;

function ensureSchemaDefaults(data) {
  if (!data.workoutLogs) data.workoutLogs = [];
  if (!data.complaints) data.complaints = [];
  if (!data.memberReviews) data.memberReviews = [];
  if (!data.memberBadges) {
    data.memberBadges = createSeedData().memberBadges;
  }
  if (!data.trainerRatings) {
    data.trainerRatings = createSeedData().trainerRatings;
  }
  if (!data.trainerChats) {
    data.trainerChats = createSeedData().trainerChats;
  }
  if (!data.adminQueries) {
    data.adminQueries = createSeedData().adminQueries;
  }
  if (!data.ptBookings) {
    data.ptBookings = createSeedData().ptBookings;
  }
  if (!data.nutritionLogs) {
    data.nutritionLogs = createSeedData().nutritionLogs;
  }
  if (data.settings && !data.settings.calendarOverrides) {
    data.settings.calendarOverrides = {};
  }
  if (data.settings && data.settings.lateThresholdMinutes === undefined) {
    data.settings.lateThresholdMinutes = 15;
  }
  if (data.settings && data.settings.earlyExitThresholdMinutes === undefined) {
    data.settings.earlyExitThresholdMinutes = 15;
  }
  if (data.settings && (!data.settings.galleryImages || data.settings.galleryImages.length <= 2)) {
    data.settings.galleryImages = createSeedData().settings.galleryImages;
  }
  if (data.settings && !data.settings.trainers) {
    data.settings.trainers = createSeedData().settings.trainers;
  }
  const hasStaffUsers = (data.users || []).some(
    (u) => u.role === 'trainer' || u.role === 'worker'
  );
  if (!hasStaffUsers) {
    const seeded = createSeedData();
    const staffUsers = seeded.users.filter((u) => u.role === 'trainer' || u.role === 'worker');
    data.users.push(...staffUsers);
    const staffIds = new Set(staffUsers.map((u) => u.id));
    data.attendance.push(...seeded.attendance.filter((a) => staffIds.has(a.userId)));
  }
  return data;
}

function loadLocalJsonDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createSeedData();
    writeLocalJsonDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return ensureSchemaDefaults(JSON.parse(raw));
  } catch (err) {
    const seeded = createSeedData();
    writeLocalJsonDb(seeded);
    return seeded;
  }
}

function writeLocalJsonDb(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

async function ensurePgTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gym_collections (
      key TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

function queuePgSync(dataSnapshot) {
  const pool = getPgPool();
  if (!pool) return;
  const entries = Object.entries(dataSnapshot).map(([key, value]) => [key, JSON.stringify(value)]);
  pgSyncChain = pgSyncChain
    .then(async () => {
      await ensurePgTable(pool);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (const [key, json] of entries) {
          await client.query(
            `INSERT INTO gym_collections (key, data, updated_at)
             VALUES ($1, $2::jsonb, NOW())
             ON CONFLICT (key)
             DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
            [key, json]
          );
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    })
    .catch((err) => {
      console.error('Neon Postgres background sync failed:', err.message);
    });
}

async function initDb() {
  const pool = getPgPool();
  if (!pool) {
    dbCache = loadLocalJsonDb();
    purgeExpiredInactiveData(dbCache);
    return { mode: 'json', collections: Object.keys(dbCache).length };
  }

  await ensurePgTable(pool);
  const { rows } = await pool.query('SELECT key, data FROM gym_collections');
  if (rows.length > 0) {
    const assembled = {};
    for (const row of rows) {
      assembled[row.key] = row.data;
    }
    dbCache = ensureSchemaDefaults(assembled);
    writeLocalJsonDb(dbCache);
    pgInitialized = true;
    purgeExpiredInactiveData(dbCache);
    return { mode: 'neon-postgres', collections: rows.length };
  }

  // First boot with an empty Neon database: seed from local JSON (or defaults) and push to Neon
  const initial = loadLocalJsonDb();
  dbCache = initial;
  pgInitialized = true;
  queuePgSync(initial);
  await pgSyncChain;
  purgeExpiredInactiveData(dbCache);
  return { mode: 'neon-postgres-seeded', collections: Object.keys(initial).length };
}

function loadDb() {
  if (dbCache) return dbCache;
  dbCache = loadLocalJsonDb();
  purgeExpiredInactiveData(dbCache);
  return dbCache;
}

function saveDb(data = dbCache) {
  writeLocalJsonDb(data);
  dbCache = data;
  if (getPgPool() && pgInitialized) {
    queuePgSync(data);
  }
}

function resetDb() {
  dbCache = createSeedData();
  saveDb(dbCache);
  return dbCache;
}

async function pingDatabase() {
  const db = loadDb();
  const pool = getPgPool();
  const result = {
    mode: pool ? 'neon-postgres' : 'json',
    users: Array.isArray(db.users) ? db.users.length : 0,
    pgOk: null,
  };
  if (pool) {
    const { rows } = await pool.query('SELECT count(*)::int AS count FROM gym_collections');
    result.pgOk = true;
    result.collections = rows[0]?.count ?? 0;
  }
  return result;
}

module.exports = {
  id,
  initDb,
  loadDb,
  saveDb,
  resetDb,
  purgeExpiredInactiveData,
  pingDatabase,
  flushPgSync: () => pgSyncChain,
};
