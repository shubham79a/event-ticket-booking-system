import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Ticket,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, bookingsApi, eventsApi } from '../lib/api';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../lib/format';
import type { EventItem } from '../types/api';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tickets, setTickets] = useState(1);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [endpointDisabledNotice, setEndpointDisabledNotice] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await eventsApi.getById(id);
      setEvent(data);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Unable to load event details'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!event) return;

    setBookingError(null);
    setEndpointDisabledNotice(null);
    setBookingSuccess(null);
    setIsBooking(true);

    try {
      const booking = await bookingsApi.create({
        eventId: event.id,
        tickets,
      });
      setBookingSuccess(
        `Booking confirmed for ${booking.tickets} ticket(s)! Total: ${formatCurrency(
          Number(booking.totalPrice)
        )}.`
      );
      await loadEvent();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 501)) {
        setEndpointDisabledNotice(
          'The booking endpoint (POST /api/bookings) is not enabled on the backend yet. Please try again once booking routes are activated.'
        );
      } else {
        setBookingError(extractErrorMessage(err, 'Unable to complete booking'));
      }
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200" />
        <div className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white p-8" />
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-base font-semibold text-rose-900">{loadError || 'Event not found'}</p>
        <Link
          to="/events"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
      </div>
    );
  }

  const maxSelectable = Math.min(10, event.availableSeats);
  const isSoldOut = event.availableSeats <= 0;
  const totalAmount = event.ticketPrice * tickets;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {event.category}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-600">
              {event.eventCode}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {event.name}
          </h1>

          <dl className="mt-6 space-y-4 border-t border-slate-100 pt-6 text-sm">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="font-medium text-slate-500">Date &amp; Time</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {formatDateTime(event.dateTime)}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="font-medium text-slate-500">Venue</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{event.venue}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <dt className="font-medium text-slate-500">Seat Availability</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {event.availableSeats} of {event.totalSeats} seats remaining
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
            <span className="text-sm font-medium text-slate-500">Price per ticket</span>
            <span className="text-2xl font-bold text-slate-900">
              {event.ticketPrice === 0 ? 'Free' : formatCurrency(event.ticketPrice)}
            </span>
          </div>

          {isSoldOut ? (
            <div className="mt-6 rounded-2xl bg-rose-50 p-4 text-center text-sm font-medium text-rose-800">
              This event is currently sold out.
            </div>
          ) : !user ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-slate-600">
                Sign in to your account to reserve seats for this event.
              </p>
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Ticket className="h-4 w-4" />
                Login to Book
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBook} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="ticket-quantity"
                  className="block text-sm font-medium text-slate-700"
                >
                  Number of seats
                </label>
                <select
                  id="ticket-quantity"
                  value={tickets}
                  onChange={(e) => setTickets(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {Array.from({ length: maxSelectable }, (_, idx) => idx + 1).map((qty) => (
                    <option key={qty} value={qty}>
                      {qty} {qty === 1 ? 'seat' : 'seats'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <span className="text-slate-600">Total</span>
                <span className="text-lg font-bold text-slate-900">
                  {totalAmount === 0 ? 'Free' : formatCurrency(totalAmount)}
                </span>
              </div>

              {endpointDisabledNotice && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>{endpointDisabledNotice}</p>
                </div>
              )}

              {bookingError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <p>{bookingError}</p>
                </div>
              )}

              {bookingSuccess && (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <p>{bookingSuccess}</p>
                  </div>
                  <Link
                    to="/bookings"
                    className="inline-block font-semibold text-emerald-700 underline"
                  >
                    View My Bookings →
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={isBooking}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Ticket className="h-4 w-4" />
                {isBooking ? 'Confirming...' : `Confirm Booking (${tickets})`}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
