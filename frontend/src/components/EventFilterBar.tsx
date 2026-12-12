import { ArrowUpDown, Check, Filter, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { isEventPast } from '../lib/format';
import type { EventItem } from '../types/api';
import { FilterDropdown, type FilterDropdownOption } from './FilterDropdown';

export type PriceRangeFilter = 'ALL' | 'UNDER_500' | '500_TO_1500' | '1500_PLUS';

export type EventSortOption = 'date_asc' | 'price_asc' | 'price_desc' | 'seats_desc';

export interface EventFilterState {
  category: string;
  priceRange: PriceRangeFilter;
  availableOnly: boolean;
  sortBy: EventSortOption;
}

export const DEFAULT_EVENT_FILTERS: EventFilterState = {
  category: 'ALL',
  priceRange: 'ALL',
  availableOnly: false,
  sortBy: 'date_asc',
};

export const PRICE_RANGE_OPTIONS: ReadonlyArray<{
  value: PriceRangeFilter;
  label: string;
}> = [
  { value: 'ALL', label: 'Any Price' },
  { value: 'UNDER_500', label: 'Under ₹500' },
  { value: '500_TO_1500', label: '₹500–₹1,500' },
  { value: '1500_PLUS', label: '₹1,500+' },
];

export const SORT_OPTIONS: ReadonlyArray<{
  value: EventSortOption;
  label: string;
}> = [
  { value: 'date_asc', label: 'Date: Soonest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'seats_desc', label: 'Seats: Most Available' },
];

export interface CategoryOption {
  value: string;
  label: string;
}

export function toTitleCase(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Extracts deduplicated, title-cased category options sorted alphabetically.
 */
export function buildCategoryOptions(events: ReadonlyArray<EventItem>): CategoryOption[] {
  const seen = new Map<string, string>();
  for (const ev of events) {
    const normalized = ev.category.trim().toLowerCase();
    if (normalized && !seen.has(normalized)) {
      seen.set(normalized, toTitleCase(ev.category));
    }
  }
  return Array.from(seen.entries())
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function matchesPriceRange(price: number, range: PriceRangeFilter): boolean {
  switch (range) {
    case 'UNDER_500':
      return price < 500;
    case '500_TO_1500':
      return price >= 500 && price <= 1500;
    case '1500_PLUS':
      return price > 1500;
    case 'ALL':
    default:
      return true;
  }
}

/**
 * Applies category, INR price range, future-availability, and sort rules to an event list.
 */
export function filterAndSortEvents(
  events: ReadonlyArray<EventItem>,
  filters: EventFilterState
): EventItem[] {
  const nowMs = Date.now();

  const filtered = events.filter((ev) => {
    if (
      filters.category !== 'ALL' &&
      ev.category.trim().toLowerCase() !== filters.category
    ) {
      return false;
    }

    if (!matchesPriceRange(ev.ticketPrice, filters.priceRange)) {
      return false;
    }

    if (filters.availableOnly) {
      const eventTimeMs = new Date(ev.dateTime).getTime();
      if (Number.isNaN(eventTimeMs) || isEventPast(ev.dateTime, nowMs) || ev.availableSeats <= 0) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'price_asc':
        return a.ticketPrice - b.ticketPrice;
      case 'price_desc':
        return b.ticketPrice - a.ticketPrice;
      case 'seats_desc':
        return b.availableSeats - a.availableSeats;
      case 'date_asc':
      default:
        return new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
    }
  });
}

interface EventFilterBarProps {
  categories: ReadonlyArray<CategoryOption>;
  filters: EventFilterState;
  onChange: (next: EventFilterState) => void;
  onResetAll: () => void;
}

export function EventFilterBar({
  categories,
  filters,
  onChange,
  onResetAll,
}: EventFilterBarProps) {
  const activeCategoryLabel =
    categories.find((cat) => cat.value === filters.category)?.label ??
    toTitleCase(filters.category);

  const activePriceLabel = PRICE_RANGE_OPTIONS.find(
    (opt) => opt.value === filters.priceRange
  )?.label;

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];

  if (filters.category !== 'ALL') {
    activeChips.push({
      key: 'category',
      label: `Category: ${activeCategoryLabel}`,
      onRemove: () => onChange({ ...filters, category: 'ALL' }),
    });
  }

  if (filters.priceRange !== 'ALL' && activePriceLabel) {
    activeChips.push({
      key: 'priceRange',
      label: `Price: ${activePriceLabel}`,
      onRemove: () => onChange({ ...filters, priceRange: 'ALL' }),
    });
  }

  if (filters.availableOnly) {
    activeChips.push({
      key: 'availableOnly',
      label: 'Available Only',
      onRemove: () => onChange({ ...filters, availableOnly: false }),
    });
  }

  const categoryDropdownOptions: FilterDropdownOption[] = [
    { value: 'ALL', label: 'All Categories' },
    ...categories,
  ];

  const hasActiveFilters = activeChips.length > 0;

  return (
    <div className="mb-6 space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
          </div>

          <FilterDropdown
            id="filter-category"
            ariaLabel="Filter by category"
            value={filters.category}
            options={categoryDropdownOptions}
            onChange={(category) => onChange({ ...filters, category })}
            isActive={filters.category !== 'ALL'}
            minMenuWidthClass="min-w-[11.5rem]"
          />

          <FilterDropdown
            id="filter-price"
            ariaLabel="Filter by price range"
            value={filters.priceRange}
            options={PRICE_RANGE_OPTIONS}
            onChange={(priceRange) => onChange({ ...filters, priceRange })}
            isActive={filters.priceRange !== 'ALL'}
            minMenuWidthClass="min-w-[11.5rem]"
          />

          <button
            type="button"
            aria-pressed={filters.availableOnly}
            onClick={() => onChange({ ...filters, availableOnly: !filters.availableOnly })}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/25 ${
              filters.availableOnly
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {filters.availableOnly ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Filter className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span>Available Only</span>
          </button>
        </div>

        <div className="flex items-center gap-2 lg:shrink-0">
          <label
            htmlFor="sort-events"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <span>Sort by</span>
          </label>
          <FilterDropdown
            id="sort-events"
            ariaLabel="Sort events"
            value={filters.sortBy}
            options={SORT_OPTIONS}
            onChange={(sortBy) => onChange({ ...filters, sortBy })}
            align="right"
            minMenuWidthClass="min-w-[13.5rem]"
          />
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label} filter`}
                className="rounded-full p-0.5 text-indigo-500 transition-colors hover:bg-indigo-100 hover:text-indigo-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset all</span>
          </button>
        </div>
      )}
    </div>
  );
}
