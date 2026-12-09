import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { initialDb } from './seed.mjs';
import { blitzCards } from './tasksBank.mjs';
import {
  getPublicVariantsForTrack,
  getVariantById,
  scoreMockPart1,
  convertEgePrimaryToTest,
} from './mockVariants.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(__dirname, 'data', 'db.json');
const UPLOADS_DIR = path.join(ROOT, 'public', 'uploads');

fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Load Supabase env (works both on Render and local Windows dev)
function loadLocalEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
const localEnv = loadLocalEnv();
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || localEnv.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || localEnv.VITE_SUPABASE_ANON_KEY || '';
const supabaseAdmin = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
let lastSupabasePull = 0;
let inFlightPull = null;

async function pullFromSupabase(force = false) {
  if (!supabaseAdmin) return;
  const now = Date.now();
  if (!force && now - lastSupabasePull < 3500) return;
  if (inFlightPull) return inFlightPull;

  inFlightPull = (async () => {
    try {
      const { data, error } = await supabaseAdmin
        .from('app_state')
        .select('data')
        .eq('id', 'main')
        .maybeSingle();
      lastSupabasePull = Date.now();
      if (!error && data?.data && typeof data.data === 'object') {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data.data, null, 2), 'utf-8');
      } else if (!error && !data) {
        const current = readDb();
        await pushToSupabase(current);
      }
    } catch {
      // Fallback silently to local db.json
    } finally {
      inFlightPull = null;
    }
  })();

  return inFlightPull;
}

async function pushToSupabase(db) {
  if (!supabaseAdmin) return;
  try {
    await supabaseAdmin
      .from('app_state')
      .upsert({ id: 'main', data: db, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  } catch {
    // Ignore if table not created yet
  }
}

async function saveDb(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  await pushToSupabase(db);
}

const VALID_TRACKS = ['EGE', 'OGE_9'];
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@moya-himiya.ru').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Victoria2027!';

function normalizeTrack(t) {
  if (t === 'OGE_9') return 'OGE_9';
  return 'EGE';
}

function readDb() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
    return structuredClone(initialDb);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    let dirty = false;
    if (!Array.isArray(parsed.homeworkAssignments)) {
      parsed.homeworkAssignments = [];
      dirty = true;
    } else {
      // Remove legacy auto-seeded homework so HW appears only as Victoria creates it
      const filteredHw = parsed.homeworkAssignments.filter(
        (h) => !['hwa-11-1', 'hwa-10-1', 'hwa-9-1'].includes(h.id)
      );
      if (filteredHw.length !== parsed.homeworkAssignments.length) {
        parsed.homeworkAssignments = filteredHw;
        dirty = true;
      }
    }
    if (!Array.isArray(parsed.scheduleEvents)) {
      parsed.scheduleEvents = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.mockSubmissions)) {
      parsed.mockSubmissions = [];
      dirty = true;
    }
    // Upgrade tasks bank to the expanded 72-task FIPI bank
    if (!Array.isArray(parsed.tasks) || parsed.tasks.length < 50) {
      parsed.tasks = structuredClone(initialDb.tasks);
      dirty = true;
    }
    // Migrate legacy EGE_11 / EGE_10 tracks to unified EGE
    for (const u of parsed.users || []) {
      if (u.track === 'EGE_11' || u.track === 'EGE_10') {
        u.track = 'EGE';
        dirty = true;
      }
      if (u.subscription?.courseTrack === 'EGE_11' || u.subscription?.courseTrack === 'EGE_10') {
        u.subscription.courseTrack = 'EGE';
        dirty = true;
      }
    }
    for (const arr of [parsed.lessons, parsed.homeworkAssignments, parsed.homework, parsed.mockSubmissions, parsed.leaderboard]) {
      for (const item of arr || []) {
        if (item.track === 'EGE_11' || item.track === 'EGE_10') {
          item.track = 'EGE';
          dirty = true;
        }
      }
    }
    if (parsed.reviews?.some((r) => r.author === 'Мама Вари' || r.author === 'Мама Миши')) {
      parsed.reviews = structuredClone(initialDb.reviews);
      dirty = true;
    }
    if (dirty) writeDb(parsed);
    return parsed;
  } catch {
    return structuredClone(initialDb);
  }
}

function writeDb(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  void pushToSupabase(db);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext =
      path.extname(file.originalname || '') ||
      (file.fieldname === 'thumbnail' ? '.jpg' : file.fieldname === 'attachment' ? '.jpg' : '.mp4');
    const prefix = file.fieldname || 'file';
    cb(null, `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e5)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/images', express.static(path.join(ROOT, 'public', 'images')));
app.use('/mocks', express.static(path.join(ROOT, 'public', 'mocks')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'moya-himiya-api' });
});

// Automatically sync latest state from Supabase before EVERY /api request
app.use('/api', async (req, _res, next) => {
  if (req.path !== '/health') {
    await pullFromSupabase(req.method !== 'GET');
  }
  next();
});

app.get('/api/supabase-status', async (_req, res) => {
  if (!supabaseAdmin) return res.json({ connected: false, error: 'Не заданы ключи Supabase' });
  const db = readDb();
  const { error } = await supabaseAdmin
    .from('app_state')
    .upsert({ id: 'main', data: db, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  res.json({ connected: !error, error: error?.message || null });
});

// Sync Supabase or local user & return live subscription status
app.post('/api/users/sync', async (req, res) => {
  const { email = '', name = '' } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return res.status(400).json({ error: 'Email обязателен' });

  if (cleanEmail === ADMIN_EMAIL) {
    return res.json({
      user: {
        id: 'u-victoria-admin',
        name: 'Виктория Юрьевна',
        email: ADMIN_EMAIL,
        role: 'admin',
        track: 'ALL',
        subscription: { status: 'active', courseTrack: 'ALL', expiresAt: '2027-06-30' },
      },
    });
  }

  const db = readDb();
  let user = db.users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
  if (!user) {
    user = {
      id: `u-${Date.now()}`,
      name: name.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      handle: cleanEmail,
      provider: 'email',
      role: 'student',
      track: null,
      subscription: { status: 'inactive', courseTrack: null, expiresAt: null },
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.users.push(user);
    await saveDb(db);
  } else if (name && name.trim() && user.name === cleanEmail.split('@')[0]) {
    user.name = name.trim();
    await saveDb(db);
  }

  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser });
});

// Dedicated Admin & Local Email Auth
app.post('/api/auth/login', async (req, res) => {
  const { mode = 'signin', name = '', email = '', password = '' } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ error: 'Введите корректную электронную почту' });
  }
  if (cleanPassword.length < 6) {
    return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
  }

  if (cleanEmail === ADMIN_EMAIL) {
    if (cleanPassword !== ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Неверный пароль от аккаунта преподавателя' });
    }
    return res.json({
      user: {
        id: 'u-victoria-admin',
        name: 'Виктория Юрьевна',
        email: ADMIN_EMAIL,
        handle: '@victoria_24m',
        role: 'admin',
        track: 'ALL',
        subscription: { status: 'active', courseTrack: 'ALL', expiresAt: '2027-06-30' },
        avatar: '/images/victoria-portrait.jpg',
      },
    });
  }

  const db = readDb();
  let user = db.users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);

  if (mode === 'signin') {
    if (!user) return res.status(404).json({ error: 'Аккаунт не найден. Зарегистрируйтесь.' });
    if (user.password && user.password !== cleanPassword) {
      return res.status(401).json({ error: 'Неверный пароль' });
    }
  } else {
    if (user && user.password) {
      return res.status(409).json({ error: 'Эта почта уже зарегистрирована. Выполните вход.' });
    }
    if (!user) {
      user = {
        id: `u-${Date.now()}`,
        name: name.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        password: cleanPassword,
        handle: cleanEmail,
        provider: 'email',
        role: 'student',
        track: null,
        subscription: { status: 'inactive', courseTrack: null, expiresAt: null },
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.users.push(user);
    } else {
      user.name = name.trim() || user.name;
      user.password = cleanPassword;
    }
    writeDb(db);
  }

  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser });
});

// Admin: Manage students & grant/revoke subscriptions
app.get('/api/users', async (_req, res) => {
  const db = readDb();
  const students = db.users
    .filter((u) => u.role !== 'admin')
    .map(({ password: _pw, ...rest }) => rest);
  res.json({ users: students });
});

app.post('/api/users/subscription', async (req, res) => {
  const { email = '', name = '', courseTrack = 'EGE', status = 'active', days = 30 } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ error: 'Укажите email ученика' });
  }

  const db = readDb();
  let user = db.users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);

  const expiresDate = new Date();
  expiresDate.setDate(expiresDate.getDate() + (Number(days) || 30));
  const expiresAt = status === 'active' ? expiresDate.toISOString().slice(0, 10) : null;
  const cleanTrack = status === 'active' ? normalizeTrack(courseTrack) : null;

  if (!user) {
    user = {
      id: `u-${Date.now()}`,
      name: name.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      handle: cleanEmail,
      provider: 'email',
      role: 'student',
      track: cleanTrack,
      subscription: { status, courseTrack: cleanTrack, expiresAt },
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.users.unshift(user);
  } else {
    if (name.trim()) user.name = name.trim();
    user.track = cleanTrack;
    user.subscription = { status, courseTrack: cleanTrack, expiresAt };
  }

  await saveDb(db);
  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.delete('/api/users/:id', async (req, res) => {
  await pullFromSupabase(true);
  const db = readDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Ученик не найден' });
  if (target.role === 'admin') {
    return res.status(400).json({ error: 'Нельзя удалить аккаунт преподавателя' });
  }

  const emailLower = (target.email || '').trim().toLowerCase();
  const nameLower = (target.name || '').trim().toLowerCase();
  const matchesStudent = (itemEmail, itemName) => {
    const e = (itemEmail || '').trim().toLowerCase();
    const n = (itemName || '').trim().toLowerCase();
    return (emailLower && e === emailLower) || (nameLower && n === nameLower);
  };

  db.users = db.users.filter((u) => u.id !== target.id);
  db.leaderboard = (db.leaderboard || []).filter((r) => !matchesStudent(r.handle, r.name));
  db.mockSubmissions = (db.mockSubmissions || []).filter((m) => !matchesStudent(m.studentEmail, m.studentName));
  db.homework = (db.homework || []).filter((h) => !matchesStudent(h.studentEmail, h.studentName));

  await saveDb(db);
  res.json({ ok: true });
});

// Lessons (Video + Thumbnail)
app.get('/api/lessons', (req, res) => {
  const db = readDb();
  const { track } = req.query;
  const lessons = track && track !== 'ALL' ? db.lessons.filter((l) => l.track === track) : db.lessons;
  res.json({ lessons });
});

app.post(
  '/api/lessons',
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  (req, res) => {
    const db = readDb();
    const {
      track = 'EGE',
      module = 'Основной модуль',
      taskGroup = '',
      title,
      description = '',
      duration = '45 мин',
      videoUrl = '',
      homeworkTitle = 'Практика по теме урока',
    } = req.body || {};

    if (!title || !title.trim()) return res.status(400).json({ error: 'Введите название урока' });

    const videoFile = req.files?.video?.[0];
    const thumbFile = req.files?.thumbnail?.[0];
    let finalVideoUrl = String(videoUrl || '').trim();
    let videoType = 'placeholder';

    if (videoFile) {
      finalVideoUrl = `/uploads/${videoFile.filename}`;
      videoType = 'file';
    } else if (finalVideoUrl) {
      videoType = /youtube\.com|youtu\.be|vk\.com\/video|vkvideo\.ru|rutube\.ru/i.test(finalVideoUrl)
        ? 'embed'
        : 'file';
    }

    const cleanTrack = normalizeTrack(track);
    let thumbnail =
      cleanTrack === 'OGE_9' ? '/images/class-ipad.jpg' : '/images/class-laptop.jpg';
    if (thumbFile) {
      try {
        const buf = fs.readFileSync(thumbFile.path);
        if (buf.length <= 1.5 * 1024 * 1024) {
          thumbnail = `data:${thumbFile.mimetype || 'image/jpeg'};base64,${buf.toString('base64')}`;
        } else {
          thumbnail = `/uploads/${thumbFile.filename}`;
        }
      } catch {
        thumbnail = `/uploads/${thumbFile.filename}`;
      }
    }

    const lesson = {
      id: `les-${Date.now()}`,
      track: cleanTrack,
      module: (taskGroup || module).trim() || 'Задания №1–5 · Общая химия',
      taskGroup: (taskGroup || module).trim() || 'Задания №1–5 · Общая химия',
      title: title.trim(),
      description: description.trim(),
      duration: duration.trim() || '45 мин',
      videoUrl: finalVideoUrl,
      videoType,
      thumbnail,
      homeworkTitle: homeworkTitle.trim() || 'Практика по теме урока',
      publishedAt: new Date().toISOString().slice(0, 10),
    };

    db.lessons.unshift(lesson);
    writeDb(db);
    res.status(201).json({ lesson });
  }
);

app.delete('/api/lessons/:id', (req, res) => {
  const db = readDb();
  const idx = db.lessons.findIndex((l) => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Урок не найден' });
  db.lessons.splice(idx, 1);
  writeDb(db);
  res.json({ ok: true });
});

// Interactive Tasks & Blitz
app.get('/api/tasks', (req, res) => {
  const db = readDb();
  const { track } = req.query;
  const tasks = track && track !== 'ALL' ? db.tasks.filter((t) => t.track === track) : db.tasks;
  res.json({ tasks });
});

app.get('/api/blitz', (req, res) => {
  const { track = 'EGE' } = req.query;
  res.json({ cards: blitzCards[normalizeTrack(track)] || blitzCards.EGE });
});

// Live Classes Calendar (Календарь занятий Виктории)
app.get('/api/schedule', (req, res) => {
  const db = readDb();
  const { track } = req.query;
  const items = (track && track !== 'ALL'
    ? db.scheduleEvents.filter((e) => e.track === normalizeTrack(track) || e.track === 'ALL')
    : db.scheduleEvents
  ).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  res.json({ events: items });
});

app.post('/api/schedule', (req, res) => {
  const db = readDb();
  const { track = 'EGE', date, time = '18:00', title, meetingUrl = '', notes = '' } = req.body || {};
  if (!date || !title || !title.trim()) {
    return res.status(400).json({ error: 'Укажите дату и тему занятия' });
  }
  const event = {
    id: `ev-${Date.now()}`,
    track: track === 'ALL' ? 'ALL' : normalizeTrack(track),
    date: String(date).trim(),
    time: String(time || '18:00').trim(),
    title: title.trim(),
    meetingUrl: String(meetingUrl || '').trim(),
    notes: String(notes || '').trim(),
  };
  db.scheduleEvents.push(event);
  writeDb(db);
  res.status(201).json({ event });
});

app.delete('/api/schedule/:id', (req, res) => {
  const db = readDb();
  db.scheduleEvents = db.scheduleEvents.filter((e) => e.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

app.post('/api/tasks', (req, res) => {
  const db = readDb();
  const { track = 'EGE_11', lineNumber = 1, examNumber, topic, question, options, correctIndices, explanation } = req.body || {};
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'Заполните условие и минимум 2 варианта' });
  }
  const cleanTrack = normalizeTrack(track);
  const cleanCorrect = Array.isArray(correctIndices)
    ? correctIndices.map(Number).filter((n) => !Number.isNaN(n))
    : [0];

  const task = {
    id: `task-${Date.now()}`,
    track: cleanTrack,
    lineNumber: Number(lineNumber) || 1,
    examNumber: (examNumber || (cleanTrack === 'OGE_9' ? 'Задание ОГЭ' : 'Задание ЕГЭ')).trim(),
    topic: (topic || 'Общая химия').trim(),
    type: cleanCorrect.length > 1 ? 'multi' : 'single',
    question: question.trim(),
    options: options.map((o) => String(o).trim()).filter(Boolean),
    correctIndices: cleanCorrect.length ? cleanCorrect : [0],
    explanation: (explanation || 'Разбор добавлен преподавателем.').trim(),
  };

  db.tasks.unshift(task);
  writeDb(db);
  res.status(201).json({ task });
});

app.delete('/api/tasks/:id', (req, res) => {
  const db = readDb();
  db.tasks = db.tasks.filter((t) => t.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// Homework Assignments + Student Submissions + Teacher Grading
app.get('/api/homework-assignments', (req, res) => {
  const db = readDb();
  const { track } = req.query;
  const items = track && track !== 'ALL'
    ? db.homeworkAssignments.filter((h) => h.track === track)
    : db.homeworkAssignments;
  res.json({ assignments: items });
});

app.post('/api/homework-assignments', (req, res) => {
  const db = readDb();
  const { track = 'EGE_11', title, description = '', deadline = 'До воскресенья', maxScore = 10 } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: 'Введите название ДЗ' });
  const item = {
    id: `hwa-${Date.now()}`,
    track: normalizeTrack(track),
    title: title.trim(),
    description: description.trim(),
    deadline: deadline.trim() || 'До воскресенья',
    maxScore: Number(maxScore) || 10,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  db.homeworkAssignments.unshift(item);
  writeDb(db);
  res.status(201).json({ assignment: item });
});

app.get('/api/homework', (_req, res) => {
  const db = readDb();
  res.json({ homework: db.homework });
});

app.post('/api/homework/submit', upload.single('attachment'), (req, res) => {
  const db = readDb();
  const { assignmentId = '', lessonTitle = 'Домашнее задание', studentName, studentEmail = '', track = 'EGE_11', answerText = '' } = req.body || {};
  if (!studentName || (!answerText.trim() && !req.file)) {
    return res.status(400).json({ error: 'Напишите ответ или прикрепите фото решения' });
  }
  const submission = {
    id: `hw-${Date.now()}`,
    assignmentId,
    studentName: studentName.trim(),
    studentEmail: studentEmail.trim().toLowerCase(),
    track: normalizeTrack(track),
    lessonTitle: lessonTitle.trim(),
    answerText: answerText.trim(),
    attachmentUrl: req.file ? `/uploads/${req.file.filename}` : null,
    submittedAt: new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    status: 'pending',
    score: null,
    comment: '',
  };
  db.homework.unshift(submission);
  writeDb(db);
  res.status(201).json({ submission });
});

app.post('/api/homework/:id/grade', (req, res) => {
  const db = readDb();
  const item = db.homework.find((h) => h.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Работа не найдена' });
  item.status = 'checked';
  item.score = req.body.score || 'Зачтено';
  item.comment = req.body.comment || 'Проверено Викторией Юрьевной.';
  writeDb(db);
  res.json({ item });
});

// Mock Exams (Пробники) — Official Variants + Auto-check Part 1 + Teacher Check Part 2
app.get('/api/mock-variants', (req, res) => {
  const { track = 'ALL' } = req.query;
  res.json({ variants: getPublicVariantsForTrack(track) });
});

app.get('/api/mocks', (_req, res) => {
  const db = readDb();
  res.json({ mocks: db.mockSubmissions });
});

app.post('/api/mocks/submit', upload.any(), (req, res) => {
  const db = readDb();
  const {
    variantId = '',
    studentName,
    studentEmail = '',
    track = 'EGE',
    mockTitle = 'Пробный экзамен',
    part1Correct = 0,
    part1Total = 5,
    part2Answer = '',
    elapsedSeconds = 0,
  } = req.body || {};

  if (!studentName) return res.status(400).json({ error: 'Не указано имя ученика' });
  const cleanTrack = normalizeTrack(track);

  let answersMap = {};
  let part2Answers = {};
  try {
    answersMap = typeof req.body.answersMap === 'string' ? JSON.parse(req.body.answersMap) : (req.body.answersMap || {});
  } catch {
    answersMap = {};
  }
  try {
    part2Answers = typeof req.body.part2Answers === 'string' ? JSON.parse(req.body.part2Answers) : (req.body.part2Answers || {});
  } catch {
    part2Answers = {};
  }

  // Collect per-task Part 2 files (field name: part2File_<num>) + optional general attachment
  const part2Files = {};
  let generalAttachment = null;
  for (const f of req.files || []) {
    if (f.fieldname.startsWith('part2File_')) {
      const taskNum = f.fieldname.replace('part2File_', '');
      part2Files[taskNum] = {
        url: `/uploads/${f.filename}`,
        name: f.originalname || f.filename,
      };
    } else if (f.fieldname === 'attachment') {
      generalAttachment = `/uploads/${f.filename}`;
    }
  }

  const variant = variantId ? getVariantById(variantId) : null;
  let scored = null;
  if (variant) {
    scored = scoreMockPart1(variant, answersMap);
  }

  const finalPart1Correct = scored ? scored.correctCount : Number(part1Correct);
  const finalPart1Total = scored ? scored.totalQuestions : Number(part1Total);
  const part1Primary = scored ? scored.primaryPoints : finalPart1Correct;
  const part1MaxPrimary = scored ? scored.maxPart1Points : finalPart1Total;
  const autoPart1Percent = part1MaxPrimary > 0 ? Math.round((part1Primary / part1MaxPrimary) * 100) : 0;
  const estimatedTestScore =
    cleanTrack === 'OGE_9' ? part1Primary : convertEgePrimaryToTest(part1Primary);

  const structuredPart2Text = Object.entries(part2Answers)
    .filter(([, val]) => String(val || '').trim())
    .map(([num, val]) => `№${num}: ${String(val).trim()}`)
    .join('\n\n');

  const submission = {
    id: `mock-${Date.now()}`,
    variantId: variant?.id || null,
    studentName: studentName.trim(),
    studentEmail: studentEmail.trim().toLowerCase(),
    track: cleanTrack,
    mockTitle: (variant?.title || mockTitle).trim(),
    pdfUrl: variant?.pdfUrl || null,
    criteriaPdfUrl: variant?.criteriaPdfUrl || null,
    part1Correct: finalPart1Correct,
    part1Total: finalPart1Total,
    part1Primary,
    part1MaxPrimary,
    part1Breakdown: scored?.breakdown || [],
    autoPart1Percent,
    estimatedTestScore,
    part2Answers,
    part2Files,
    part2Answer: structuredPart2Text || String(part2Answer || '').trim(),
    part2Criteria: variant?.part2Tasks?.map((t) => ({
      num: t.num,
      title: t.title,
      maxPoints: t.maxPoints,
      criteria: t.criteria,
    })) || [],
    attachmentUrl: generalAttachment,
    elapsedSeconds: Number(elapsedSeconds) || 0,
    submittedAt: new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    status: 'pending',
    finalScore: null,
    teacherComment: '',
  };

  db.mockSubmissions.unshift(submission);
  writeDb(db);
  res.status(201).json({ submission });
});

app.post('/api/mocks/:id/grade', (req, res) => {
  const db = readDb();
  const mock = db.mockSubmissions.find((m) => m.id === req.params.id);
  if (!mock) return res.status(404).json({ error: 'Пробник не найден' });

  const maxScore = mock.track === 'OGE_9' ? 38 : 100;
  const finalScore = Math.max(0, Math.min(maxScore, Number(req.body.finalScore) || 0));
  mock.status = 'checked';
  mock.finalScore = finalScore;
  mock.teacherComment = req.body.teacherComment || 'Пробник проверен Викторией Юрьевной.';

  // Automatically sync into Leaderboard!
  const grade =
    mock.track === 'OGE_9'
      ? finalScore >= 31
        ? 5
        : finalScore >= 21
          ? 4
          : finalScore >= 10
            ? 3
            : 2
      : undefined;

  const existingLb = db.leaderboard.find(
    (r) => r.track === mock.track && (r.handle === mock.studentEmail || r.name === mock.studentName)
  );
  if (existingLb) {
    const diff = finalScore - existingLb.score;
    existingLb.delta = diff >= 0 ? `+${diff}` : `${diff}`;
    existingLb.score = finalScore;
    existingLb.grade = grade;
    existingLb.mockName = mock.mockTitle;
  } else {
    db.leaderboard.push({
      id: `lb-${Date.now()}`,
      name: mock.studentName,
      handle: mock.studentEmail || mock.studentName,
      track: mock.track,
      mockName: mock.mockTitle,
      score: finalScore,
      maxScore,
      grade,
      delta: '+0',
      lessonsDone: 1,
    });
  }

  writeDb(db);
  res.json({ mock });
});

// Leaderboard (privacy: never expose student emails to other students)
app.get('/api/leaderboard', (req, res) => {
  const db = readDb();
  const { track } = req.query;
  const rows = (track && track !== 'ALL' ? db.leaderboard.filter((r) => r.track === track) : db.leaderboard)
    .sort((a, b) => b.score - a.score)
    .map(({ handle: _hiddenHandle, ...publicRow }) => publicRow);
  res.json({ leaderboard: rows });
});

app.post('/api/leaderboard', (req, res) => {
  const db = readDb();
  const { name, handle = '', track = 'EGE_11', mockName = 'Пробник', score, delta = '+0', lessonsDone = 1 } = req.body || {};
  if (!name || score === undefined || score === '') return res.status(400).json({ error: 'Укажите имя и балл' });
  const cleanTrack = normalizeTrack(track);
  const maxScore = cleanTrack === 'OGE_9' ? 38 : 100;
  const bounded = Math.max(0, Math.min(maxScore, Number(score) || 0));
  const grade =
    cleanTrack === 'OGE_9' ? (bounded >= 31 ? 5 : bounded >= 21 ? 4 : bounded >= 10 ? 3 : 2) : undefined;

  const entry = {
    id: `lb-${Date.now()}`,
    name: name.trim(),
    handle: handle.trim() || '@student',
    track: cleanTrack,
    mockName: mockName.trim() || 'Пробник',
    score: bounded,
    maxScore,
    grade,
    delta: String(delta).trim() || '+0',
    lessonsDone: Number(lessonsDone) || 1,
  };
  db.leaderboard.push(entry);
  writeDb(db);
  res.status(201).json({ entry });
});

app.delete('/api/leaderboard/:id', (req, res) => {
  const db = readDb();
  db.leaderboard = db.leaderboard.filter((r) => r.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// Reviews (with Moderation: new user reviews go to pending until Victoria approves)
app.get('/api/reviews', async (req, res) => {
  await pullFromSupabase();
  const db = readDb();
  const includePending = req.query.all === '1';
  const reviews = includePending
    ? db.reviews
    : db.reviews.filter((r) => r.status !== 'pending');
  res.json({ reviews });
});

app.post('/api/reviews', async (req, res) => {
  await pullFromSupabase(true);
  const db = readDb();
  const { author, role = 'Ученик курса 2027', track = 'EGE', rating = 5, text } = req.body || {};
  if (!author || !text || text.trim().length < 10) {
    return res.status(400).json({ error: 'Введите имя и текст отзыва (минимум 10 символов)' });
  }
  const review = {
    id: `rev-${Date.now()}`,
    author: author.trim(),
    role: role.trim() || 'Ученик курса',
    track: normalizeTrack(track),
    rating: Math.max(1, Math.min(5, Number(rating) || 5)),
    text: text.trim(),
    screenshot: null,
    status: 'pending',
    createdAt: new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
  };
  db.reviews.unshift(review);
  await saveDb(db);
  res.status(201).json({ review, moderated: true });
});

app.post('/api/reviews/:id/approve', async (req, res) => {
  await pullFromSupabase(true);
  const db = readDb();
  const rev = db.reviews.find((r) => r.id === req.params.id);
  if (!rev) return res.status(404).json({ error: 'Отзыв не найден' });
  rev.status = 'approved';
  await saveDb(db);
  res.json({ review: rev });
});

app.delete('/api/reviews/:id', async (req, res) => {
  await pullFromSupabase(true);
  const db = readDb();
  db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
  await saveDb(db);
  res.json({ ok: true });
});

// Serve built Vite SPA in production (Render / VPS)
const DIST_DIR = path.join(ROOT, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/uploads/') ||
      req.path.startsWith('/images/') ||
      req.path.startsWith('/mocks/')
    ) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Ошибка загрузки файла' });
});

const PORT = process.env.PORT || 3001;
const HOST = process.env.RENDER || process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`МОЯ ХИМИЯ server running at http://${HOST}:${PORT}`);
  void pullFromSupabase(true);
});
