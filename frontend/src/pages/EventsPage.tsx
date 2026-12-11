import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, CalendarSearch, MapPin, Search, Sparkles, X } from 'lucide-react';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../lib/api';
import { extractErrorMessage } from '../lib/format';
import type { EventItem } from '../types/api';

export function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [venue, setVenue] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async (filters: { search?: string; venue?: string }) => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await eventsApi.list(filters);
      setEvents(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents({});
  }, [loadEvents]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(events.map((ev) => ev.category.trim()).filter(Boolean)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [events]);

  const visibleEvents = useMemo(() => {
    if (selectedCategory === 'ALL') {
      return events;
    }
    return events.filter((ev) => ev.category.trim() === selectedCategory);
  }, [events, selectedCategory]);

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSelectedCategory('ALL');
    void loadEvents({ search, venue });
  };

  const handleClearFilters = () => {
    setSearch('');
    setVenue('');
    setSelectedCategory('ALL');
    void loadEvents({});
  };

  const hasFilters = Boolean(search.trim() || venue.trim() || selectedCategory !== 'ALL');

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl" />

        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-100 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-indigo-200" />
            <span>Live Events &amp; Experiences</span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Discover and book your next event
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-indigo-100/90 sm:text-base">
            Browse concerts, conferences, workshops, and community gatherings with real-time seat availability.
          </p>
        </div>

        <form
          onSubmit={handleFilterSubmit}
          className="relative mt-7 grid grid-cols-1 gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md sm:grid-cols-12"
        >
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, category, or code..."
              className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            />
          </div>

          <div className="relative sm:col-span-4">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Filter by venue..."
              className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            />
          </div>

          <div className="flex gap-2 sm:col-span-3">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition-colors hover:bg-indigo-50"
            >
              Search
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                aria-label="Clear filters"
                className="inline-flex items-center justify-center rounded-xl border border-white/30 px-3 py-2.5 text-white transition-colors hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Upcoming Events</h2>
            {!isLoading && (
              <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {visibleEvents.length}
              </span>
            )}
          </div>

          {user?.role === 'ORGANIZER' && (
            <Link
              to="/organizer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Create Event</span>
            </Link>
          )}
        </div>

        {!isLoading && categories.length > 1 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="h-5 w-24 rounded-full bg-slate-200" />
                <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
                <div className="mt-4 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-slate-100" />
                  <div className="h-4 w-1/2 rounded bg-slate-100" />
                  <div className="h-4 w-3/5 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p className="text-sm font-medium text-rose-800">{error}</p>
            <button
              type="button"
              onClick={() => void loadEvents({ search, venue })}
              className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
            >
              Try again
            </button>
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <CalendarSearch className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No events found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {hasFilters
                ? 'Try adjusting your search, category, or venue filter.'
                : 'There are no upcoming events published yet.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
