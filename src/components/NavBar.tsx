export type View = 'map' | 'academy' | 'quests' | 'chronicle';

const ICONS: Record<View, JSX.Element> = {
  map: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e8d8b8" strokeWidth="1.6">
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
      <path d="M9 4v14M15 6v14" />
    </svg>
  ),
  academy: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e8d8b8" strokeWidth="1.6">
      <path d="M3 9l9-5 9 5-9 5z" />
      <path d="M7 11v5c3 2 7 2 10 0v-5" />
      <circle cx="21" cy="14" r="1" fill="#e8d8b8" />
      <path d="M21 9v5" />
    </svg>
  ),
  quests: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e8d8b8" strokeWidth="1.6">
      <path d="M6 3h11a2 2 0 012 2v14a2 2 0 01-2 2H6" />
      <path d="M6 3a2 2 0 00-2 2v1h4V5a2 2 0 00-2-2zM6 21a2 2 0 01-2-2v-1h4v1a2 2 0 01-2 2z" />
      <path d="M10 8h6M10 12h6M10 16h4" />
    </svg>
  ),
  chronicle: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e8d8b8" strokeWidth="1.6">
      <path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" />
    </svg>
  ),
};

const LABELS: Record<View, string> = { map: 'Kingdom', academy: 'Academy', quests: 'Quests', chronicle: 'Chronicle' };

export function NavBar({ view, onChange, questBadge }: { view: View; onChange: (v: View) => void; questBadge: number }) {
  return (
    <nav className="nav forest-panel">
      {(Object.keys(LABELS) as View[]).map((v) => (
        <button key={v} className={view === v ? 'active' : ''} onClick={() => onChange(v)} aria-label={LABELS[v]}>
          <span className="medal">{ICONS[v]}</span>
          {v === 'quests' && questBadge > 0 && <span className="badge">{questBadge}</span>}
          {LABELS[v]}
        </button>
      ))}
    </nav>
  );
}
