import { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Sparkles } from 'lucide-react';

export function InteractiveTasksSection({ tasks }) {
  const [track, setTrack] = useState('EGE');
  const [selections, setSelections] = useState({});
  const [checked, setChecked] = useState({});

  const visibleTasks = tasks.filter((t) => t.track === track);

  function toggleOption(task, idx) {
    if (checked[task.id]) return;
    setSelections((prev) => {
      const current = prev[task.id] || [];
      if (task.type === 'single') {
        return { ...prev, [task.id]: [idx] };
      }
      const next = current.includes(idx)
        ? current.filter((i) => i !== idx)
        : [...current, idx];
      return { ...prev, [task.id]: next };
    });
  }

  function checkTask(task) {
    const picked = (selections[task.id] || []).slice().sort((a, b) => a - b);
    const expected = (task.correctIndices || []).slice().sort((a, b) => a - b);
    const isCorrect =
      picked.length === expected.length &&
      picked.every((val, i) => val === expected[i]);
    setChecked((prev) => ({ ...prev, [task.id]: { isCorrect, picked } }));
  }

  function resetTask(taskId) {
    setSelections((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
    setChecked((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
  }

  const answeredInTrack = visibleTasks.filter((t) => checked[t.id]);
  const correctInTrack = answeredInTrack.filter((t) => checked[t.id].isCorrect);
  const progressRatio = visibleTasks.length
    ? answeredInTrack.length / visibleTasks.length
    : 0;

  return (
    <section id="practice" className="section section-tint">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 className="section-title">Интерактивные задания ЕГЭ и ОГЭ</h2>
            <p className="section-desc">
              Реальные задачи из программы МОЯ ХИМИЯ с мгновенной проверкой и подробным разбором каждого ответа.
            </p>
          </div>

          <div className="segmented" role="tablist" aria-label="Тренажёр по экзамену">
            <button
              type="button"
              role="tab"
              aria-selected={track === 'EGE'}
              className={`seg-btn ${track === 'EGE' ? 'is-active' : ''}`}
              onClick={() => setTrack('EGE')}
            >
              Тренажёр ЕГЭ 2027
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={track === 'OGE'}
              className={`seg-btn ${track === 'OGE' ? 'is-active' : ''}`}
              onClick={() => setTrack('OGE')}
            >
              Тренажёр ОГЭ 2027
            </button>
          </div>
        </div>

        <div className="tasks-layout">
          <div className="task-list">
            {visibleTasks.map((task, tIdx) => {
              const picked = selections[task.id] || [];
              const result = checked[task.id];

              return (
                <article key={task.id} className="task-card">
                  <div className="task-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span className={`track-badge ${task.track === 'EGE' ? 'track-ege' : 'track-oge'}`}>
                        {task.examNumber}
                      </span>
                      <span className="task-topic">{task.topic}</span>
                    </div>
                    <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                      {task.type === 'multi' ? 'Выберите все верные варианты' : 'Выберите один вариант'}
                    </span>
                  </div>

                  <p className="task-question">
                    {tIdx + 1}. {task.question}
                  </p>

                  <div className="task-options">
                    {task.options.map((opt, idx) => {
                      const isPicked = picked.includes(idx);
                      const isCorrectOpt = task.correctIndices.includes(idx);

                      let cls = 'option-btn';
                      if (result) {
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
                          onClick={() => toggleOption(task, idx)}
                          aria-pressed={isPicked}
                        >
                          <span className="option-num">{idx + 1}</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {!result ? (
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
                        className="btn btn-secondary btn-sm"
                        onClick={() => resetTask(task.id)}
                      >
                        <RotateCcw size={14} />
                        Пройти заново
                      </button>
                    )}
                  </div>

                  {result && (
                    <div className={`task-feedback ${result.isCorrect ? 'is-ok' : 'is-err'}`}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '6px' }}>
                        {result.isCorrect ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                        {result.isCorrect
                          ? 'Верно! Отличное решение.'
                          : `Есть ошибка. Верные варианты: ${task.correctIndices.map((i) => task.options[i]).join(', ')}.`}
                      </div>
                      <div>{task.explanation}</div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <aside className="task-sidebar" aria-label="Прогресс тренажёра">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent)', fontWeight: 700, fontSize: '14px' }}>
              <Sparkles size={16} />
              Ваш результат ({track === 'EGE' ? 'ЕГЭ 2027' : 'ОГЭ 2027'})
            </div>

            <div>
              <div className="score-big">
                {correctInTrack.length} / {visibleTasks.length}
              </div>
              <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '6px' }}>
                Решено заданий: {answeredInTrack.length} из {visibleTasks.length}
              </p>
            </div>

            <div className="progress-track" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ transform: `scaleX(${progressRatio})` }}
              />
            </div>

            <p style={{ fontSize: '14px', color: 'var(--ink-muted)' }}>
              Задания можно добавлять прямо из админки — новые вопросы сразу появятся в этом тренажёре для всех учеников.
            </p>

            <a
              href="https://t.me/victoria_24m"
              target="_blank"
              rel="noreferrer"
              className="btn btn-soft btn-sm"
              style={{ width: '100%' }}
            >
              Разобрать сложную задачу с Викторией
            </a>
          </aside>
        </div>
      </div>
    </section>
  );
}
