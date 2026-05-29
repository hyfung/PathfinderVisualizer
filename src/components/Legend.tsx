const ITEMS = [
  { color: '#2a2a4a', border: '#555', label: 'Empty' },
  { color: '#334155', border: '#334155', label: 'Obstacle' },
  { color: '#00c851', border: '#555', label: 'Start' },
  { color: '#ff4444', border: '#555', label: 'End' },
  { color: '#ffa500', border: '#555', label: 'Frontier' },
  { color: '#ffff00', border: '#555', label: 'Visiting' },
  { color: '#93c5fd', border: '#93c5fd', label: 'Visited' },
  { color: '#9b59b6', border: '#555', label: 'Path' },
];

export default function Legend() {
  return (
    <div className="legend">
      {ITEMS.map(({ color, border, label }) => (
        <div key={label} className="legend-item">
          <div
            className="legend-swatch"
            style={{ backgroundColor: color, border: `1px solid ${border}` }}
          />
          <span className="legend-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
