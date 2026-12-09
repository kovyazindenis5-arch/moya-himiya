import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, X, Send, Star } from 'lucide-react';
import { normalizeTrackId } from '../lib/supabase';
import { useReveal } from './WinterAtmosphere';

export function ReviewsSection({ reviews, user, onReviewAdded, compact = false }) {
  const [sectionRef, sectionVisible] = useReveal(0.12);
  const railRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const [activeDot, setActiveDot] = useState(0);
  const [lightbox, setLightbox] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [author, setAuthor] = useState(user?.name || '');
  const [role, setRole] = useState('Ученик курса 2027');
  const [track, setTrack] = useState(normalizeTrackId(user?.track) || 'EGE');
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function scrollRail(dir) {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 412, behavior: 'smooth' });
  }

  function scrollToIndex(idx) {
    const el = railRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * 412, behavior: 'smooth' });
  }

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollLeft / 412);
      setActiveDot(Math.max(0, Math.min(reviews.length - 1, idx)));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [reviews.length]);

  function onMouseDown(e) {
    const el = railRef.current;
    if (!el) return;
    dragState.current = { active: true, startX: e.pageX - el.offsetLeft, scrollLeft: el.scrollLeft };
  }

  function onMouseMove(e) {
    if (!dragState.current.active || !railRef.current) return;
    e.preventDefault();
    const x = e.pageX - railRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.25;
    railRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  }

  function onMouseUp() {
    dragState.current.active = false;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: author || user?.name || 'Ученик курса',
          role,
          track,
          rating: 5,
          text,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось отправить отзыв');
      onReviewAdded(data.review);
      setText('');
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="reviews" ref={sectionRef} className={compact ? '' : 'section section-surface'}>
      <div className={compact ? '' : 'wrap'}>
        <div className="section-head">
          <div>
            <h2 className="section-title">Отзывы учеников и родителей</h2>
            <p className="section-desc">
              Листайте карточки влево-вправо или откройте оригинальный скриншот любого отзыва.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-icon"
              onClick={() => scrollRail(-1)}
              aria-label="Предыдущие отзывы"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-icon"
              onClick={() => scrollRail(1)}
              aria-label="Следующие отзывы"
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => setShowForm((v) => !v)}
            >
              {showForm ? 'Закрыть форму' : 'Написать отзыв'}
            </button>
          </div>
        </div>

        <div className="reviews-carousel-wrap">
          <div
            className="reviews-rail"
            ref={railRef}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          >
            {reviews.map((rev, idx) => (
              <article
                key={rev.id}
                className={`review-editorial reveal-pop ${sectionVisible ? 'is-visible' : ''}`}
                style={{ '--delay': `${Math.min(idx, 4) * 110}ms` }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="review-quote-mark" aria-hidden="true">“</div>
                    <div style={{ display: 'inline-flex', gap: '2px', color: 'var(--accent)' }} aria-label="Оценка 5 из 5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={13} fill="currentColor" />
                      ))}
                    </div>
                  </div>
                  <p className="review-body">{rev.text}</p>
                </div>

                <div className="review-meta-bar">
                  <div>
                    <div className="review-author-name">{rev.author}</div>
                    <div className="review-author-role">{rev.role}</div>
                  </div>

                  {rev.screenshot && (
                    <button
                      type="button"
                      className="screen-link"
                      onClick={() => setLightbox({ src: rev.screenshot, author: rev.author })}
                    >
                      <ImageIcon size={15} />
                      Скриншот
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {reviews.length > 1 && (
            <div className="reviews-dots" role="tablist" aria-label="Навигация по отзывам">
              {reviews.map((rev, idx) => (
                <button
                  key={rev.id}
                  type="button"
                  className={`review-dot ${activeDot === idx ? 'is-active' : ''}`}
                  onClick={() => scrollToIndex(idx)}
                  aria-label={`Перейти к отзыву ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {showForm && (
          <form className="panel-card" style={{ marginTop: '24px' }} onSubmit={handleSubmit}>
            <h3 style={{ fontSize: '20px', marginBottom: '16px' }}>Оставить отзыв о занятиях</h3>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="rev-author">Ваше имя</label>
                <input
                  id="rev-author"
                  className="input"
                  placeholder="Например: Екатерина"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="rev-track">Курс</label>
                <select
                  id="rev-track"
                  className="select"
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                >
                  <option value="EGE">10–11 класс · ЕГЭ 2027</option>
                  <option value="OGE_9">9 класс · ОГЭ 2027</option>
                </select>
              </div>
              <div className="field full">
                <label htmlFor="rev-text">Ваш отзыв</label>
                <textarea
                  id="rev-text"
                  className="textarea"
                  placeholder="Поделитесь впечатлениями о созвонах и объяснениях Виктории..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && <div className="feedback-box is-err" style={{ marginTop: '12px' }}>{error}</div>}

            <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                Отмена
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                <Send size={15} />
                {submitting ? 'Публикуем...' : 'Опубликовать'}
              </button>
            </div>
          </form>
        )}
      </div>

      {lightbox && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Оригинальный скриншот отзыва"
          onClick={() => setLightbox(null)}
        >
          <div className="modal-card" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 style={{ fontSize: '18px' }}>Оригинал отзыва: {lightbox.author}</h3>
              <button
                type="button"
                className="btn btn-outline btn-icon"
                onClick={() => setLightbox(null)}
                aria-label="Закрыть скриншот"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={`Оригинальный скриншот отзыва — ${lightbox.author}`}
              style={{ borderRadius: 'var(--radius-sm)', maxHeight: '72vh', objectFit: 'contain', marginInline: 'auto' }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
