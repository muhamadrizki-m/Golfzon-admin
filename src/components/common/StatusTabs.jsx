export default function StatusTabs({ tabs, value, onChange, label }) {
  return (
    <div aria-label={label} className="status-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          aria-selected={value === tab.id}
          className="status-tab"
          key={tab.id}
          onClick={() => onChange(tab.id)}
          role="tab"
          type="button"
        >
          {tab.label}
          {typeof tab.count === "number" && <span className="status-tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
