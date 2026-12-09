import { useEffect, useState } from 'react';
import { Check, LogOut, Menu, ShieldCheck, X, BookOpen, Moon, Sun, Snowflake } from 'lucide-react';
import { TelegramIcon } from './components/BrandIcons';
import { BenzeneBackdrop } from './components/ChemDecor';
import { SnowfallOverlay, useReveal } from './components/WinterAtmosphere';
import { AuthModal } from './components/AuthModal';
import { ReviewsSection } from './components/ReviewsSection';
import { StudentCabinet } from './components/StudentCabinet';
import { AdminPanel } from './components/AdminPanel';
import { COURSE_TRACKS, supabase, isSupabaseConfigured } from './lib/supabase';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('moya_himiya_user_v2');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem('moya_himiya_user_v2');
      if (!saved) return 'landing';
      const parsed = JSON.parse(saved);
      return parsed.role === 'admin' ? 'admin' : 'cabinet';
    } catch {
      return 'landing';
    }
  });

  const [authOpen, setAuthOpen] = useState(() => window.location.pathname === '/login');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('moya_himiya_theme') || 'light');
  const [snowEnabled, setSnowEnabled] = useState(() => localStorage.getItem('moya_himiya_snow') !== 'off');

  const [coursesRef, coursesVisible] = useReveal(0.12, view);
  const [howRef, howVisible] = useReveal(0.14, view);
  const [formatRef, formatVisible] = useReveal(0.14, view);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('moya_himiya_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('moya_himiya_snow', snowEnabled ? 'on' : 'off');
  }, [snowEnabled]);

  const [students, setStudents] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [homeworkAssignments, setHomeworkAssignments] = useState([]);
  const [homework, setHomework] = useState([]);
  const [mockSubmissions, setMockSubmissions] = useState([]);
  const [scheduleEvents, setScheduleEvents] = useState([]);
  const [activeStep, setActiveStep] = useState(0);

  function notify(msg) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3400);
  }

  async function syncStudentRecord(baseUser) {
    if (!baseUser?.email) return baseUser;
    try {
      const res = await fetch('/api/users/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: baseUser.email, name: baseUser.name }),
      });
      if (res.ok) {
        const data = await res.json();
        const merged = { ...baseUser, ...data.user };
        setUser(merged);
        localStorage.setItem('moya_himiya_user_v2', JSON.stringify(merged));
        return merged;
      }
    } catch {
      // ignore
    }
    return baseUser;
  }

  async function fetchAll() {
    try {
      const [usrRes, lesRes, taskRes, lbRes, revRes, hwaRes, hwRes, mockRes, schRes] = await Promise.all([
        fetch('/api/users').then((r) => r.json()),
        fetch('/api/lessons').then((r) => r.json()),
        fetch('/api/tasks').then((r) => r.json()),
        fetch('/api/leaderboard').then((r) => r.json()),
        fetch('/api/reviews?all=1').then((r) => r.json()),
        fetch('/api/homework-assignments').then((r) => r.json()),
        fetch('/api/homework').then((r) => r.json()),
        fetch('/api/mocks').then((r) => r.json()),
        fetch('/api/schedule').then((r) => r.json()),
      ]);
      setStudents(usrRes.users || []);
      setLessons(lesRes.lessons || []);
      setTasks(taskRes.tasks || []);
      setLeaderboard(lbRes.leaderboard || []);
      setReviews(revRes.reviews || []);
      setHomeworkAssignments(hwaRes.assignments || []);
      setHomework(hwRes.homework || []);
      setMockSubmissions(mockRes.mocks || []);
      setScheduleEvents(schRes.events || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchAll();
    if (user?.email && user.role !== 'admin') {
      syncStudentRecord(user);
    }
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(async ({ data }) => {
        const sbUser = data?.session?.user;
        if (sbUser) {
          const meta = sbUser.user_metadata || {};
          await syncStudentRecord({
            id: sbUser.id,
            name: meta.name || sbUser.email?.split('@')[0] || 'Ученик',
            email: sbUser.email || '',
            handle: sbUser.email || '',
            provider: 'email',
            role: sbUser.email === 'admin@moya-himiya.ru' ? 'admin' : 'student',
          });
        }
      });
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (view === 'cabinet' && user?.email && user.role !== 'admin') {
      syncStudentRecord(user);
    }
  }, [view]);

  async function handleLogin(loggedInUser) {
    const synced = await syncStudentRecord(loggedInUser);
    await fetchAll();
    notify(`Добро пожаловать, ${synced.name}!`);
    setView(synced.role === 'admin' ? 'admin' : 'cabinet');
  }

  async function handleLogout() {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // ignore
      }
    }
    setUser(null);
    localStorage.removeItem('moya_himiya_user_v2');
    setView('landing');
    notify('Вы вышли из аккаунта');
  }

  function openUnifiedLogin() {
    if (user) {
      setView(user.role === 'admin' ? 'admin' : 'cabinet');
      return;
    }
    setAuthOpen(true);
  }

  return (
    <>
      <SnowfallOverlay enabled={snowEnabled} />
      <header className="site-header">
        <div className="wrap nav-bar">
          <a
            href="#top"
            className="brand-link"
            onClick={(e) => {
              if (view !== 'landing') {
                e.preventDefault();
                setView('landing');
              }
            }}
          >
            <span className="brand-dot" aria-hidden="true" />
            <span>МОЯ ХИМИЯ</span>
          </a>

          {view === 'landing' && (
            <nav className="nav-links" aria-label="Главное меню">
              <a className="nav-link" href="#courses">Курсы ЕГЭ / ОГЭ</a>
              <a className="nav-link" href="#format">Как проходят созвоны</a>
              <a className="nav-link" href="#reviews">Отзывы</a>
            </nav>
          )}

          <div className="nav-actions">
            <button
              type="button"
              className={`btn btn-outline btn-icon ${snowEnabled ? 'is-snow-on' : ''}`}
              style={snowEnabled ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined}
              onClick={() => setSnowEnabled((s) => !s)}
              aria-label={snowEnabled ? 'Выключить снег' : 'Включить зимний снег'}
              title={snowEnabled ? 'Зимний снег включён' : 'Включить снег'}
            >
              <Snowflake size={16} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-icon"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {user ? (
              <>
                {user.role === 'admin' ? (
                  <button
                    type="button"
                    className={`btn btn-sm ${view === 'admin' ? 'btn-dark' : 'btn-ghost'}`}
                    onClick={() => setView(view === 'admin' ? 'landing' : 'admin')}
                  >
                    <ShieldCheck size={15} />
                    {view === 'admin' ? 'На главную' : 'Админка'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`btn btn-sm ${view === 'cabinet' ? 'btn-dark' : 'btn-primary'}`}
                    onClick={() => setView(view === 'cabinet' ? 'landing' : 'cabinet')}
                  >
                    <BookOpen size={15} />
                    {view === 'cabinet' ? 'На главную' : 'Мой курс'}
                  </button>
                )}
                <span className="nav-user-name" style={{ fontSize: '14px', fontWeight: 600 }}>{user.name}</span>
                <button
                  type="button"
                  className="btn btn-outline btn-icon"
                  onClick={handleLogout}
                  aria-label="Выйти"
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setAuthOpen(true)}>
                  Войти
                </button>
                <a href="https://t.me/victoria_24m" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                  <TelegramIcon size={15} />
                  Telegram
                </a>
              </>
            )}

            {view === 'landing' && (
              <button
                type="button"
                className="btn btn-outline btn-icon mobile-menu-btn"
                onClick={() => setMobileMenu((v) => !v)}
                aria-label="Меню"
              >
                {mobileMenu ? <X size={18} /> : <Menu size={18} />}
              </button>
            )}
          </div>
        </div>
      </header>

      {mobileMenu && view === 'landing' && (
        <div style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg)', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <a className="nav-link" href="#courses" onClick={() => setMobileMenu(false)}>Курсы ЕГЭ / ОГЭ</a>
          <a className="nav-link" href="#format" onClick={() => setMobileMenu(false)}>Как проходят созвоны</a>
          <a className="nav-link" href="#reviews" onClick={() => setMobileMenu(false)}>Отзывы</a>
        </div>
      )}

      <main id="main">
        {view === 'admin' && user?.role === 'admin' ? (
          <AdminPanel
            students={students}
            lessons={lessons}
            tasks={tasks}
            leaderboard={leaderboard}
            reviews={reviews}
            homeworkAssignments={homeworkAssignments}
            homework={homework}
            mockSubmissions={mockSubmissions}
            scheduleEvents={scheduleEvents}
            onBackToSite={() => setView('landing')}
            onRefresh={fetchAll}
            onNotify={notify}
          />
        ) : view === 'cabinet' && user ? (
          <StudentCabinet
            user={user}
            lessons={lessons}
            tasks={tasks}
            leaderboard={leaderboard}
            homeworkAssignments={homeworkAssignments}
            homeworkSubmissions={homework}
            mockSubmissions={mockSubmissions}
            scheduleEvents={scheduleEvents}
            onRefreshAll={fetchAll}
            onSyncUser={() => syncStudentRecord(user)}
            onNotify={notify}
            onBackToLanding={() => setView('landing')}
          />
        ) : (
          <>
            <section id="top" className="hero-section">
              <BenzeneBackdrop />
              <div className="wrap hero-grid">
                <div className="hero-copy">
                  <span className="hero-pill">❄️ Зимний набор · ЕГЭ и ОГЭ 2027</span>

                  <h1 className="hero-title">
                    Химия с репетитором и <span className="hero-accent">живыми созвонами</span>
                  </h1>

                  <p className="hero-lead">
                    Авторские курсы Виктории Юрьевны для подготовки к ЕГЭ (10–11 класс) и ОГЭ (9 класс). Без потокового конвейера — маленькие группы, личный разбор каждой задачи и обратная связь.
                  </p>

                  <div className="hero-actions">
                    <button type="button" className="btn btn-primary" onClick={openUnifiedLogin}>
                      Войти на платформу
                    </button>
                  </div>

                  <div className="hero-meta">
                    <div className="meta-item">
                      <strong>ЕГЭ и ОГЭ 2027</strong>
                      <span>Доступ строго к вашему курсу</span>
                    </div>
                    <div className="meta-item">
                      <strong>Живые созвоны</strong>
                      <span>Календарь и разбор в реальном времени</span>
                    </div>
                    <div className="meta-item">
                      <strong>Пробники и ДЗ</strong>
                      <span>Личная проверка Викторией</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="hero-portrait">
                    <img src="/images/victoria-portrait.jpg" alt="Виктория Юрьевна — репетитор по химии ЕГЭ и ОГЭ" />
                  </div>
                </div>
              </div>
            </section>

            <section id="courses" className="section section-surface" ref={coursesRef}>
              <div className="wrap">
                <div className="section-head">
                  <div>
                    <h2 className="section-title">Направления подготовки 2027</h2>
                    <p className="section-desc">
                      Зарегистрируйтесь по почте, а Виктория активирует подписку именно на ваш курс — единая программа ЕГЭ для 10–11 классов или ОГЭ для 9 класса.
                    </p>
                  </div>
                </div>

                <div className="courses-grid">
                  {[
                    {
                      ...COURSE_TRACKS.EGE,
                      featured: true,
                      points: [
                        'Единая программа для 10 и 11 классов: база, неорганика, органика и расчётные задачи №34',
                        '2 живых созвона с Викторией каждую неделю по календарю курса',
                        'Видеоуроки по каждому заданию, тренажёр тем и пробники с проверкой 2-й части',
                      ],
                    },
                    {
                      ...COURSE_TRACKS.OGE_9,
                      featured: false,
                      points: [
                        'Понятная база неорганики, электролитов и реакций ионного обмена с нуля',
                        'Подготовка к практическому эксперименту и заданиям №20–23',
                        'Полные пробники СтатГрад по 38-балльной шкале на твёрдую «5»',
                      ],
                    },
                  ].map((course, idx) => (
                    <article
                      key={course.id}
                      className={`course-card reveal ${coursesVisible ? 'is-visible' : ''} ${course.featured ? 'is-featured' : ''}`}
                      style={{ '--delay': `${idx * 130}ms` }}
                    >
                      <div>
                        <div className="course-grade">{course.short}</div>
                        <h3>{course.title}</h3>
                        <p>{course.subtitle}</p>
                        <ul className="course-points">
                          {course.points.map((pt) => (
                            <li key={pt}>
                              <Check size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '3px' }} />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        className={`btn ${course.featured ? 'btn-primary' : 'btn-dark'}`}
                        style={{ width: '100%' }}
                        onClick={openUnifiedLogin}
                      >
                        Войти на платформу
                      </button>
                    </article>
                  ))}
                </div>

                {/* Clear 3-Step Guide: How to use the platform */}
                <div ref={howRef} style={{ marginTop: '36px' }}>
                  <div className="how-grid">
                    {[
                      {
                        num: '1',
                        title: 'Создайте аккаунт по почте',
                        desc: 'Нажмите «Войти на платформу» — после регистрации сразу откроется пробный мини-тренажёр.',
                      },
                      {
                        num: '2',
                        title: 'Получите доступ от Виктории',
                        desc: 'Напишите @victoria_24m в Telegram — Виктория активирует ваш курс ЕГЭ или ОГЭ за 1 минуту.',
                      },
                      {
                        num: '3',
                        title: 'Учитесь в личном кабинете',
                        desc: 'Смотрите расписание в календаре, нарешивайте темы, сдавайте ДЗ и пробники с проверкой.',
                      },
                    ].map((item, idx) => (
                      <div
                        key={item.num}
                        className={`how-card reveal ${howVisible ? 'is-visible' : ''}`}
                        style={{ '--delay': `${idx * 120}ms` }}
                      >
                        <span className="how-num">{item.num}</span>
                        <strong style={{ fontSize: '16px' }}>{item.title}</strong>
                        <p style={{ fontSize: '14px', color: 'var(--ink-muted)', lineHeight: 1.5 }}>{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section id="format" className="section" ref={formatRef}>
              <div className="wrap">
                <div className="section-head">
                  <div>
                    <h2 className="section-title">Не огромная школа, а живой контакт с репетитором</h2>
                    <p className="section-desc">
                      Каждое занятие — это диалог с камерой, вопросами в моменте и личной проверкой ваших решений.
                    </p>
                  </div>
                </div>

                <div className="format-grid">
                  <div className="steps-clean">
                    {[
                      {
                        num: '01',
                        title: 'Живой разбор теории без воды',
                        desc: 'Занимаемся в мини-группе по расписанию из календаря: можно перебить, задать вопрос и сразу понять механизм реакции. Запись остаётся в кабинете по номерам заданий.',
                      },
                      {
                        num: '02',
                        title: 'Отработка уловок ФИПИ по темам',
                        desc: 'После урока закрепляем тему в большом тренажёре и блиц-карточках, а затем пишем полные пробники с автопроверкой Части 1.',
                      },
                      {
                        num: '03',
                        title: 'Личная проверка 2-й части и ДЗ',
                        desc: 'К каждому развёрнутому заданию прикрепляете фото решения — Виктория проверяет работу вручную, отмечает ошибки и заносит результат в рейтинг.',
                      },
                    ].map((st, idx) => (
                      <button
                        key={st.num}
                        type="button"
                        className={`step-item reveal ${formatVisible ? 'is-visible' : ''} ${activeStep === idx ? 'is-active' : ''}`}
                        style={{ '--delay': `${idx * 130}ms` }}
                        onMouseEnter={() => setActiveStep(idx)}
                        onClick={() => setActiveStep(idx)}
                      >
                        <span className="step-index">{st.num}</span>
                        <div>
                          <h3>{st.title}</h3>
                          <p>{st.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="photos-pair">
                    <div className={`photo-frame reveal-photo-left ${formatVisible ? 'is-visible' : ''}`}>
                      <img src="/images/class-laptop.jpg" alt="Живой созвон с учениками по химии на ноутбуке" loading="lazy" />
                      <div className="photo-live-tag">
                        <span className="live-pulse-dot" />
                        Живой созвон · ЕГЭ
                      </div>
                    </div>
                    <div className={`photo-frame reveal-photo-right ${formatVisible ? 'is-visible' : ''}`}>
                      <img src="/images/class-ipad.jpg" alt="Онлайн-урок с Викторией на планшете" loading="lazy" />
                      <div className="photo-live-tag">
                        <span className="live-pulse-dot" />
                        Мини-группа до 10 чел.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <ReviewsSection
              reviews={reviews.filter((r) => r.status !== 'pending')}
              user={user}
              onReviewAdded={() => {
                fetchAll();
                notify('Спасибо! Отзыв отправлен на модерацию Виктории и появится после проверки.');
              }}
            />
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="wrap" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="footer-row">
            <div>
              <div className="brand-link">
                <span className="brand-dot" aria-hidden="true" />
                <span>МОЯ ХИМИЯ | ЕГЭ, ОГЭ 2027</span>
              </div>
              <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '6px', maxWidth: '42ch' }}>
                Авторская онлайн-платформа и живые занятия по химии с репетитором Викторией Юрьевной.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <a href="https://t.me/victoria_24m" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                <TelegramIcon size={15} />
                Telegram: @victoria_24m
              </a>
              {view === 'landing' && !user && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setAuthOpen(true)}>
                  Войти на платформу
                </button>
              )}
            </div>
          </div>

          <div
            style={{
              paddingTop: '18px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              fontSize: '13px',
              color: 'var(--ink-muted)',
            }}
          >
            <div>© 2026 МОЯ ХИМИЯ · Виктория Юрьевна. Все права защищены.</div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <a href="#courses" style={{ color: 'var(--ink-muted)' }}>Курсы ЕГЭ и ОГЭ</a>
              <a href="#format" style={{ color: 'var(--ink-muted)' }}>О формате занятий</a>
              <a href="#reviews" style={{ color: 'var(--ink-muted)' }}>Отзывы</a>
              <span>Образовательная платформа · Подготовка 2026–2027</span>
            </div>
          </div>
        </div>
      </footer>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onLogin={handleLogin} />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
