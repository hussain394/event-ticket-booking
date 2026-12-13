import { useEffect, useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";

export type EventFilters = {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
};
const categories = ["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"];
export function SearchFilters({
  filters,
  onChange,
  onClear,
}: {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
  onClear: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [name, setName] = useState(filters.name ?? "");
  const [venue, setVenue] = useState(filters.venue ?? "");
  // Keep the debounced text fields in sync with browser navigation and Clear.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setName(filters.name ?? ""), [filters.name]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setVenue(filters.venue ?? ""), [filters.venue]);
  useEffect(() => {
    const timer = window.setTimeout(
      () =>
        onChange({
          ...filters,
          name: name || undefined,
          venue: venue || undefined,
        }),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [name, venue, filters, onChange]);
  const activeCount = Object.values(filters).filter(Boolean).length;
  const minMaxInvalid =
    !!filters.minPrice &&
    !!filters.maxPrice &&
    Number(filters.minPrice) > Number(filters.maxPrice);
  const dateInvalid =
    !!filters.dateFrom && !!filters.dateTo && filters.dateFrom > filters.dateTo;
  const set = (key: keyof EventFilters, value: string) =>
    onChange({ ...filters, [key]: value || undefined });
  return (
    <section className="filter-panel" aria-label="Search and filter events">
      <div className="filter-heading">
        <div>
          <SlidersHorizontal size={17} />
          <strong>Find your event</strong>
          {activeCount > 0 && (
            <span className="filter-count">{activeCount}</span>
          )}
        </div>
        <button
          className="filter-toggle"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
        >
          {expanded ? "Hide filters" : "Filters"}
          <ChevronDown size={16} />
        </button>
      </div>
      <div className={`filter-fields ${expanded ? "expanded" : ""}`}>
        <label className="filter-name">
          Event name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Search events"
          />
        </label>
        <label className="filter-venue">
          Venue
          <input
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="City or venue"
          />
        </label>
        <label>
          Category
          <select
            value={filters.category ?? ""}
            onChange={(e) => set("category", e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category[0] + category.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            type="date"
            value={filters.dateFrom ?? ""}
            onChange={(e) => set("dateFrom", e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={filters.dateTo ?? ""}
            onChange={(e) => set("dateTo", e.target.value)}
          />
        </label>
        <label>
          Min price
          <input
            type="number"
            min="0"
            value={filters.minPrice ?? ""}
            onChange={(e) => set("minPrice", e.target.value)}
            placeholder="₹ 0"
          />
        </label>
        <label>
          Max price
          <input
            type="number"
            min="0"
            value={filters.maxPrice ?? ""}
            onChange={(e) => set("maxPrice", e.target.value)}
            placeholder="No limit"
          />
        </label>
      </div>
      {minMaxInvalid && (
        <p className="filter-error" role="alert">
          Minimum price must be less than or equal to maximum price.
        </p>
      )}
      {dateInvalid && (
        <p className="filter-error" role="alert">
          Start date must be before end date.
        </p>
      )}
      {activeCount > 0 && (
        <button className="clear-filters" type="button" onClick={onClear}>
          Clear filters <X size={14} />
        </button>
      )}
    </section>
  );
}
