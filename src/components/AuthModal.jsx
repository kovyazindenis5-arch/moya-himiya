import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const ADMIN_EMAIL = 'admin@moya-himiya.ru';

export function AuthModal({ open, onClose, onLogin }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      // Dedicated Admin account always authenticates cleanly via backend
      if (cleanEmail === ADMIN_EMAIL) {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'signin', email: cleanEmail, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Неверный пароль администратора');
        onLogin(data.user);
        onClose();
        return;
      }

      // Unified Student Email Auth via Supabase
      if (isSupabaseConfigured && supabase) {
        if (mode === 'signup') {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { name: name.trim() || cleanEmail.split('@')[0], course_track: 'EGE_11' },
            },
          });
          if (signUpErr) throw signUpErr;
          if (data.user) {
            try {
              await supabase.from('profiles').upsert({
                id: data.user.id,
                name: name.trim() || cleanEmail.split('@')[0],
                contact_handle: cleanEmail,
                provider: 'email',
                role: 'student',
                course_track: 'EGE_11',
              });
            } catch {
              // profiles table optional until SQL schema is applied
            }
            if (!data.session) {
              setNotice('Мы отправили письмо на вашу почту. Подтвердите email и войдите в кабинет.');
              setMode('signin');
              return;
            }
            onLogin({
              id: data.user.id,
              name: name.trim() || cleanEmail.split('@')[0],
              email: cleanEmail,
              handle: cleanEmail,
              provider: 'email',
              role: 'student',
              track: 'EGE_11',
            });
            onClose();
            return;
          }
        } else {
          const { data, error: signInErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (signInErr) throw signInErr;
          const meta = data.user.user_metadata || {};
          onLogin({
            id: data.user.id,
            name: meta.name || data.user.email.split('@')[0],
            email: data.user.email,
            handle: data.user.email,
            provider: 'email',
            role: 'student',
            track: meta.course_track || 'EGE_11',
          });
          onClose();
          return;
        }
      }

      // Local fallback
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, name, email: cleanEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось выполнить вход');
      onLogin(data.user);
      onClose();
    } catch (err) {
      setError(err.message || 'Ошибка авторизации');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2 id="auth-title" style={{ fontSize: '26px', letterSpacing: '-0.025em' }}>
              {mode === 'signin' ? 'Вход на платформу' : 'Создать аккаунт'}
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
              Единый вход для всех курсов 9, 10 и 11 класса
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-icon"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('signin');
              setError('');
              setNotice('');
            }}
          >
            Вход
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError('');
              setNotice('');
            }}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="auth-name">Имя и фамилия</label>
              <input
                id="auth-name"
                className="input"
                placeholder="Анна Смирнова"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Электронная почта</label>
            <input
              id="auth-email"
              type="email"
              className="input"
              placeholder="name@mail.ru"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="field">
            <label htmlFor="auth-pass">Пароль</label>
            <input
              id="auth-pass"
              type="password"
              className="input"
              placeholder="Минимум 6 символов"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            />
          </div>

          {notice && (
            <div className="feedback-box is-ok" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="feedback-box is-err" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '4px' }}>
            {loading
              ? 'Подождите...'
              : mode === 'signin'
                ? 'Войти'
                : 'Зарегистрироваться'}
          </button>
        </form>
      </div>
    </div>
  );
}
