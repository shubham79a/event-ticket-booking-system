import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, bookingsApi } from '../lib/api';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../lib/format';
import type { BookingItem } from '../types/api';

export function MyBookingsPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [endpointUnavailable, setEndpointUnavailable] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setEndpointUnavailable(false);
    try {
      const list = await bookingsApi.listMy();
      setBookings(list);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 501)) {
        setEndpointUnavailable(true);
      } else {
        setError(extractErrorMessage(err, 'Unable to load your bookings'));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadBookings();
    } else {
      setIsLoading(false);
    }
  }, [user, loadBookings]);

  const handleCancel = async (bookingId: string) => {
    setCancelError(null);
    setCancellingId(bookingId);
    try {
      const updated = await bookingsApi.cancel(bookingId);
      setBookings((prev) =>
        prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
      );
    } catch (err) {
      setCancelError(extractErrorMessage(err, 'Unable to cancel booking'));
    } finally {
      setCancellingId(null);
    }
  };

  if (authLoading) {
    return <div className="h-48 animate-pulse rounded-3xl bg-white p-8" />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <Ticket className="mx-auto h-10 w-10 text-indigo-600" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Sign in to view bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Log in to see your reserved tickets and manage cancellations.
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">
          View your upcoming reservations and cancel tickets if plans change.
        </p>
      </div>

      {cancelError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{cancelError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : endpointUnavailable ? (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
          <h2 className="mt-3 text-lg font-semibold text-amber-950">
            Bookings service not enabled yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-amber-800">
            The backend endpoint <code className="font-mono">GET /api/bookings/my</code> is not
            mounted yet. Once enabled, all your confirmed and cancelled bookings will appear here.
          </p>
          <Link
            to="/events"
            className="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Browse Events
          </Link>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and reserve your seats.
          </p>
          <Link
            to="/events"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'CANCELLED';
            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isCancelled
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      Booked {formatDateTime(booking.bookedAt)}
                    </span>
                  </div>

                  <Link
                    to={`/events/${booking.eventId}`}
                    className="block text-lg font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {booking.event?.name || `Event ${booking.eventId}`}
                  </Link>

                  {booking.event && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {formatDateTime(booking.event.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {booking.event.venue}
                      </span>
                    </div>
                  )}

                  <p className="text-sm font-medium text-slate-800">
                    {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} &middot; Total{' '}
                    {formatCurrency(Number(booking.totalPrice))}
                  </p>
                </div>

                {!isCancelled && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => void handleCancel(booking.id)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
