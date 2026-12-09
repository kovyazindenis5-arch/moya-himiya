import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, ExternalLink, Trash2, Calendar as CalIcon } from 'lucide-react';
import { getTrackLabel } from '../lib/supabase';

const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];
const DAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function ScheduleCalendar({
  events = [],
  isAdmin = false,
  selectedDate,
  onSelectDate,
  onDeleteEvent,
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [localSelected, setLocalSelected] = useState(
    selectedDate || `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
  );

  const activeDate = selectedDate ?? localSelected;

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const startWeekday = (first.getDay() + 6) % 7; // Monday = 0
    const arr = [];
    for (let i = 0; i < startWeekday; i += 1) arr.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      arr.push(`${year}-${pad2(month + 1)}-${pad2(d)}`);
    }
    return arr;
  }, [year, month]);

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  }

  function pickDate(dateStr) {
    setLocalSelected(dateStr);
    onSelectDate?.(dateStr);
  }

  const dayEvents = eventsByDate[activeDate] || [];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px', alignItems: 'start' }}>
      <div className="panel-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '19px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalIcon size={18} color="var(--accent)" />
            {MONTHS_RU[month]} {year}
          </h3>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className="btn btn-outline btn-icon" onClick={prevMonth} aria-label="Предыдущий месяц">
              <ChevronLeft size={16} />
            </button>
            <button type="button" className="btn btn-outline btn-icon" onClick={nextMonth} aria-label="Следующий месяц">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="calendar-grid">
          {DAYS_RU.map((d) => (
            <div key={d} className="cal-day-head">{d}</div>
          ))}
          {cells.map((dateStr, idx) => {
            if (!dateStr) return <div key={`e-${idx}`} className="cal-cell is-empty" />;
            const dayNum = Number(dateStr.slice(-2));
            const dayList = eventsByDate[dateStr] || [];
            const isSelected = activeDate === dateStr;
            return (
              <button
                key={dateStr}
                type="button"
                className={`cal-cell ${dayList.length ? 'has-event' : ''} ${isSelected ? 'is-selected' : ''}`}
                onClick={() => pickDate(dateStr)}
              >
                <span>{dayNum}</span>
                <div className="cal-dot-row">
                  {dayList.slice(0, 3).map((ev) => (
                    <span key={ev.id} className="cal-dot" />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <span className="track-pill">Выбранная дата: {activeDate}</span>
          <h3 style={{ fontSize: '19px', marginTop: '8px' }}>
            {dayEvents.length > 0 ? `Занятия на ${activeDate}` : 'На этот день занятий нет'}
          </h3>
        </div>

        {dayEvents.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {dayEvents.map((ev) => (
              <div key={ev.id} style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', backgroundColor: 'var(--surface)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '14px' }}>
                    <Clock size={14} /> {ev.time} МСК
                  </span>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <span className="track-pill">{ev.track === 'ALL' ? 'Все курсы' : getTrackLabel(ev.track)}</span>
                    {isAdmin && onDeleteEvent && (
                      <button type="button" className="btn btn-outline btn-icon" onClick={() => onDeleteEvent(ev.id)} aria-label="Удалить занятие">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: '16px', marginTop: '6px' }}>{ev.title}</div>
                {ev.notes && <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '4px' }}>{ev.notes}</p>}
                {ev.meetingUrl && (
                  <a href={ev.meetingUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" style={{ marginTop: '10px' }}>
                    <ExternalLink size={14} />
                    Подключиться к созвону
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          <h4 style={{ fontSize: '15px', marginBottom: '10px', color: 'var(--ink-muted)' }}>
            Ближайшие запланированные занятия ({events.length})
          </h4>
          {events.length === 0 ? (
            <p style={{ fontSize: '14px', color: 'var(--ink-muted)' }}>
              Виктория скоро отметит даты ближайших живых созвонов в календаре.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {events.slice(0, 6).map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => pickDate(ev.date)}
                  style={{
                    cursor: 'pointer',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '14px',
                  }}
                >
                  <div>
                    <strong>{ev.date} · {ev.time}</strong> — {ev.title}
                  </div>
                  {isAdmin && onDeleteEvent && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteEvent(ev.id);
                      }}
                      aria-label="Удалить"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
