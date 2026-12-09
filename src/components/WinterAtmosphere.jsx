import { useEffect, useMemo, useRef, useState } from 'react';

export function SnowfallOverlay({ enabled = true }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.7 + (i % 5) * 2.1) % 100}%`,
        size: 3 + (i % 5) * 1.6,
        duration: 9 + (i % 7) * 2.4,
        delay: -(i * 1.15),
        opacity: 0.25 + (i % 4) * 0.14,
        drift: i % 2 === 0 ? 18 : -18,
      })),
    []
  );

  if (!enabled) return null;

  return (
    <div className="snow-overlay" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

export function useReveal(threshold = 0.14, dep = null) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, dep]);

  return [ref, visible];
}
