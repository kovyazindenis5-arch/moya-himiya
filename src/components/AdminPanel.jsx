import { useState } from 'react';
import {
  Users,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Trophy,
  FlaskConical,
  MessageSquareHeart,
  Database,
  Upload,
  Trash2,
  Plus,
  CheckCircle2,
  ArrowLeft,
  Film,
  ImagePlus,
  Paperclip,
  FileText,
  Calendar,
} from 'lucide-react';
import { EXAM_TASK_GROUPS, getTrackLabel, isSupabaseConfigured } from '../lib/supabase';
import { ScheduleCalendar } from './ScheduleCalendar';

export function AdminPanel({
  students,
  lessons,
  tasks,
  leaderboard,
  reviews,
  homeworkAssignments,
  homework,
  mockSubmissions,
  scheduleEvents = [],
  onBackToSite,
  onRefresh,
  onNotify,
}) {
  const [tab, setTab] = useState('subscriptions');

  // Grant subscription form
  const [subForm, setSubForm] = useState({
    email: '',
    name: '',
    courseTrack: 'EGE',
    days: '30',
  });

  // Schedule / Calendar event form
  const todayStr = new Date().toISOString().slice(0, 10);
  const [calForm, setCalForm] = useState({
    track: 'EGE',
    date: todayStr,
    time: '18:00',
    title: '',
    meetingUrl: '',
    notes: '',
  });

  // Auto-fill latest inactive student email if input is empty
  const firstPendingStudent = students.find((s) => s.subscription?.status !== 'active') || students[0];
  const activeEmailValue = subForm.email || firstPendingStudent?.email || '';
  const activeNameValue = subForm.email ? subForm.name : (subForm.name || firstPendingStudent?.name || '');

  // Video + Thumbnail upload form
  const [videoFile, setVideoFile] = useState(null);
  const [thumbFile, setThumbFile] = useState(null);
  const [thumbPreview, setThumbPreview] = useState('');
  const [lessonForm, setLessonForm] = useState({
    track: 'EGE',
    taskGroup: EXAM_TASK_GROUPS.EGE[0],
    module: EXAM_TASK_GROUPS.EGE[0],
    title: '',
    description: '',
    duration: '45 мин',
    videoUrl: '',
    homeworkTitle: '',
  });
  const [uploading, setUploading] = useState(false);

  // Create Homework Assignment form
  const [hwCreateForm, setHwCreateForm] = useState({
    track: 'EGE',
    title: '',
    description: '',
    deadline: 'До воскресенья, 21:00',
    maxScore: '10',
  });

  // Inline grading inputs
  const [hwGradeInputs, setHwGradeInputs] = useState({});
  const [mockGradeInputs, setMockGradeInputs] = useState({});
  const [openCriteriaId, setOpenCriteriaId] = useState(null);

  // Task form
  const [taskForm, setTaskForm] = useState({
    track: 'EGE',
    examNumber: 'Задание №2 ЕГЭ',
    topic: 'Периодический закон',
    question: '',
    optionsText: 'Si, P, S, Cl, Ar',
    correctText: '1, 2',
    explanation: '',
  });

  async function handleAddScheduleEvent(e) {
    e.preventDefault();
    const res = await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(calForm),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Не удалось добавить занятие');
      return;
    }
    setCalForm({ ...calForm, title: '', notes: '' });
    await onRefresh();
    onNotify(`Занятие «${data.event.title}» отмечено в календаре на ${data.event.date}`);
  }

  async function handleDeleteScheduleEvent(id) {
    await fetch(`/api/schedule/${id}`, { method: 'DELETE' });
    await onRefresh();
    onNotify('Занятие удалено из календаря');
  }

  function handleThumbSelect(file) {
    setThumbFile(file || null);
    setThumbPreview(file ? URL.createObjectURL(file) : '');
  }

  async function handleGrantSubscription(e) {
    e.preventDefault();
    const res = await fetch('/api/users/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...subForm,
        email: activeEmailValue,
        name: activeNameValue,
        status: 'active',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Ошибка выдачи подписки');
      return;
    }
    setSubForm({ ...subForm, email: '', name: '' });
    await onRefresh();
    onNotify(`Подписка «${getTrackLabel(data.user.subscription.courseTrack)}» выдана для ${data.user.email}`);
  }

  async function toggleStudentSub(student, courseTrack, status) {
    const res = await fetch('/api/users/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: student.email,
        name: student.name,
        courseTrack,
        status,
        days: 30,
      }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify(status === 'active' ? `Подписка активирована (${student.email})` : `Подписка отозвана (${student.email})`);
    }
  }

  async function deleteStudent(student) {
    if (!window.confirm(`Удалить ученика «${student.name}» (${student.email}) из всех таблиц, рейтинга, пробников и ДЗ?`)) {
      return;
    }
    const res = await fetch(`/api/users/${student.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (subForm.email === student.email) {
        setSubForm((p) => ({ ...p, email: '', name: '' }));
      }
      await onRefresh();
      onNotify(`Ученик «${student.name}» удалён из всех таблиц`);
    } else {
      onNotify('Не удалось удалить ученика');
    }
  }

  async function handleLessonUpload(e) {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      Object.entries(lessonForm).forEach(([k, v]) => fd.append(k, v));
      if (videoFile) fd.append('video', videoFile);
      if (thumbFile) fd.append('thumbnail', thumbFile);

      const res = await fetch('/api/lessons', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка загрузки урока');

      setLessonForm({ ...lessonForm, title: '', description: '', videoUrl: '', homeworkTitle: '' });
      setVideoFile(null);
      setThumbFile(null);
      setThumbPreview('');
      await onRefresh();
      onNotify(`Урок «${data.lesson.title}» опубликован`);
    } catch (err) {
      onNotify(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function deleteLesson(id) {
    await fetch(`/api/lessons/${id}`, { method: 'DELETE' });
    await onRefresh();
    onNotify('Урок удалён');
  }

  async function handleCreateHomework(e) {
    e.preventDefault();
    const res = await fetch('/api/homework-assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hwCreateForm),
    });
    if (res.ok) {
      setHwCreateForm({ ...hwCreateForm, title: '', description: '' });
      await onRefresh();
      onNotify('Домашнее задание добавлено на курс');
    }
  }

  async function gradeHomework(hw) {
    const inp = hwGradeInputs[hw.id] || {};
    await fetch(`/api/homework/${hw.id}/grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        score: inp.score || '10 / 10',
        comment: inp.comment || 'Отличная работа! Проверено Викторией.',
      }),
    });
    await onRefresh();
    onNotify('ДЗ проверено, оценка отправлена ученику');
  }

  async function gradeMock(mock) {
    const inp = mockGradeInputs[mock.id] || {};
    const defaultScore = mock.track === 'OGE_9' ? 34 : 86;
    await fetch(`/api/mocks/${mock.id}/grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        finalScore: inp.finalScore ?? defaultScore,
        teacherComment: inp.comment || 'Пробник проверен, результат добавлен в рейтинг!',
      }),
    });
    await onRefresh();
    onNotify('Пробник проверен и добавлен в рейтинг учеников');
  }

  async function handleAddTask(e) {
    e.preventDefault();
    const options = taskForm.optionsText.split(',').map((s) => s.trim()).filter(Boolean);
    const correctIndices = taskForm.correctText
      .split(',')
      .map((s) => Number(s.trim()) - 1)
      .filter((n) => !Number.isNaN(n) && n >= 0 && n < options.length);

    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        track: taskForm.track,
        examNumber: taskForm.examNumber,
        topic: taskForm.topic,
        question: taskForm.question,
        options,
        correctIndices: correctIndices.length ? correctIndices : [0],
        explanation: taskForm.explanation,
      }),
    });
    if (res.ok) {
      setTaskForm({ ...taskForm, question: '', explanation: '' });
      await onRefresh();
      onNotify('Задание добавлено в банк');
    }
  }

  async function deleteTask(id) {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    await onRefresh();
    onNotify('Задание удалено');
  }

  async function approveReview(id) {
    await fetch(`/api/reviews/${id}/approve`, { method: 'POST' });
    await onRefresh();
    onNotify('Отзыв одобрен и опубликован на главной странице');
  }

  async function deleteReview(id) {
    await fetch(`/api/reviews/${id}`, { method: 'DELETE' });
    await onRefresh();
    onNotify('Отзыв удалён');
  }

  const navItems = [
    { id: 'subscriptions', label: 'Ученики и подписки', icon: Users },
    { id: 'calendar', label: 'Календарь занятий', icon: Calendar },
    { id: 'mocks', label: 'Проверка пробников', icon: FileCheck2 },
    { id: 'homework', label: 'Проверка ДЗ', icon: ClipboardCheck },
    { id: 'lessons', label: 'Уроки и видео', icon: BookOpen },
    { id: 'tasks', label: 'Банк заданий', icon: FlaskConical },
    { id: 'rating', label: 'Рейтинг', icon: Trophy },
    { id: 'reviews', label: 'Отзывы', icon: MessageSquareHeart },
    { id: 'supabase', label: 'База и Supabase', icon: Database },
  ];

  const activeSubsCount = students.filter((s) => s.subscription?.status === 'active').length;

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar" aria-label="Меню админ-панели">
        <div className="sidebar-course-box">
          <div className="sidebar-course-label">Преподаватель</div>
          <div className="sidebar-course-name">Виктория Юрьевна</div>
        </div>

        <button type="button" className="sidebar-btn" onClick={onBackToSite}>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '30px' }}>Админ-панель · МОЯ ХИМИЯ</h1>
            <p style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>
              Выдача подписок на конкретный курс, проверка пробников и ДЗ, загрузка видео и превью
            </p>
          </div>
          <span className="track-pill">
            {isSupabaseConfigured ? 'Supabase подключён' : 'Локальная БД'}
          </span>
        </div>

        <div className="kpi-grid">
          <div className="kpi-box">
            <div className="kpi-label">Активных подписок</div>
            <div className="kpi-value">{activeSubsCount} / {students.length}</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">Пробников на проверке</div>
            <div className="kpi-value">{mockSubmissions.filter((m) => m.status === 'pending').length}</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">ДЗ на проверке</div>
            <div className="kpi-value">{homework.filter((h) => h.status === 'pending').length}</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">Заданий в базе</div>
            <div className="kpi-value">{tasks.length}</div>
          </div>
        </div>

        {/* 1. Subscriptions Management */}
        {tab === 'subscriptions' && (
          <>
            <form className="panel-card" onSubmit={handleGrantSubscription}>
              <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Выдать подписку ученику на конкретный курс</h2>
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="sub-student-select">Выберите ученика из списка зарегистрированных</label>
                  {students.length > 0 ? (
                    <select
                      id="sub-student-select"
                      className="select"
                      value={activeEmailValue}
                      onChange={(e) => {
                        const val = e.target.value;
                        const found = students.find((s) => s.email === val);
                        setSubForm({ ...subForm, email: val, name: found?.name || '' });
                      }}
                      required
                    >
                      {students.map((st) => (
                        <option key={st.id} value={st.email}>
                          {st.name} — {st.email} ({st.subscription?.status === 'active' ? `Активна: ${getTrackLabel(st.subscription.courseTrack)}` : 'Не активна'})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--ink-muted)', fontSize: '14px' }}>
                      Пока нет зарегистрированных учеников — как только кто-то создаст аккаунт, он сразу появится в этом списке.
                    </div>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="sub-track">Курс доступа</label>
                  <select
                    id="sub-track"
                    className="select"
                    value={subForm.courseTrack}
                    onChange={(e) => setSubForm({ ...subForm, courseTrack: e.target.value })}
                  >
                    <option value="EGE">10–11 класс · ЕГЭ 2027</option>
                    <option value="OGE_9">9 класс · ОГЭ 2027</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="sub-days">Срок подписки</label>
                  <select
                    id="sub-days"
                    className="select"
                    value={subForm.days}
                    onChange={(e) => setSubForm({ ...subForm, days: e.target.value })}
                  >
                    <option value="30">30 дней (1 месяц)</option>
                    <option value="90">90 дней (3 месяца)</option>
                    <option value="180">180 дней (полгода)</option>
                    <option value="365">Весь учебный год</option>
                  </select>
                </div>
              </div>
              <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <CheckCircle2 size={15} />
                  Активировать подписку
                </button>
              </div>
            </form>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', marginBottom: '14px' }}>Зарегистрированные ученики ({students.length})</h2>
              {students.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>
                  Пока никто не зарегистрировался. Как только ученик создаст аккаунт по почте, он появится здесь — или выдайте доступ заранее по email выше.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ученик</th>
                        <th>Статус подписки</th>
                        <th>Курс</th>
                        <th>Быстрое управление</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((st) => {
                        const active = st.subscription?.status === 'active';
                        return (
                          <tr key={st.id}>
                            <td
                              style={{ cursor: 'pointer' }}
                              title="Нажмите, чтобы подставить почту в форму выше"
                              onClick={() => setSubForm({ ...subForm, email: st.email, name: st.name })}
                            >
                              <div style={{ fontWeight: 700 }}>{st.name}</div>
                              <div style={{ fontSize: '13px', color: 'var(--accent)' }}>{st.email}</div>
                            </td>
                            <td>
                              {active ? (
                                <span className="delta-tag">Активна до {st.subscription.expiresAt}</span>
                              ) : (
                                <span className="track-pill is-dark">Не активна</span>
                              )}
                            </td>
                            <td>
                              {active ? (
                                <span className="track-pill">{getTrackLabel(st.subscription.courseTrack)}</span>
                              ) : (
                                <span style={{ color: 'var(--ink-muted)', fontSize: '13px' }}>Не назначен</span>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => toggleStudentSub(st, 'EGE', 'active')}
                                >
                                  ЕГЭ (10–11)
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => toggleStudentSub(st, 'OGE_9', 'active')}
                                >
                                  ОГЭ (9 кл)
                                </button>
                                {active && (
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => toggleStudentSub(st, null, 'inactive')}
                                  >
                                    Отозвать
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{ color: 'var(--err)', borderColor: 'var(--err-border)' }}
                                  onClick={() => deleteStudent(st)}
                                  title="Удалить ученика из всех таблиц"
                                >
                                  <Trash2 size={14} />
                                  Удалить
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* 1.5 Live Classes Calendar Management */}
        {tab === 'calendar' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <form className="panel-card" onSubmit={handleAddScheduleEvent}>
              <h2 style={{ fontSize: '20px', marginBottom: '14px' }}>Отметить новое занятие в календаре</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Курс</label>
                  <select
                    className="select"
                    value={calForm.track}
                    onChange={(e) => setCalForm({ ...calForm, track: e.target.value })}
                  >
                    <option value="EGE">10–11 класс · ЕГЭ</option>
                    <option value="OGE_9">9 класс · ОГЭ</option>
                    <option value="ALL">Общий созвон (все курсы)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Дата проведения (можно кликнуть на календаре ниже)</label>
                  <input
                    type="date"
                    className="input"
                    value={calForm.date}
                    onChange={(e) => setCalForm({ ...calForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Время начала (МСК)</label>
                  <input
                    type="time"
                    className="input"
                    value={calForm.time}
                    onChange={(e) => setCalForm({ ...calForm, time: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Ссылка на Zoom / Telegram-созвон</label>
                  <input
                    className="input"
                    placeholder="https://t.me/victoria_24m или ссылка Zoom"
                    value={calForm.meetingUrl}
                    onChange={(e) => setCalForm({ ...calForm, meetingUrl: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Тема занятия</label>
                  <input
                    className="input"
                    placeholder="Например: Разбор заданий №32 (органические цепочки) и практика"
                    value={calForm.title}
                    onChange={(e) => setCalForm({ ...calForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="field full">
                  <label>Комментарий (необязательно)</label>
                  <input
                    className="input"
                    placeholder="Что подготовить к уроку: тетрадь, таблицу растворимости..."
                    value={calForm.notes}
                    onChange={(e) => setCalForm({ ...calForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={15} />
                  Добавить занятие в календарь
                </button>
              </div>
            </form>

            <ScheduleCalendar
              events={scheduleEvents}
              isAdmin
              selectedDate={calForm.date}
              onSelectDate={(d) => setCalForm((p) => ({ ...p, date: d }))}
              onDeleteEvent={handleDeleteScheduleEvent}
            />
          </div>
        )}

        {/* 2. Mock Exams Grading */}
        {tab === 'mocks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '20px' }}>Загруженные пробники на платформе (9 вариантов)</h2>
                  <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                    ОГЭ 9 класс: 4 варианта СтатГрад с автопроверкой Части 1 и критериями · ЕГЭ 10–11 класс: Варианты 2, 4, 6, 12 (автопроверка) + Химфак
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <a href="/mocks/oge-statgrad-v1-2.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ОГЭ В1–2 (КИМ)
                </a>
                <a href="/mocks/oge-statgrad-kriterii-v1-2.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ОГЭ В1–2 (Критерии)
                </a>
                <a href="/mocks/oge-statgrad-v3-4.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ОГЭ В3–4 (КИМ)
                </a>
                <a href="/mocks/oge-statgrad-kriterii-v3-4.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ОГЭ В3–4 (Критерии)
                </a>
                <a href="/mocks/ege-var-2.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ЕГЭ В2
                </a>
                <a href="/mocks/ege-var-4.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ЕГЭ В4
                </a>
                <a href="/mocks/ege-var-6.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ЕГЭ В6
                </a>
                <a href="/mocks/ege-var-12.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ЕГЭ В12
                </a>
                <a href="/mocks/ege-himfak-v1.pdf" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <FileText size={14} /> ЕГЭ Химфак
                </a>
              </div>
            </div>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', marginBottom: '14px' }}>Проверка сданных пробников ({mockSubmissions.length})</h2>
              {mockSubmissions.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>Сданных пробников пока нет.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {mockSubmissions.map((m) => (
                    <div key={m.id} style={{ padding: '18px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                        <div>
                          <strong>{m.studentName}</strong> ({m.studentEmail}) · <span className="track-pill">{getTrackLabel(m.track)}</span>
                          <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                            {m.mockTitle} · Часть 1 (авто): <strong>{m.part1Primary ?? m.part1Correct}/{m.part1MaxPrimary ?? m.part1Total} перв. б.</strong> ({m.part1Correct}/{m.part1Total} верных) · Сдан {m.submittedAt}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          {m.attachmentUrl && (
                            <a href={m.attachmentUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                              <Paperclip size={13} /> Фото/PDF ученика
                            </a>
                          )}
                          {m.criteriaPdfUrl && (
                            <a href={m.criteriaPdfUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                              <FileText size={13} /> Критерии PDF
                            </a>
                          )}
                          {Array.isArray(m.part2Criteria) && m.part2Criteria.length > 0 && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setOpenCriteriaId(openCriteriaId === m.id ? null : m.id)}
                            >
                              {openCriteriaId === m.id ? 'Скрыть эталон' : 'Эталон Части 2'}
                            </button>
                          )}
                          {m.status === 'checked' && (
                            <span className="delta-tag">Выставлено: {m.finalScore}</span>
                          )}
                        </div>
                      </div>

                      <div style={{ padding: '12px', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-sm)', fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                        <strong>Ответы ученика (Часть 2):</strong>{'\n'}{m.part2Answer || 'Ученик не вписал текст — проверьте прикреплённые файлы или Часть 1.'}
                        {m.part2Files && Object.keys(m.part2Files).length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                            {Object.entries(m.part2Files).map(([taskNum, fileObj]) => (
                              <a
                                key={taskNum}
                                href={fileObj.url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline btn-sm"
                                style={{ backgroundColor: 'var(--bg)' }}
                              >
                                <Paperclip size={13} />
                                Файл к №{taskNum} ({fileObj.name})
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      {openCriteriaId === m.id && Array.isArray(m.part2Criteria) && (
                        <div style={{ padding: '14px', backgroundColor: 'var(--surface-rose)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <strong style={{ color: 'var(--accent)' }}>Эталоны и критерии оценивания Части 2:</strong>
                          {m.part2Criteria.map((c) => (
                            <div key={c.num}>
                              <strong>{c.title} (до {c.maxPoints} б.):</strong> {c.criteria}
                            </div>
                          ))}
                        </div>
                      )}

                      {m.status !== 'checked' && (
                        <div className="form-grid">
                          <div className="field">
                            <label>Итоговый балл ({m.track === 'OGE_9' ? 'из 38' : 'из 100'})</label>
                            <input
                              type="number"
                              className="input"
                              placeholder={m.track === 'OGE_9' ? String(m.part1Primary ?? 34) : String(m.estimatedTestScore ?? 86)}
                              value={mockGradeInputs[m.id]?.finalScore ?? ''}
                              onChange={(e) =>
                                setMockGradeInputs((p) => ({
                                  ...p,
                                  [m.id]: { ...p[m.id], finalScore: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Комментарий ученику</label>
                            <input
                              className="input"
                              placeholder="Отлично! Обрати внимание на оформление..."
                              value={mockGradeInputs[m.id]?.comment ?? ''}
                              onChange={(e) =>
                                setMockGradeInputs((p) => ({
                                  ...p,
                                  [m.id]: { ...p[m.id], comment: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div className="field full" style={{ alignItems: 'flex-end' }}>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => gradeMock(m)}>
                              Выставить балл и добавить в рейтинг
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. Homework Create + Grade */}
        {tab === 'homework' && (
          <>
            <form className="panel-card" onSubmit={handleCreateHomework}>
              <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Создать домашнее задание на курс</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Курс</label>
                  <select
                    className="select"
                    value={hwCreateForm.track}
                    onChange={(e) => setHwCreateForm({ ...hwCreateForm, track: e.target.value })}
                  >
                    <option value="EGE">10–11 класс · ЕГЭ</option>
                    <option value="OGE_9">9 класс · ОГЭ</option>
                  </select>
                </div>
                <div className="field">
                  <label>Дедлайн</label>
                  <input
                    className="input"
                    value={hwCreateForm.deadline}
                    onChange={(e) => setHwCreateForm({ ...hwCreateForm, deadline: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Название ДЗ</label>
                  <input
                    className="input"
                    placeholder="Например: ДЗ №2 · Гидролиз и электролиз"
                    value={hwCreateForm.title}
                    onChange={(e) => setHwCreateForm({ ...hwCreateForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="field full">
                  <label>Условие домашнего задания</label>
                  <textarea
                    className="textarea"
                    placeholder="Что нужно решить и прикрепить..."
                    value={hwCreateForm.description}
                    onChange={(e) => setHwCreateForm({ ...hwCreateForm, description: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={15} />
                  Опубликовать ДЗ
                </button>
              </div>
            </form>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', marginBottom: '14px' }}>Сданные работы учеников ({homework.length})</h2>
              {homework.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>Пока нет сданных домашних заданий.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {homework.map((hw) => (
                    <div key={hw.id} style={{ padding: '18px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <strong>{hw.studentName}</strong> · <span className="track-pill">{getTrackLabel(hw.track)}</span>
                          <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                            {hw.lessonTitle} · Сдано {hw.submittedAt}
                          </div>
                        </div>
                        {hw.status === 'checked' && <span className="delta-tag">{hw.score}</span>}
                      </div>

                      <div style={{ padding: '12px', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-sm)', fontSize: '14px' }}>
                        {hw.answerText || 'Ответ в прикреплённом файле'}
                        {hw.attachmentUrl && (
                          <div style={{ marginTop: '8px' }}>
                            <a href={hw.attachmentUrl} target="_blank" rel="noreferrer" className="screen-link">
                              <Paperclip size={14} />
                              Открыть прикреплённый файл / фото
                            </a>
                          </div>
                        )}
                      </div>

                      {hw.status !== 'checked' && (
                        <div className="form-grid">
                          <div className="field">
                            <label>Оценка / Балл</label>
                            <input
                              className="input"
                              placeholder="10 / 10"
                              value={hwGradeInputs[hw.id]?.score ?? ''}
                              onChange={(e) =>
                                setHwGradeInputs((p) => ({ ...p, [hw.id]: { ...p[hw.id], score: e.target.value } }))
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Разбор и комментарий</label>
                            <input
                              className="input"
                              placeholder="Всё верно, молодец!"
                              value={hwGradeInputs[hw.id]?.comment ?? ''}
                              onChange={(e) =>
                                setHwGradeInputs((p) => ({ ...p, [hw.id]: { ...p[hw.id], comment: e.target.value } }))
                              }
                            />
                          </div>
                          <div className="field full" style={{ alignItems: 'flex-end' }}>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => gradeHomework(hw)}>
                              <CheckCircle2 size={14} />
                              Отправить проверку ученику
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* 4. Video Lessons + Thumbnail Upload */}
        {tab === 'lessons' && (
          <>
            <form className="panel-card" onSubmit={handleLessonUpload}>
              <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Загрузить видеоурок и превью</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Курс</label>
                  <select
                    className="select"
                    value={lessonForm.track}
                    onChange={(e) => {
                      const nextTrack = e.target.value;
                      const firstGrp = (EXAM_TASK_GROUPS[nextTrack] || EXAM_TASK_GROUPS.EGE)[0];
                      setLessonForm({ ...lessonForm, track: nextTrack, taskGroup: firstGrp, module: firstGrp });
                    }}
                  >
                    <option value="EGE">10–11 класс · ЕГЭ 2027</option>
                    <option value="OGE_9">9 класс · ОГЭ 2027</option>
                  </select>
                </div>
                <div className="field">
                  <label>Блок / Номера заданий экзамена</label>
                  <select
                    className="select"
                    value={lessonForm.taskGroup}
                    onChange={(e) => setLessonForm({ ...lessonForm, taskGroup: e.target.value, module: e.target.value })}
                  >
                    {(EXAM_TASK_GROUPS[lessonForm.track] || EXAM_TASK_GROUPS.EGE).map((grp) => (
                      <option key={grp} value={grp}>{grp}</option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label>Название видеоурока</label>
                  <input
                    className="input"
                    placeholder="Например: Строение атома и электронные конфигурации"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="field full">
                  <label>Описание</label>
                  <textarea
                    className="textarea"
                    value={lessonForm.description}
                    onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <div className="upload-grid">
                    <label htmlFor="les-video-file" className="dropzone-label">
                      <Film size={24} color="var(--accent)" />
                      <strong>{videoFile ? videoFile.name : 'Загрузить видеофайл'}</strong>
                      <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>MP4, WebM, MOV</span>
                      <input
                        id="les-video-file"
                        type="file"
                        accept="video/*"
                        style={{ display: 'none' }}
                        onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <label htmlFor="les-thumb-file" className="dropzone-label">
                      {thumbPreview ? (
                        <img src={thumbPreview} alt="Превью" className="thumb-preview-img" />
                      ) : (
                        <>
                          <ImagePlus size={24} color="var(--accent)" />
                          <strong>Загрузить превью ролика</strong>
                          <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>Обложка 16:9 (JPG, PNG, WebP)</span>
                        </>
                      )}
                      <input
                        id="les-thumb-file"
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleThumbSelect(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
                <div className="field full">
                  <label>Или ссылка на видео (VK Видео / YouTube)</label>
                  <input
                    className="input"
                    placeholder="https://vkvideo.ru/... или https://www.youtube.com/watch?v=..."
                    value={lessonForm.videoUrl}
                    onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={uploading} className="btn btn-primary btn-sm">
                  <Upload size={15} />
                  {uploading ? 'Загружаем...' : 'Опубликовать урок'}
                </button>
              </div>
            </form>

            {lessons.length > 0 && (
              <div className="panel-card">
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Превью</th>
                        <th>Класс</th>
                        <th>Урок</th>
                        <th>Действие</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lessons.map((l) => (
                        <tr key={l.id}>
                          <td>
                            <img src={l.thumbnail} alt={l.title} style={{ width: '76px', height: '44px', objectFit: 'cover', borderRadius: '6px' }} />
                          </td>
                          <td><span className="track-pill">{getTrackLabel(l.track)}</span></td>
                          <td style={{ fontWeight: 700 }}>{l.title}</td>
                          <td>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => deleteLesson(l.id)}>
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* 5. Task Bank */}
        {tab === 'tasks' && (
          <>
            <form className="panel-card" onSubmit={handleAddTask}>
              <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Добавить задание в банк ЕГЭ / ОГЭ</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Класс</label>
                  <select className="select" value={taskForm.track} onChange={(e) => setTaskForm({ ...taskForm, track: e.target.value })}>
                    <option value="EGE">10–11 класс · ЕГЭ</option>
                    <option value="OGE_9">9 класс · ОГЭ</option>
                  </select>
                </div>
                <div className="field">
                  <label>Тема</label>
                  <input className="input" value={taskForm.topic} onChange={(e) => setTaskForm({ ...taskForm, topic: e.target.value })} />
                </div>
                <div className="field full">
                  <label>Условие задания</label>
                  <textarea className="textarea" value={taskForm.question} onChange={(e) => setTaskForm({ ...taskForm, question: e.target.value })} required />
                </div>
                <div className="field">
                  <label>Варианты (через запятую)</label>
                  <input className="input" value={taskForm.optionsText} onChange={(e) => setTaskForm({ ...taskForm, optionsText: e.target.value })} required />
                </div>
                <div className="field">
                  <label>Номера верных (с 1, через запятую)</label>
                  <input className="input" value={taskForm.correctText} onChange={(e) => setTaskForm({ ...taskForm, correctText: e.target.value })} required />
                </div>
                <div className="field full">
                  <label>Разбор ответа</label>
                  <textarea className="textarea" value={taskForm.explanation} onChange={(e) => setTaskForm({ ...taskForm, explanation: e.target.value })} />
                </div>
              </div>
              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={15} />
                  Добавить в банк
                </button>
              </div>
            </form>

            <div className="panel-card">
              <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>Заданий в банке: {tasks.length}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {tasks.map((t) => (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <span className="track-pill">{getTrackLabel(t.track)}</span>{' '}
                      <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>{t.topic}</span>
                      <div style={{ fontWeight: 600, marginTop: '4px' }}>{t.question}</div>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => deleteTask(t.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* 6. Rating */}
        {tab === 'rating' && (
          <div className="panel-card">
            <h2 style={{ fontSize: '20px', marginBottom: '14px' }}>Рейтинг по проверенным пробникам ({leaderboard.length})</h2>
            {leaderboard.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>После проверки пробников баллы учеников появятся здесь автоматически.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ученик</th>
                      <th>Класс</th>
                      <th>Пробник</th>
                      <th>Балл</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 700 }}>{r.name}</td>
                        <td><span className="track-pill">{getTrackLabel(r.track)}</span></td>
                        <td>{r.mockName}</td>
                        <td style={{ fontWeight: 700 }}>{r.score} / {r.maxScore}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 7. Reviews Moderation */}
        {tab === 'reviews' && (
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '20px' }}>Модерация отзывов ({reviews.length})</h2>
              <span className="track-pill">
                На модерации: {reviews.filter((r) => r.status === 'pending').length}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reviews.map((r) => {
                const isPending = r.status === 'pending';
                return (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '16px',
                      flexWrap: 'wrap',
                      padding: '14px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1px solid ${isPending ? 'var(--accent)' : 'var(--border)'}`,
                      backgroundColor: isPending ? 'var(--surface-rose)' : 'var(--bg)',
                    }}
                  >
                    <div style={{ flex: '1 1 260px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong>{r.author}</strong>
                        <span style={{ color: 'var(--ink-muted)', fontSize: '13px' }}>{r.role}</span>
                        {isPending ? (
                          <span className="track-pill">На модерации</span>
                        ) : (
                          <span className="delta-tag">Опубликован</span>
                        )}
                      </div>
                      <p style={{ fontSize: '14px', color: 'var(--ink)', marginTop: '6px', lineHeight: 1.5 }}>{r.text}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {isPending && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => approveReview(r.id)}>
                          <CheckCircle2 size={14} />
                          Одобрить
                        </button>
                      )}
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => deleteReview(r.id)} aria-label="Удалить отзыв">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 8. Supabase */}
        {tab === 'supabase' && (
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ fontSize: '20px' }}>База данных и Supabase</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              Статус: <strong>{isSupabaseConfigured ? 'Подключено к Supabase Auth' : 'Локальная БД'}</strong>
            </p>
            <p style={{ color: 'var(--ink-muted)', fontSize: '14px' }}>
              Все ученики, которые регистрируются через Supabase Auth, автоматически синхронизируются во вкладке «Ученики и подписки», где вы выдаёте доступ к конкретному курсу (11, 10 или 9 класс).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
