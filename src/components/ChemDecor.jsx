export function BenzeneBackdrop() {
  return (
    <svg
      className="chem-backdrop"
      viewBox="0 0 600 420"
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle geometric benzene & molecular bonds */}
      <g stroke="currentColor" strokeWidth="1.4">
        <polygon points="110,60 155,86 155,138 110,164 65,138 65,86" />
        <circle cx="110" cy="112" r="28" strokeDasharray="5 5" />
        <polygon points="200,112 245,138 245,190 200,216 155,190 155,138" />
        <line x1="245" y1="138" x2="295" y2="112" />
        <line x1="110" y1="164" x2="110" y2="220" />
        <polygon points="460,210 505,236 505,288 460,314 415,288 415,236" />
        <circle cx="460" cy="262" r="28" strokeDasharray="5 5" />
        <line x1="415" y1="236" x2="368" y2="210" />
        <line x1="505" y1="288" x2="552" y2="314" />
      </g>
      <g fill="currentColor">
        <circle cx="110" cy="60" r="3.5" />
        <circle cx="295" cy="112" r="4" />
        <circle cx="110" cy="220" r="3.5" />
        <circle cx="368" cy="210" r="4" />
        <circle cx="552" cy="314" r="3.5" />
      </g>
    </svg>
  );
}

export function PeriodicAccentStrip() {
  const elements = [
    { num: '6', sym: 'C', name: 'Органика' },
    { num: '8', sym: 'O', name: 'Оксиды и ОВР' },
    { num: '17', sym: 'Cl', name: 'Галогены' },
    { num: '29', sym: 'Cu', name: '3d¹⁰ 4s¹' },
  ];
  return (
    <div className="periodic-strip" aria-hidden="true">
      {elements.map((el) => (
        <div key={el.sym} className="periodic-tile">
          <span className="periodic-num">{el.num}</span>
          <span className="periodic-sym">{el.sym}</span>
          <span className="periodic-name">{el.name}</span>
        </div>
      ))}
    </div>
  );
}
