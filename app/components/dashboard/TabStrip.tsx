"use client";

interface TabStripProps {
  tabs: { label: string }[];
  activeIndex: number;
  onTabChange: (index: number) => void;
}

export default function TabStrip({ tabs, activeIndex, onTabChange }: TabStripProps) {
  return (
    <div className="tab-strip">
      {tabs.map((tab, i) => (
        <button
          key={tab.label}
          className={`tab-item ${i === activeIndex ? "active" : ""}`}
          onClick={() => onTabChange(i)}
        >
          <span className="tab-number">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
