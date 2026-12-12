import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarPlus,
  Pencil,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../lib/api';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  toDateTimeLocalValue,
} from '../lib/format';
import type { EventFormPayload, EventItem } from '../types/api';

interface FormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  totalSeats: string;
}

const EMPTY_FORM: FormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  dateTime: '',
  ticketPrice: '0',
  totalSeats: '100',
};

function eventToForm(event: EventItem): FormState {
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toDateTimeLocalValue(event.dateTime),
    ticketPrice: String(event.ticketPrice),
    totalSeats: String(event.totalSeats),
  };
}

export function OrganizerPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const all = await eventsApi.list();
      setEvents(all);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'ORGANIZER') {
      void loadEvents();
    } else {
      setIsLoading(false);
    }
  }, [user, loadEvents]);

  const myEvents = useMemo(
    () => (user ? events.filter((ev) => ev.organizerId === user.id) : []),
    [events, user]
  );

  if (authLoading) {
    return <div className="h-48 animate-pulse rounded-3xl bg-white p-8" />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-indigo-600" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Sign in required</h1>
        <p className="mt-1 text-sm text-slate-600">
          Please sign in with an ORGANIZER account to manage events.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  if (user.role !== 'ORGANIZER') {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="mt-3 text-xl font-bold text-amber-950">Organizer access only</h1>
        <p className="mt-1 text-sm text-amber-800">
          Your account role is <strong>{user.role}</strong>. Register an{' '}
          <strong>ORGANIZER</strong> account to create and manage events.
        </p>
        <Link
          to="/events"
          className="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Browse Events
        </Link>
      </div>
    );
  }

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setShowForm(true);
  };

  const openEditForm = (event: EventItem) => {
    setEditingId(event.id);
    setForm(eventToForm(event));
    setFormError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSaving(true);

    const payload: EventFormPayload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      totalSeats: Number(form.totalSeats),
    };

    try {
      if (editingId) {
        const updated = await eventsApi.update(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      } else {
        const created = await eventsApi.create(payload);
        setEvents((prev) => [...prev, created]);
      }
      closeForm();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to save event'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (event: EventItem) => {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) {
      return;
    }
    setActionError(null);
    setDeletingId(event.id);
    try {
      await eventsApi.remove(event.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== event.id));
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Unable to delete event'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organizer Studio</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, update, and manage events published under your organizer account.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          New Event
        </button>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{actionError}</span>
        </div>
      )}

      {showForm && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? 'Edit Event' : 'Create New Event'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 sm:col-span-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label htmlFor="ev-code" className="block text-sm font-medium text-slate-700">
                Event Code
              </label>
              <input
                id="ev-code"
                type="text"
                required
                value={form.eventCode}
                onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                placeholder="EVT-2026-01"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <input
                id="ev-category"
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Music, Tech, Workshop..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ev-name" className="block text-sm font-medium text-slate-700">
                Event Name
              </label>
              <input
                id="ev-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Summer Synthwave Night"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-venue" className="block text-sm font-medium text-slate-700">
                Venue
              </label>
              <input
                id="ev-venue"
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Grand Civic Hall"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-datetime" className="block text-sm font-medium text-slate-700">
                Date &amp; Time (future)
              </label>
              <input
                id="ev-datetime"
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-price" className="block text-sm font-medium text-slate-700">
                Ticket Price (₹)
              </label>
              <input
                id="ev-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-seats" className="block text-sm font-medium text-slate-700">
                Total Seats
              </label>
              <input
                id="ev-seats"
                type="number"
                min="1"
                step="1"
                required
                value={form.totalSeats}
                onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Event'}
              </button>
            </div>
          </form>
        </section>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {loadError}
        </div>
      ) : myEvents.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CalendarPlus className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">No events created yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Click &ldquo;New Event&rdquo; above to publish your first event.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {myEvents.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {ev.category}
                  </span>
                  <span className="font-mono text-xs text-slate-400">{ev.eventCode}</span>
                </div>
                <Link
                  to={`/events/${ev.id}`}
                  className="block line-clamp-1 text-lg font-semibold text-slate-900 hover:text-indigo-600"
                >
                  {ev.name}
                </Link>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600">
                  <span>{formatDateTime(ev.dateTime)}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="max-w-xs truncate" title={ev.venue}>
                    {ev.venue}
                  </span>
                  <span aria-hidden="true">&middot;</span>
                  <span>{ev.ticketPrice === 0 ? 'Free' : formatCurrency(ev.ticketPrice)}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span>
                    {ev.availableSeats}/{ev.totalSeats} seats left
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditForm(ev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={deletingId === ev.id}
                  onClick={() => void handleDelete(ev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {deletingId === ev.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
