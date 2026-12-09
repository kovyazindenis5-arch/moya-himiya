import { useEffect, useState } from 'react';
import {
  Play,
  BookOpen,
  FlaskConical,
  Trophy,
  Video,
  ClipboardList,
  FileCheck2,
  X,
  CheckCircle2,
  XCircle,
  RotateCcw,
  TrendingUp,
  Clock,
  ArrowLeft,
  Lock,
  Sparkles,
  Upload,
  RefreshCw,
  Timer,
  FileText,
  ExternalLink,
  Paperclip,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Bell,
  LayoutGrid,
} from 'lucide-react';
import { COURSE_TRACKS, EXAM_TASK_GROUPS, getTrackLabel, normalizeTrackId } from '../lib/supabase';
import { TelegramIcon } from './BrandIcons';
import { ScheduleCalendar } from './ScheduleCalendar';

function toEmbedUrl(url) {
  if (!url) return '';
  if (url.includes('youtube.com/watch?v=')) {
    const id = new URL(url).searchParams.get('v');
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split(/[?&]/)[0];
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }
  return url;
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudentCabinet({
  user,
  lessons,
  tasks,
  leaderboard,
  homeworkAssignments,
  homeworkSubmissions,
  mockSubmissions,
  scheduleEvents = [],
  onRefreshAll,
  onSyncUser,
  onNotify,
  onBackToLanding,
}) {
  const isActiveSub = user?.subscription?.status === 'active' && Boolean(user?.subscription?.courseTrack);
  const lockedTrack = isActiveSub ? normalizeTrackId(user.subscription.courseTrack) : null;
  const currentCourse = lockedTrack ? COURSE_TRACKS[lockedTrack] : null;

  const [tab, setTab] = useState('overview');
  const [playingLesson, setPlayingLesson] = useState(null);
  const [selectedLessonGroup, setSelectedLessonGroup] = useState('ALL');

  // Interactive practice state — choose topic first, then solve questions
  const [practiceMode, setPracticeMode] = useState('topics'); // 'topics' | 'blitz'
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selections, setSelections] = useState({});
  const [checked, setChecked] = useState({});

  // Blitz interactive flashcards
  const [blitzCards, setBlitzCards] = useState([]);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzStreak, setBlitzStreak] = useState(0);
  const [blitzTotalRight, setBlitzTotalRight] = useState(0);
  const [blitzPicked, setBlitzPicked] = useState(null);

  // Mock exam runner state (1-by-1 question before eyes + per-task file upload for Part 2)
  const [mockVariants, setMockVariants] = useState([]);
  const [activeVariant, setActiveVariant] = useState(null);
  const [mockStepIdx, setMockStepIdx] = useState(0);
  const [showPdfInline, setShowPdfInline] = useState(true);
  const [mockSeconds, setMockSeconds] = useState(0);
  const [mockPart1Inputs, setMockPart1Inputs] = useState({});
  const [mockPart2Inputs, setMockPart2Inputs] = useState({});
  const [mockPart2Files, setMockPart2Files] = useState({});
  const [mockSubmitting, setMockSubmitting] = useState(false);
  const [lastMockResult, setLastMockResult] = useState(null);
  const [expandedMockId, setExpandedMockId] = useState(null);

  // Homework submission state
  const [hwDrafts, setHwDrafts] = useState({});
  const [hwFiles, setHwFiles] = useState({});
  const [hwSendingId, setHwSendingId] = useState(null);
  const [dismissedNotifs, setDismissedNotifs] = useState({});

  useEffect(() => {
    if (!lockedTrack) return;
    fetch(`/api/blitz?track=${lockedTrack}`)
      .then((r) => r.json())
      .then((d) => setBlitzCards(d.cards || []))
      .catch(() => {});
    fetch(`/api/mock-variants?track=${lockedTrack}`)
      .then((r) => r.json())
      .then((d) => setMockVariants(d.variants || []))
      .catch(() => {});
  }, [lockedTrack]);

  useEffect(() => {
    if (!activeVariant) return;
    const id = window.setInterval(() => setMockSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeVariant]);

  // Trial tasks state for newly registered students waiting for subscription activation
  const [trialTrack, setTrialTrack] = useState('EGE');

  // If subscription is NOT active yet -> show Activation Gate + Interactive Trial Trainer!
  if (!isActiveSub || !currentCourse) {
    const trialTasks = tasks.filter((t) => t.track === trialTrack).slice(0, 3);
    return (
      <div className="wrap" style={{ paddingBlock: '48px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', maxWidth: '620px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '999px', backgroundColor: 'var(--surface-rose)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Lock size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '24px' }}>Подписка на курс ещё не активна</h1>
              <p style={{ color: 'var(--ink-muted)', marginTop: '6px', fontSize: '15px' }}>
                Ваш аккаунт <strong>{user?.email}</strong> уже создан. Напишите Виктории в Telegram для активации доступа к урокам, пробникам и ДЗ — а пока можно прорешать открытые задания ниже.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <a href="https://t.me/victoria_24m" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              <TelegramIcon size={15} />
              Написать Виктории
            </a>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={async () => {
                await onSyncUser();
                onNotify('Статус подписки проверен');
              }}
            >
              <RefreshCw size={14} />
              Проверить доступ
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: '26px' }}>Открытый мини-тренажёр по химии</h2>
            <p style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>
              Попробуйте решить 3 реальных задания с мгновенной проверкой и разбором от Виктории.
            </p>
          </div>
          <div className="segmented">
            <button type="button" className={`seg-btn ${trialTrack === 'EGE' ? 'is-active' : ''}`} onClick={() => setTrialTrack('EGE')}>
              ЕГЭ · 10–11 кл
            </button>
            <button type="button" className={`seg-btn ${trialTrack === 'OGE_9' ? 'is-active' : ''}`} onClick={() => setTrialTrack('OGE_9')}>
              ОГЭ · 9 кл
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {trialTasks.map((task, idx) => {
            const picked = selections[task.id] || [];
            const res = checked[task.id];
            return (
              <article key={task.id} className="task-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="track-pill">{task.examNumber}</span>
                    <span style={{ fontSize: '14px', color: 'var(--ink-muted)', fontWeight: 600 }}>{task.topic}</span>
                  </div>
                  <span style={{ fontSize: '13px', color: 'var(--ink-subtle)' }}>
                    {task.type === 'multi' ? 'Несколько вариантов' : 'Один вариант'}
                  </span>
                </div>
                <p style={{ fontSize: '17px', fontWeight: 600, lineHeight: 1.45 }}>
                  {idx + 1}. {task.question}
                </p>
                <div className="task-options">
                  {task.options.map((opt, oIdx) => {
                    const isPicked = picked.includes(oIdx);
                    const isCorrectOpt = task.correctIndices.includes(oIdx);
                    let cls = 'option-btn';
                    if (res) {
                      if (isCorrectOpt) cls += ' is-correct';
                      else if (isPicked && !isCorrectOpt) cls += ' is-wrong';
                    } else if (isPicked) {
                      cls += ' is-selected';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={cls}
                        onClick={() => {
                          if (checked[task.id]) return;
                          setSelections((prev) => {
                            const cur = prev[task.id] || [];
                            if (task.type === 'single') return { ...prev, [task.id]: [oIdx] };
                            const next = cur.includes(oIdx) ? cur.filter((i) => i !== oIdx) : [...cur, oIdx];
                            return { ...prev, [task.id]: next };
                          });
                        }}
                      >
                        <span className="option-num">{oIdx + 1}</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                <div>
                  {!res ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={picked.length === 0}
                      onClick={() => {
                        const p = (selections[task.id] || []).slice().sort((a, b) => a - b);
                        const e = (task.correctIndices || []).slice().sort((a, b) => a - b);
                        const isCorrect = p.length === e.length && p.every((v, i) => v === e[i]);
                        setChecked((prev) => ({ ...prev, [task.id]: { isCorrect } }));
                      }}
                    >
                      Проверить ответ
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setSelections((p) => { const n = { ...p }; delete n[task.id]; return n; });
                        setChecked((p) => { const n = { ...p }; delete n[task.id]; return n; });
                      }}
                    >
                      <RotateCcw size={14} />
                      Решить заново
                    </button>
                  )}
                </div>
                {res && (
                  <div className={`feedback-box ${res.isCorrect ? 'is-ok' : 'is-err'}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '4px' }}>
                      {res.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      {res.isCorrect ? 'Верно!' : `Правильные варианты: ${task.correctIndices.map((i) => task.options[i]).join(', ')}`}
                    </div>
                    <div>{task.explanation}</div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  const trackLessons = lessons.filter((l) => normalizeTrackId(l.track) === lockedTrack);
  const lessonGroups = EXAM_TASK_GROUPS[lockedTrack] || EXAM_TASK_GROUPS.EGE;
  const visibleLessons =
    selectedLessonGroup === 'ALL'
      ? trackLessons
      : trackLessons.filter((l) => (l.taskGroup || l.module) === selectedLessonGroup);

  const trackTasks = tasks.filter((t) => normalizeTrackId(t.track) === lockedTrack);
  const topics = Array.from(new Set(trackTasks.map((t) => t.topic)));
  const visibleTasks = selectedTopic ? trackTasks.filter((t) => t.topic === selectedTopic) : [];

  const trackLeaderboard = leaderboard
    .filter((r) => normalizeTrackId(r.track) === lockedTrack)
    .slice()
    .sort((a, b) => b.score - a.score);

  const trackAssignments = homeworkAssignments.filter((h) => normalizeTrackId(h.track) === lockedTrack);
  const myHomework = homeworkSubmissions.filter(
    (h) => normalizeTrackId(h.track) === lockedTrack && (h.studentEmail === user.email || h.studentName === user.name)
  );
  const myMocks = mockSubmissions.filter(
    (m) => normalizeTrackId(m.track) === lockedTrack && (m.studentEmail === user.email || m.studentName === user.name)
  );
  const trackSchedule = scheduleEvents.filter(
    (e) => e.track === 'ALL' || normalizeTrackId(e.track) === lockedTrack
  );

  // Build smart profile notifications (upcoming classes, pending HW deadlines, mock status)
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingClasses = trackSchedule.filter((ev) => ev.date >= todayIso);
  const nextClass = upcomingClasses[0] || null;
  const pendingHwList = trackAssignments.filter(
    (hw) => !myHomework.some((s) => s.assignmentId === hw.id)
  );
  const latestCheckedMock = myMocks.find((m) => m.status === 'checked');

  const profileNotifications = [];
  if (nextClass) {
    const isToday = nextClass.date === todayIso;
    profileNotifications.push({
      id: `class-${nextClass.id}`,
      badge: isToday ? 'Сегодня занятие!' : 'Скоро занятие',
      title: `${nextClass.date} в ${nextClass.time} МСК — ${nextClass.title}`,
      actionLabel: nextClass.meetingUrl ? 'Подключиться' : 'Открыть календарь',
      href: nextClass.meetingUrl || null,
      targetTab: 'calls',
    });
  }
  for (const hw of pendingHwList.slice(0, 2)) {
    profileNotifications.push({
      id: `hw-${hw.id}`,
      badge: `Дедлайн ДЗ: ${hw.deadline}`,
      title: hw.title,
      actionLabel: 'Перейти к ДЗ',
      href: null,
      targetTab: 'homework',
    });
  }
  if (latestCheckedMock) {
    profileNotifications.push({
      id: `mock-checked-${latestCheckedMock.id}`,
      badge: 'Пробник проверен',
      title: `${latestCheckedMock.mockTitle} — итого: ${latestCheckedMock.finalScore} / ${currentCourse.maxScore}`,
      actionLabel: 'Смотреть разбор',
      href: null,
      targetTab: 'mocks',
    });
  } else if (myMocks.length === 0) {
    profileNotifications.push({
      id: 'mock-reminder',
      badge: 'Пробный экзамен',
      title: 'Пройдите стартовый пробник, чтобы оценить текущий уровень и попасть в рейтинг',
      actionLabel: 'Выбрать вариант',
      href: null,
      targetTab: 'mocks',
    });
  }
  const visibleNotifs = profileNotifications.filter((n) => !dismissedNotifs[n.id]);

  function toggleOption(task, idx) {
    if (checked[task.id]) return;
    setSelections((prev) => {
      const current = prev[task.id] || [];
      if (task.type === 'single') return { ...prev, [task.id]: [idx] };
      const next = current.includes(idx) ? current.filter((i) => i !== idx) : [...current, idx];
      return { ...prev, [task.id]: next };
    });
  }

  function checkTask(task) {
    const picked = (selections[task.id] || []).slice().sort((a, b) => a - b);
    const expected = (task.correctIndices || []).slice().sort((a, b) => a - b);
    const isCorrect = picked.length === expected.length && picked.every((val, i) => val === expected[i]);
    setChecked((prev) => ({ ...prev, [task.id]: { isCorrect } }));
  }

  function resetTask(id) {
    setSelections((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    setChecked((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
  }

  // Mock exam functions (1-by-1 flow + per-task file upload for Part 2)
  function startMockVariant(variant) {
    setActiveVariant(variant);
    setMockStepIdx(0);
    setMockSeconds(0);
    setMockPart1Inputs({});
    setMockPart2Inputs({});
    setMockPart2Files({});
    setLastMockResult(null);
    setShowPdfInline(true);
  }

  const mockSteps = activeVariant
    ? [
        ...activeVariant.part1Meta.map((p) => ({ kind: 'part1', ...p })),
        ...activeVariant.part2Tasks.map((t) => ({ kind: 'part2', ...t })),
      ]
    : [];
  const currentMockStep = mockSteps[mockStepIdx] || null;

  async function submitMockExam(e) {
    e.preventDefault();
    if (!activeVariant) return;
    setMockSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('variantId', activeVariant.id);
      fd.append('studentName', user.name);
      fd.append('studentEmail', user.email);
      fd.append('track', lockedTrack);
      fd.append('mockTitle', activeVariant.title);
      fd.append('answersMap', JSON.stringify(mockPart1Inputs));
      fd.append('part2Answers', JSON.stringify(mockPart2Inputs));
      fd.append('elapsedSeconds', String(mockSeconds));
      Object.entries(mockPart2Files).forEach(([taskNum, file]) => {
        if (file) fd.append(`part2File_${taskNum}`, file);
      });

      const res = await fetch('/api/mocks/submit', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось отправить пробник');
      setLastMockResult(data.submission);
      setActiveVariant(null);
      setMockStepIdx(0);
      setMockPart1Inputs({});
      setMockPart2Inputs({});
      setMockPart2Files({});
      setMockSeconds(0);
      await onRefreshAll();
      onNotify('Часть 1 проверена автоматически, Часть 2 отправлена Виктории!');
    } catch (err) {
      onNotify(err.message);
    } finally {
      setMockSubmitting(false);
    }
  }

  async function submitHomework(assignment) {
    const answerText = hwDrafts[assignment.id] || '';
    const file = hwFiles[assignment.id] || null;
    if (!answerText.trim() && !file) {
      onNotify('Напишите ответ или прикрепите фото решения');
      return;
    }
    setHwSendingId(assignment.id);
    try {
      const fd = new FormData();
      fd.append('assignmentId', assignment.id);
      fd.append('lessonTitle', assignment.title);
      fd.append('studentName', user.name);
      fd.append('studentEmail', user.email);
      fd.append('track', lockedTrack);
      fd.append('answerText', answerText);
      if (file) fd.append('attachment', file);

      const res = await fetch('/api/homework/submit', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка отправки ДЗ');
      setHwDrafts((p) => ({ ...p, [assignment.id]: '' }));
      setHwFiles((p) => ({ ...p, [assignment.id]: null }));
      await onRefreshAll();
      onNotify('Домашнее задание отправлено на проверку Виктории');
    } catch (err) {
      onNotify(err.message);
    } finally {
      setHwSendingId(null);
    }
  }

  const answeredCount = visibleTasks.filter((t) => checked[t.id]).length;
  const correctCount = visibleTasks.filter((t) => checked[t.id]?.isCorrect).length;

  const navItems = [
    { id: 'overview', label: 'Обзор курса', icon: LayoutGrid },
    { id: 'lessons', label: 'Видеоуроки', icon: BookOpen },
    { id: 'practice', label: 'Тренажёр и блиц', icon: FlaskConical },
    { id: 'mocks', label: 'Пробники', icon: FileCheck2 },
    { id: 'homework', label: 'Домашние задания', icon: ClipboardList },
    { id: 'calls', label: 'Календарь', icon: Calendar },
    { id: 'rating', label: 'Рейтинг', icon: Trophy },
  ];

  const activeBlitz = blitzCards[blitzIdx];

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar" aria-label="Меню личного кабинета">
        <div className="sidebar-course-box">
          <div className="sidebar-course-label">Подписка активна до {user.subscription.expiresAt}</div>
          <div className="sidebar-course-name">{currentCourse.title}</div>
        </div>

        <button type="button" className="sidebar-btn" onClick={onBackToLanding}>
          <ArrowLeft size={17} />
          На главную
        </button>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-btn ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={17} />
              {item.label}
            </button>
          );
        })}
      </aside>

      <div className="workspace-main">
        {/* Locked Course Header (no class switcher so students don't get confused) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '30px' }}>{currentCourse.title}</h1>
            <p style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>{currentCourse.subtitle}</p>
          </div>
          <span className="delta-tag">Доступ открыт · {currentCourse.short}</span>
        </div>

        {/* Profile Notifications Strip (shown cleanly on Overview so sub-tabs stay uncluttered) */}
        {tab === 'overview' && visibleNotifs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {visibleNotifs.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--surface-rose)',
                  border: '1px solid rgba(240, 18, 140, 0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 240px', minWidth: 0 }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '999px', backgroundColor: 'var(--accent)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Bell size={16} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      {n.badge}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink)', marginTop: '2px' }}>
                      {n.title}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {n.href ? (
                    <a href={n.href} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                      {n.actionLabel}
                    </a>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setTab(n.targetTab)}>
                      {n.actionLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-icon"
                    style={{ width: '34px', height: '34px', backgroundColor: 'var(--bg)' }}
                    aria-label="Скрыть уведомление"
                    onClick={() => setDismissedNotifs((p) => ({ ...p, [n.id]: true }))}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 0. Clean Overview Hub (no clutter, clear 3-step guide + cards) */}
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                ❄️ План на сегодня — как пользоваться платформой
              </div>
              <div className="how-grid">
                <button type="button" className="how-card" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => setTab('calls')}>
                  <span className="how-num">1</span>
                  <strong style={{ fontSize: '15px' }}>Проверьте расписание</strong>
                  <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>Откройте календарь, чтобы не пропустить живой созвон</span>
                </button>
                <button type="button" className="how-card" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => setTab('practice')}>
                  <span className="how-num">2</span>
                  <strong style={{ fontSize: '15px' }}>Отработайте тему</strong>
                  <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>Выберите блок в тренажёре или прогоните блиц-карточки</span>
                </button>
                <button type="button" className="how-card" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => setTab('mocks')}>
                  <span className="how-num">3</span>
                  <strong style={{ fontSize: '15px' }}>Напишите пробник</strong>
                  <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>Часть 1 проверится сразу, Часть 2 проверит Виктория</span>
                </button>
              </div>
            </div>

            <div className="cabinet-hub-grid">
              <button type="button" className="cabinet-hub-card" onClick={() => setTab('lessons')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <span className="cabinet-hub-icon"><BookOpen size={20} /></span>
                  <span className="track-pill">{trackLessons.length} видео</span>
                </div>
                <div>
                  <h2 style={{ fontSize: '20px' }}>Видеоуроки по заданиям</h2>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Записи занятий, разложенные по номерам экзамена {currentCourse.exam}.
                  </p>
                </div>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent)' }}>Открыть уроки →</span>
              </button>

              <button type="button" className="cabinet-hub-card" onClick={() => setTab('practice')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <span className="cabinet-hub-icon"><FlaskConical size={20} /></span>
                  <span className="track-pill">{topics.length} тем · {blitzCards.length} блиц</span>
                </div>
                <div>
                  <h2 style={{ fontSize: '20px' }}>Тренажёр и блиц</h2>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Выбирайте нужную тему и отрабатывайте реальные задания ФИПИ с разбором.
                  </p>
                </div>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent)' }}>Выбрать тему →</span>
              </button>

              <button type="button" className="cabinet-hub-card" onClick={() => setTab('mocks')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <span className="cabinet-hub-icon"><FileCheck2 size={20} /></span>
                  <span className="track-pill">{mockVariants.length} вариантов</span>
                </div>
                <div>
                  <h2 style={{ fontSize: '20px' }}>Пробный экзамен</h2>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Пошаговый формат: автопроверка 1-й части и проверка 2-й части Викторией.
                  </p>
                </div>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent)' }}>Перейти к пробникам →</span>
              </button>

              <button type="button" className="cabinet-hub-card" onClick={() => setTab('homework')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <span className="cabinet-hub-icon"><ClipboardList size={20} /></span>
                  <span className="track-pill">
                    {pendingHwList.length > 0 ? `К сдаче: ${pendingHwList.length}` : 'Всё сдано'}
                  </span>
                </div>
                <div>
                  <h2 style={{ fontSize: '20px' }}>Домашние задания</h2>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Задания от Виктории после каждого занятия с личным разбором.
                  </p>
                </div>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent)' }}>Открыть ДЗ →</span>
              </button>
            </div>

            <div className="cabinet-hub-grid">
              <button type="button" className="cabinet-hub-card" onClick={() => setTab('calls')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="cabinet-hub-icon"><Calendar size={20} /></span>
                  <div>
                    <h3 style={{ fontSize: '17px' }}>Календарь созвонов</h3>
                    <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                      {nextClass ? `Ближайший: ${nextClass.date} в ${nextClass.time}` : 'Расписание живых занятий с Викторией'}
                    </p>
                  </div>
                </div>
              </button>

              <button type="button" className="cabinet-hub-card" onClick={() => setTab('rating')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="cabinet-hub-icon"><Trophy size={20} /></span>
                  <div>
                    <h3 style={{ fontSize: '17px' }}>Рейтинг по пробникам</h3>
                    <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                      Участников в рейтинге: {trackLeaderboard.length} (видны только имена)
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* 1. Video Lessons (organized by Exam Task Groups) */}
        {tab === 'lessons' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="panel-card">
              <h2 style={{ fontSize: '21px', marginBottom: '12px' }}>Разделы по заданиям экзамена</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${selectedLessonGroup === 'ALL' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setSelectedLessonGroup('ALL')}
                >
                  Все задания ({trackLessons.length})
                </button>
                {lessonGroups.map((grp) => {
                  const cnt = trackLessons.filter((l) => (l.taskGroup || l.module) === grp).length;
                  return (
                    <button
                      key={grp}
                      type="button"
                      className={`btn btn-sm ${selectedLessonGroup === grp ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setSelectedLessonGroup(grp)}
                    >
                      {grp} ({cnt})
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleLessons.length === 0 ? (
              <div className="panel-card" style={{ textAlign: 'center', padding: '52px 24px' }}>
                <h2 style={{ fontSize: '22px' }}>
                  {selectedLessonGroup === 'ALL'
                    ? 'Видеоуроки появятся по мере загрузки'
                    : `В разделе «${selectedLessonGroup}» пока нет видео`}
                </h2>
                <p style={{ color: 'var(--ink-muted)', marginTop: '8px', maxWidth: '48ch', marginInline: 'auto' }}>
                  Виктория загружает записи занятий и обложки по каждому блоку заданий через панель преподавателя.
                </p>
              </div>
            ) : (
              <div className="lessons-grid">
                {visibleLessons.map((lesson) => (
                  <article key={lesson.id} className="lesson-card">
                    <div className="lesson-thumb">
                      <img src={lesson.thumbnail || '/images/class-laptop.jpg'} alt={lesson.title} loading="lazy" />
                      <span className="lesson-duration">
                        <Play size={12} fill="currentColor" />
                        {lesson.duration}
                      </span>
                    </div>
                    <div className="lesson-content">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="track-pill">{lesson.taskGroup || lesson.module}</span>
                      </div>
                      <h3>{lesson.title}</h3>
                      <p>{lesson.description}</p>
                      <button
                        type="button"
                        className="btn btn-dark btn-sm"
                        style={{ width: '100%', marginTop: '6px' }}
                        onClick={() => setPlayingLesson(lesson)}
                      >
                        Смотреть урок
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. Interactive Practice & Blitz (Step 1: Choose Topic -> Step 2: Solve Questions) */}
        {tab === 'practice' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${practiceMode === 'topics' ? 'is-active' : ''}`}
                  onClick={() => setPracticeMode('topics')}
                >
                  Тренажёр по темам ({trackTasks.length})
                </button>
                <button
                  type="button"
                  className={`seg-btn ${practiceMode === 'blitz' ? 'is-active' : ''}`}
                  onClick={() => setPracticeMode('blitz')}
                >
                  Блиц-тренажёр ({blitzCards.length})
                </button>
              </div>
            </div>

            {practiceMode === 'topics' ? (
              !selectedTopic ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="panel-card">
                    <h2 style={{ fontSize: '22px' }}>Выберите тему для нарешивания</h2>
                    <p style={{ color: 'var(--ink-muted)', marginTop: '4px', fontSize: '15px' }}>
                      Сначала выберите нужный блок экзамена — откроются задания ФИПИ по этой теме с мгновенной проверкой и подробным разбором.
                    </p>
                  </div>

                  <div className="topic-grid">
                    {topics.map((topic) => {
                      const topicItems = trackTasks.filter((t) => t.topic === topic);
                      const solvedInTopic = topicItems.filter((t) => checked[t.id]?.isCorrect).length;
                      const examBadge = topicItems[0]?.examNumber || 'ФИПИ';
                      return (
                        <button
                          key={topic}
                          type="button"
                          className="topic-card"
                          onClick={() => setSelectedTopic(topic)}
                        >
                          <div>
                            <span className="track-pill">{examBadge}</span>
                            <h3 style={{ fontSize: '18px', marginTop: '12px', lineHeight: 1.3 }}>{topic}</h3>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: 'var(--ink-muted)', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                            <span>Заданий: <strong>{topicItems.length}</strong></span>
                            <span style={{ color: solvedInTopic === topicItems.length ? '#16A34A' : 'var(--accent)', fontWeight: 700 }}>
                              Решено: {solvedInTopic}/{topicItems.length}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelectedTopic(null)}
                    >
                      <ArrowLeft size={15} />
                      Все темы ({topics.length})
                    </button>
                    <span className="track-pill">{selectedTopic} · {visibleTasks.length} заданий</span>
                  </div>

                  <div className="tasks-grid">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {visibleTasks.map((task, idx) => {
                        const picked = selections[task.id] || [];
                        const res = checked[task.id];
                        return (
                          <article key={task.id} className="task-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span className="track-pill">{task.examNumber}</span>
                                <span style={{ fontSize: '14px', color: 'var(--ink-muted)', fontWeight: 600 }}>
                                  {task.topic}
                                </span>
                              </div>
                              <span style={{ fontSize: '13px', color: 'var(--ink-subtle)' }}>
                                {task.type === 'multi' ? 'Несколько вариантов' : 'Один вариант'}
                              </span>
                            </div>

                            <p style={{ fontSize: '17px', fontWeight: 600, lineHeight: 1.45 }}>
                              {idx + 1}. {task.question}
                            </p>

                            <div className="task-options">
                              {task.options.map((opt, oIdx) => {
                                const isPicked = picked.includes(oIdx);
                                const isCorrectOpt = task.correctIndices.includes(oIdx);
                                let cls = 'option-btn';
                                if (res) {
                                  if (isCorrectOpt) cls += ' is-correct';
                                  else if (isPicked && !isCorrectOpt) cls += ' is-wrong';
                                } else if (isPicked) {
                                  cls += ' is-selected';
                                }
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    className={cls}
                                    onClick={() => toggleOption(task, oIdx)}
                                  >
                                    <span className="option-num">{oIdx + 1}</span>
                                    <span>{opt}</span>
                                  </button>
                                );
                              })}
                            </div>

                            <div>
                              {!res ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={picked.length === 0}
                                  onClick={() => checkTask(task)}
                                >
                                  Проверить ответ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => resetTask(task.id)}
                                >
                                  <RotateCcw size={14} />
                                  Решить заново
                                </button>
                              )}
                            </div>

                            {res && (
                              <div className={`feedback-box ${res.isCorrect ? 'is-ok' : 'is-err'}`}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '4px' }}>
                                  {res.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                                  {res.isCorrect
                                    ? 'Верно!'
                                    : `Правильные варианты: ${task.correctIndices.map((i) => task.options[i]).join(', ')}`}
                                </div>
                                <div>{task.explanation}</div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>

                    <aside className="panel-card" style={{ position: 'sticky', top: '96px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                        Прогресс по теме
                      </div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: 800, marginTop: '8px' }}>
                        {correctCount} / {visibleTasks.length}
                      </div>
                      <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px', marginBottom: '18px' }}>
                        Проверено: {answeredCount} из {visibleTasks.length}
                      </p>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ width: '100%', marginBottom: '10px' }}
                        onClick={() => setSelectedTopic(null)}
                      >
                        К списку всех тем
                      </button>
                      <a
                        href="https://t.me/victoria_24m"
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-dark btn-sm"
                        style={{ width: '100%' }}
                      >
                        <TelegramIcon size={15} />
                        Разобрать с Викторией
                      </a>
                    </aside>
                  </div>
                </>
              )
            ) : (
              /* Expanded Interactive Blitz Flashcards */
              activeBlitz && (
                <div className="panel-card" style={{ maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span className="track-pill">
                      <Sparkles size={13} style={{ marginRight: '4px' }} />
                      Блиц {blitzIdx + 1} / {blitzCards.length}
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span className="delta-tag">Серия: {blitzStreak}</span>
                      <span className="track-pill">Верно всего: {blitzTotalRight}</span>
                    </div>
                  </div>

                  <h2 style={{ fontSize: '25px', lineHeight: 1.3 }}>{activeBlitz.prompt}</h2>

                  <div className="form-grid">
                    {activeBlitz.options.map((opt) => {
                      const isRight = opt === activeBlitz.answer;
                      let cls = 'option-btn';
                      if (blitzPicked !== null) {
                        if (isRight) cls += ' is-correct';
                        else if (opt === blitzPicked) cls += ' is-wrong';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={cls}
                          disabled={blitzPicked !== null}
                          onClick={() => {
                            setBlitzPicked(opt);
                            if (opt === activeBlitz.answer) {
                              setBlitzStreak((s) => s + 1);
                              setBlitzTotalRight((t) => t + 1);
                            } else {
                              setBlitzStreak(0);
                            }
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setBlitzPicked(null);
                        setBlitzIdx((i) => (i - 1 + blitzCards.length) % blitzCards.length);
                      }}
                    >
                      <ChevronLeft size={15} /> Предыдущая
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setBlitzPicked(null);
                        setBlitzIdx((i) => (i + 1) % blitzCards.length);
                      }}
                    >
                      Следующая <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* 3. Mock Exam Runner (Пробники) */}
        {tab === 'mocks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {lastMockResult && !activeVariant && (
              <div className="panel-card" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--surface-rose)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <span className="track-pill">Результат автопроверки Части 1</span>
                    <h3 style={{ fontSize: '21px', marginTop: '8px' }}>{lastMockResult.mockTitle}</h3>
                    <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                      Первичных баллов за Часть 1: <strong>{lastMockResult.part1Primary} из {lastMockResult.part1MaxPrimary}</strong> ({lastMockResult.part1Correct} из {lastMockResult.part1Total} заданий без ошибок).
                      {lockedTrack !== 'OGE_9' && (
                        <> Тестовый балл только за 1-ю часть: <strong>{lastMockResult.estimatedTestScore} / 100</strong>.</>
                      )}{' '}
                      Часть 2 уже отправлена Виктории на проверку!
                    </p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setLastMockResult(null)}>
                    Скрыть
                  </button>
                </div>

                {Array.isArray(lastMockResult.part1Breakdown) && lastMockResult.part1Breakdown.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '8px', marginTop: '14px' }}>
                    {lastMockResult.part1Breakdown.map((b) => (
                      <div
                        key={b.num}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '10px',
                          backgroundColor: 'var(--bg)',
                          border: `1px solid ${b.status === 'correct' ? '#16A34A' : b.status === 'partial' ? '#D97706' : b.status === 'manual' ? 'var(--border)' : '#E11D48'}`,
                          fontSize: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                          <span>№{b.num}</span>
                          <span>{b.status === 'manual' ? '—' : `${b.earned}/${b.maxPoints}`}</span>
                        </div>
                        <div style={{ color: 'var(--ink-muted)', marginTop: '2px' }}>Ваш: {b.given}</div>
                        {b.status !== 'correct' && b.status !== 'manual' && (
                          <div style={{ color: '#16A34A', fontWeight: 700 }}>Ключ: {b.expected}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!activeVariant ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="panel-card">
                  <h2 style={{ fontSize: '24px' }}>Банк пробных вариантов · {currentCourse.short}</h2>
                  <p style={{ color: 'var(--ink-muted)', marginTop: '6px', maxWidth: '64ch' }}>
                    Выберите вариант: откройте оригинальный КИМ в PDF, заполните бланк ответов Части 1 (проверяется мгновенно по ключам ФИПИ) и прикрепите решения Части 2 для личной проверки Викторией.
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
                  {mockVariants.map((v) => (
                    <article key={v.id} className="panel-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="track-pill">{v.hasAutoKey ? 'Автопроверка Части 1' : 'Проверка Викторией'}</span>
                          <span style={{ fontSize: '13px', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} />
                            {v.durationMinutes} мин
                          </span>
                        </div>
                        <h3 style={{ fontSize: '19px', marginTop: '10px' }}>{v.title}</h3>
                        <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px', lineHeight: 1.45 }}>
                          {v.subtitle}
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => startMockVariant(v)}>
                          <Timer size={15} />
                          Начать пробник
                        </button>
                        <a href={v.pdfUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                          <FileText size={14} />
                          КИМ (PDF)
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <form className="panel-card" onSubmit={submitMockExam} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '22px' }}>{activeVariant.title}</h2>
                    <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                      Заполняйте ответы по КИМ. Для десятичных дробей можно использовать точку или запятую.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="track-pill" style={{ fontSize: '14px' }}>
                      <Clock size={14} style={{ marginRight: '6px' }} />
                      {formatTimer(mockSeconds)} / {activeVariant.durationMinutes}:00
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setShowPdfInline((s) => !s)}
                    >
                      <FileText size={14} />
                      {showPdfInline ? 'Скрыть PDF' : 'Показать КИМ'}
                    </button>
                    <a href={activeVariant.pdfUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                      <ExternalLink size={14} />
                      Открыть в новой вкладке
                    </a>
                  </div>
                </div>

                {showPdfInline && (
                  <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', backgroundColor: 'var(--surface)' }}>
                    <iframe
                      src={activeVariant.pdfUrl}
                      title={activeVariant.title}
                      style={{ width: '100%', height: 'clamp(320px, 55vh, 520px)', border: 'none', display: 'block' }}
                    />
                  </div>
                )}

                {/* Navigation bar across all exam questions (1-by-1 mode) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-muted)' }}>
                    Навигация по заданиям (нажмите на любой номер · розовым отмечены заполненные):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {mockSteps.map((st, idx) => {
                      const isFilled =
                        st.kind === 'part1'
                          ? Boolean((mockPart1Inputs[st.num] || '').trim())
                          : Boolean((mockPart2Inputs[st.num] || '').trim() || mockPart2Files[st.num]);
                      return (
                        <button
                          key={`${st.kind}-${st.num}`}
                          type="button"
                          className={`mock-num-btn ${isFilled ? 'is-filled' : ''} ${mockStepIdx === idx ? 'is-current' : ''}`}
                          onClick={() => setMockStepIdx(idx)}
                          title={st.kind === 'part1' ? `Часть 1 · №${st.num}` : `Часть 2 · №${st.num}`}
                        >
                          {st.kind === 'part2' ? `Ч2·${st.num}` : st.num}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Single Question Card right before the student's eyes */}
                {currentMockStep && (
                  <div style={{ padding: '22px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <span className="track-pill">
                        {currentMockStep.kind === 'part1'
                          ? `Часть 1 · Задание №${currentMockStep.num}`
                          : `Часть 2 (развёрнутый ответ) · Задание №${currentMockStep.num}`}
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                        Максимум: {currentMockStep.maxPoints} б.
                      </span>
                    </div>

                    {currentMockStep.kind === 'part1' ? (
                      <>
                        <p style={{ fontSize: '15px', color: 'var(--ink-muted)' }}>
                          Найдите <strong>Задание №{currentMockStep.num}</strong> в КИМ выше и введите ответ (цифры без пробелов или десятичное число).
                        </p>
                        <div style={{ maxWidth: '320px' }}>
                          <input
                            type="text"
                            className="input"
                            style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '0.08em', padding: '12px 16px', backgroundColor: 'var(--bg)' }}
                            placeholder={`Ответ на №${currentMockStep.num}`}
                            value={mockPart1Inputs[currentMockStep.num] || ''}
                            onChange={(e) =>
                              setMockPart1Inputs((prev) => ({ ...prev, [currentMockStep.num]: e.target.value }))
                            }
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 style={{ fontSize: '19px' }}>{currentMockStep.title}</h3>
                        <p style={{ fontSize: '14px', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                          {currentMockStep.prompt}
                        </p>
                        <textarea
                          className="textarea"
                          style={{ minHeight: '110px', backgroundColor: 'var(--bg)' }}
                          placeholder={`Запишите решение задания №${currentMockStep.num} текстом или прикрепите фото ниже...`}
                          value={mockPart2Inputs[currentMockStep.num] || ''}
                          onChange={(e) =>
                            setMockPart2Inputs((prev) => ({ ...prev, [currentMockStep.num]: e.target.value }))
                          }
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', backgroundColor: 'var(--bg)' }}>
                            <Upload size={14} />
                            {mockPart2Files[currentMockStep.num]
                              ? `Файл для №${currentMockStep.num}: ${mockPart2Files[currentMockStep.num].name}`
                              : `Прикрепить фото / PDF к заданию №${currentMockStep.num}`}
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const f = e.target.files?.[0] || null;
                                setMockPart2Files((prev) => ({ ...prev, [currentMockStep.num]: f }));
                              }}
                            />
                          </label>
                          {mockPart2Files[currentMockStep.num] && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() =>
                                setMockPart2Files((prev) => {
                                  const next = { ...prev };
                                  delete next[currentMockStep.num];
                                  return next;
                                })
                              }
                            >
                              Убрать файл
                            </button>
                          )}
                        </div>
                      </>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={mockStepIdx === 0}
                        onClick={() => setMockStepIdx((i) => Math.max(0, i - 1))}
                      >
                        <ChevronLeft size={15} />
                        Предыдущее
                      </button>

                      <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                        Шаг {mockStepIdx + 1} из {mockSteps.length}
                      </span>

                      {mockStepIdx < mockSteps.length - 1 ? (
                        <button
                          type="button"
                          className="btn btn-dark btn-sm"
                          onClick={() => setMockStepIdx((i) => Math.min(mockSteps.length - 1, i + 1))}
                        >
                          Следующее задание
                          <ChevronRight size={15} />
                        </button>
                      ) : (
                        <button type="submit" disabled={mockSubmitting} className="btn btn-primary btn-sm">
                          {mockSubmitting ? 'Проверяем и отправляем...' : 'Завершить и сдать пробник'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveVariant(null)}>
                    Отменить пробник
                  </button>
                  <button type="submit" disabled={mockSubmitting} className="btn btn-primary btn-sm">
                    {mockSubmitting ? 'Проверяем и отправляем...' : 'Сдать пробник на проверку Виктории'}
                  </button>
                </div>
              </form>
            )}

            <div className="panel-card">
              <h3 style={{ fontSize: '19px', marginBottom: '12px' }}>Мои сданные пробники ({myMocks.length})</h3>
              {myMocks.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)', fontSize: '14px' }}>Вы ещё не сдавали пробников.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {myMocks.map((m) => (
                    <div key={m.id} style={{ padding: '14px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <div>
                          <strong>{m.mockTitle}</strong>
                          <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                            Сдан {m.submittedAt} · Часть 1: {m.part1Primary ?? m.part1Correct}/{m.part1MaxPrimary ?? m.part1Total} перв. б. ({m.part1Correct}/{m.part1Total} верных)
                          </div>
                          {m.teacherComment && (
                            <div style={{ fontSize: '14px', marginTop: '6px', color: 'var(--ink)' }}>
                              Комментарий Виктории: {m.teacherComment}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {Array.isArray(m.part1Breakdown) && m.part1Breakdown.length > 0 && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setExpandedMockId(expandedMockId === m.id ? null : m.id)}
                            >
                              {expandedMockId === m.id ? 'Скрыть ответы' : 'Разбор Части 1'}
                            </button>
                          )}
                          {m.attachmentUrl && (
                            <a href={m.attachmentUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                              <Paperclip size={13} />
                              Файл
                            </a>
                          )}
                          {m.status === 'checked' ? (
                            <span className="delta-tag">Итого: {m.finalScore} / {currentCourse.maxScore}</span>
                          ) : (
                            <span className="track-pill">На проверке у Виктории</span>
                          )}
                        </div>
                      </div>

                      {expandedMockId === m.id && Array.isArray(m.part1Breakdown) && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
                          {m.part1Breakdown.map((b) => (
                            <div
                              key={b.num}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '8px',
                                backgroundColor: 'var(--surface)',
                                border: `1px solid ${b.status === 'correct' ? '#16A34A' : b.status === 'partial' ? '#D97706' : b.status === 'manual' ? 'var(--border)' : '#E11D48'}`,
                                fontSize: '12px',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                <span>№{b.num}</span>
                                <span>{b.status === 'manual' ? '—' : `${b.earned}/${b.maxPoints}`}</span>
                              </div>
                              <div style={{ color: 'var(--ink-muted)' }}>Ваш: {b.given}</div>
                              {b.status !== 'correct' && b.status !== 'manual' && (
                                <div style={{ color: '#16A34A', fontWeight: 700 }}>Ключ: {b.expected}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Homework Assignments (Issued by Victoria as the course progresses) */}
        {tab === 'homework' && (
          trackAssignments.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
              <h2 style={{ fontSize: '22px' }}>Домашних заданий пока нет</h2>
              <p style={{ color: 'var(--ink-muted)', marginTop: '8px', maxWidth: '48ch', marginInline: 'auto' }}>
                Виктория выдаёт домашние задания после каждого занятия — как только появится новое ДЗ, оно сразу отобразится здесь.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {trackAssignments.map((hw) => {
                const existing = myHomework.find((s) => s.assignmentId === hw.id);
                return (
                  <article key={hw.id} className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <div>
                        <h3 style={{ fontSize: '19px' }}>{hw.title}</h3>
                        <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                          Срок: {hw.deadline} · Максимум {hw.maxScore} б.
                        </span>
                      </div>
                      {existing ? (
                        existing.status === 'checked' ? (
                          <span className="delta-tag">Проверено: {existing.score}</span>
                        ) : (
                          <span className="track-pill">Отправлено на проверку</span>
                        )
                      ) : null}
                    </div>

                    <p style={{ color: 'var(--ink-muted)', fontSize: '15px' }}>{hw.description}</p>

                    {existing ? (
                      <div className="feedback-box is-ok">
                        <div><strong>Ваш ответ:</strong> {existing.answerText || 'Прикреплён файл'}</div>
                        {existing.comment && (
                          <div style={{ marginTop: '6px' }}><strong>Разбор Виктории:</strong> {existing.comment}</div>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <textarea
                          className="textarea"
                          placeholder="Введите ваше решение сюда..."
                          value={hwDrafts[hw.id] || ''}
                          onChange={(e) => setHwDrafts((p) => ({ ...p, [hw.id]: e.target.value }))}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                            <Upload size={14} />
                            {hwFiles[hw.id] ? hwFiles[hw.id].name : 'Прикрепить фото тетради / PDF'}
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              style={{ display: 'none' }}
                              onChange={(e) => setHwFiles((p) => ({ ...p, [hw.id]: e.target.files?.[0] || null }))}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={hwSendingId === hw.id}
                            className="btn btn-primary btn-sm"
                            onClick={() => submitHomework(hw)}
                          >
                            {hwSendingId === hw.id ? 'Отправляем...' : 'Сдать ДЗ на проверку'}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )
        )}

        {/* 5. Leaderboard */}
        {tab === 'rating' && (
          trackLeaderboard.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
              <h2 style={{ fontSize: '22px' }}>Рейтинг пробников пока пуст</h2>
              <p style={{ color: 'var(--ink-muted)', marginTop: '8px', maxWidth: '46ch', marginInline: 'auto' }}>
                Пройдите пробный экзамен — после проверки Викторией ваш балл автоматически появится в таблице.
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Место</th>
                    <th>Ученик</th>
                    <th>Пробник</th>
                    <th>Динамика</th>
                    {lockedTrack === 'OGE_9' && <th>Оценка</th>}
                    <th>Результат</th>
                  </tr>
                </thead>
                <tbody>
                  {trackLeaderboard.map((row, idx) => (
                    <tr key={row.id}>
                      <td>
                        <span className={`rank-badge ${idx === 0 ? 'is-top' : ''}`}>{idx + 1}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{row.name}</div>
                      </td>
                      <td>{row.mockName}</td>
                      <td>
                        <span className="delta-tag">
                          <TrendingUp size={13} />
                          {row.delta}
                        </span>
                      </td>
                      {lockedTrack === 'OGE_9' && (
                        <td>
                          <span className="track-pill">Оценка {row.grade || 5}</span>
                        </td>
                      )}
                      <td>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '18px' }}>{row.score}</strong>
                        <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}> / {row.maxScore}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* 6. Interactive Live Classes Calendar */}
        {tab === 'calls' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <div>
                <span className="track-pill">{currentCourse.callsPerWeek}</span>
                <h2 style={{ fontSize: '24px', marginTop: '8px' }}>Календарь живых занятий с Викторией</h2>
                <p style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>
                  Даты с розовыми точками — запланированные созвоны вашего курса. Нажмите на дату, чтобы увидеть время и ссылку.
                </p>
              </div>
              <a href="https://t.me/victoria_24m" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                <TelegramIcon size={15} />
                Чат с Викторией (@victoria_24m)
              </a>
            </div>

            <ScheduleCalendar events={trackSchedule} />
          </div>
        )}
      </div>

      {playingLesson && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lesson-player-title">
          <div className="modal-card modal-wide">
            <div className="modal-head">
              <div>
                <span className="track-pill">{getTrackLabel(playingLesson.track)}</span>
                <h3 id="lesson-player-title" style={{ fontSize: '21px', marginTop: '8px' }}>{playingLesson.title}</h3>
              </div>
              <button type="button" className="btn btn-outline btn-icon" onClick={() => setPlayingLesson(null)} aria-label="Закрыть">
                <X size={18} />
              </button>
            </div>
            <div className="video-stage">
              {playingLesson.videoType === 'file' && playingLesson.videoUrl ? (
                <video src={playingLesson.videoUrl} poster={playingLesson.thumbnail} controls autoPlay />
              ) : playingLesson.videoType === 'embed' && playingLesson.videoUrl ? (
                <iframe
                  src={toEmbedUrl(playingLesson.videoUrl)}
                  title={playingLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--ink-inverse)' }}>
                  Видеофайл ещё не прикреплён к этому уроку.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
