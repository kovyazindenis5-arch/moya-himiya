import { useState } from 'react';
import { Trophy, TrendingUp } from 'lucide-react';

export function LeaderboardSection({ leaderboard }) {
  const [track, setTrack] = useState('EGE');

  const rows = leaderboard
    .filter((r) => r.track === track)
    .slice()
    .sort((a, b) => b.score - a.score);

  return (
    <section id="rating" className="section">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 className="section-title">Рейтинг учеников по пробникам</h2>
            <p className="section-desc">
              {track === 'EGE'
                ? 'Актуальная таблица результатов пробных экзаменов ЕГЭ 2027 по 100-балльной шкале.'
                : 'Актуальная таблица результатов пробников ОГЭ 2027 (максимум 38 баллов и итоговая оценка).'}
            </p>
          </div>

          <div className="segmented" role="tablist" aria-label="Рейтинг по направлению">
            <button
              type="button"
              role="tab"
              aria-selected={track === 'EGE'}
              className={`seg-btn ${track === 'EGE' ? 'is-active' : ''}`}
              onClick={() => setTrack('EGE')}
            >
              Рейтинг ЕГЭ 2027
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={track === 'OGE'}
              className={`seg-btn ${track === 'OGE' ? 'is-active' : ''}`}
              onClick={() => setTrack('OGE')}
            >
              Рейтинг ОГЭ 2027
            </button>
          </div>
        </div>

        <div className="leaderboard-wrap">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Место</th>
                <th>Ученик</th>
                <th>Пробник</th>
                <th>Уроков пройдено</th>
                <th>Динамика</th>
                {track === 'OGE' && <th>Оценка</th>}
                <th>Балл</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const rank = index + 1;
                return (
                  <tr key={row.id}>
                    <td>
                      <span className={`rank-pill ${rank <= 3 ? `rank-${rank}` : ''}`}>
                        {rank === 1 ? <Trophy size={15} /> : rank}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{row.name}</div>
                      <div style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>{row.handle}</div>
                    </td>
                    <td>{row.mockName}</td>
                    <td>{row.lessonsDone}</td>
                    <td>
                      <span className="delta-pill">
                        <TrendingUp size={13} style={{ marginRight: '4px' }} />
                        {row.delta}
                      </span>
                    </td>
                    {track === 'OGE' && (
                      <td>
                        <span className="track-badge track-ege">Оценка {row.grade || 5}</span>
                      </td>
                    )}
                    <td>
                      <span className="score-cell">{row.score}</span>
                      <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}> / {row.maxScore}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
