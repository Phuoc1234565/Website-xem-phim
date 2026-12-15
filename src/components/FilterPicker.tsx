"use client";
import { useRef, useState } from "react";
import { CirclePlay, CalendarDays, Check, ChevronDown, Layers, Sun } from "lucide-react";
const icons = { status: CirclePlay, genre: Layers, season: Sun, year: CalendarDays };
export function FilterPicker({ name, label, options, initial }: {
  name: keyof typeof icons; label: string; options: readonly string[]; initial: string;
}) {
  const [selected, setSelected] = useState(initial);
  const ref = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const Icon = icons[name];
  const display = selected && name === "season" ? "Mùa " + selected : selected || label;
  function close(refocus = false) {
    if (ref.current) ref.current.open = false;
    if (refocus) summary.current?.focus();
  }
  return (
    <details name="film-filter" ref={ref} className={"filter-pick" + (selected ? " filter-active" : "")}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}
      onKeyDown={(e) => { if (e.key === "Escape" && ref.current?.open) { e.preventDefault(); close(true); } }}>
      <summary ref={(el) => { summary.current = el; }} aria-label={label + (selected ? ": " + display : "")}>
        <Icon size={16} aria-hidden="true" /><span>{display}</span><ChevronDown size={13} className="filter-chevron" aria-hidden="true" />
      </summary>
      <input type="hidden" name={name} value={selected} />
      <div className="filter-options" role="group" aria-label={label}>
        {["", ...options].map((value) => (
          <button type="button" key={value} aria-pressed={selected === value} onClick={() => { setSelected(value); close(true); }}>
            <span>{value ? (name === "season" ? "Mùa " : "") + value : "Tất cả"}</span>
            {selected === value && <Check size={15} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </details>
  );
}
