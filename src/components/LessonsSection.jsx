import { useState } from 'react';
import { Play, Clock, FileCheck2, X, Upload } from 'lucide-react';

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

export function LessonsSection({ lessons, track, onTrackChange, isAdmin, onOpenAdminUpload }) {
  const [activeLesson, setActiveLesson] = useState(null);

  const filtered =
    track === 'ALL' ? lessons : lessons.filter((item) => item.track === track);

  return (
    <section id="lessons" className="section">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 className="section-title">Видеоуроки курса 2027</h2>
            <p className="section-desc">
              Чёткая теория без воды, разбор ловушек экзамена и домашние задания к каждому занятию.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div className="segmented" role="tablist" aria-label="Фильтр курсов">
              {[
                { id: 'ALL', label: 'Все уроки' },
                { id: 'EGE', label: 'ЕГЭ 2027' },
                { id: 'OGE', label: 'ОГЭ 2027' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={track === item.id}
                  className={`seg-btn ${track === item.id ? 'is-active' : ''}`}
                  onClick={() => onTrackChange(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {isAdmin && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAdminUpload}>
                <Upload size={15} />
                Загрузить видео
              </button>
            )}
          </div>
        </div>

        <div className="lessons-grid">
          {filtered.map((lesson) => (
            <article key={lesson.id} className="lesson-card">
              <div className="lesson-thumb">
                <img src={lesson.thumbnail || '/images/class-laptop.jpg'} alt={lesson.title} loading="lazy" />
                <span className="lesson-play-badge">
                  <Play size={13} fill="currentColor" />
                  {lesson.duration}
                </span>
              </div>

              <div className="lesson-body">
                <div className="lesson-meta">
                  <span className={`track-badge ${lesson.track === 'EGE' ? 'track-ege' : 'track-oge'}`}>
                    {lesson.track === 'EGE' ? 'ЕГЭ 2027' : 'ОГЭ 2027'}
                  </span>
                  <span>{lesson.module}</span>
                </div>

                <h3>{lesson.title}</h3>
                <p>{lesson.description}</p>

                <div className="lesson-footer">
                  <span style={{ fontSize: '13px', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <FileCheck2 size={15} />
                    ДЗ прикреплено
                  </span>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setActiveLesson(lesson)}
                  >
                    Смотреть урок
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {activeLesson && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="video-modal-title">
          <div className="modal-card modal-wide">
            <div className="modal-head">
              <div>
                <span className={`track-badge ${activeLesson.track === 'EGE' ? 'track-ege' : 'track-oge'}`}>
                  {activeLesson.track === 'EGE' ? 'ЕГЭ 2027' : 'ОГЭ 2027'}
                </span>
                <h3 id="video-modal-title" style={{ fontSize: '21px', marginTop: '8px' }}>
                  {activeLesson.title}
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={() => setActiveLesson(null)}
                aria-label="Закрыть плеер"
              >
                <X size={18} />
              </button>
            </div>

            <div className="video-stage">
              {activeLesson.videoType === 'file' && activeLesson.videoUrl ? (
                <video src={activeLesson.videoUrl} controls autoPlay />
              ) : activeLesson.videoType === 'embed' && activeLesson.videoUrl ? (
                <iframe
                  src={toEmbedUrl(activeLesson.videoUrl)}
                  title={activeLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--ink-inverse)', maxWidth: '460px' }}>
                  <p style={{ fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                    Видеозапись готова к загрузке через админку
                  </p>
                  <p style={{ fontSize: '14px', opacity: 0.85, marginBottom: '18px' }}>
                    Войдите как Виктория (@victoria_24m) и загрузите MP4/WebM файл или ссылку с VK Видео / YouTube — он сразу появится в этом плеере.
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setActiveLesson(null);
                        onOpenAdminUpload();
                      }}
                    >
                      <Upload size={15} />
                      Загрузить видео сейчас
                    </button>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '14px', color: 'var(--ink-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={15} />
                  {activeLesson.duration}
                </span>
                <span>Домашнее задание: {activeLesson.homeworkTitle}</span>
              </div>
              <a
                href="https://t.me/victoria_24m"
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm"
              >
                Задать вопрос Виктории
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
