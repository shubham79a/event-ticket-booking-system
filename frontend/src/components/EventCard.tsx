import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { formatCurrency, formatDateTime, isEventPast } from '../lib/format';
import type { EventItem } from '../types/api';

interface EventCardProps {
  event: EventItem;
}

const CATEGORY_ACCENTS = [
  'from-indigo-500 to-violet-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
];

function getCategoryAccent(category: string): string {
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
  }
  return CATEGORY_ACCENTS[hash % CATEGORY_ACCENTS.length];
}

export function EventCard({ event }: EventCardProps) {
  const isPast = isEventPast(event.dateTime);
  const isSoldOut = event.availableSeats <= 0;
  const seatRatio = event.totalSeats > 0 ? event.availableSeats / event.totalSeats : 0;
  const seatPercent = Math.max(0, Math.min(100, Math.round(seatRatio * 100)));
  const isLowSeats = !isPast && !isSoldOut && seatRatio <= 0.25;
  const accentGradient = getCategoryAccent(event.category);

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 ${
        isPast
          ? 'border-slate-200/80 bg-slate-50/70'
          : 'border-slate-200/90 bg-white hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg'
      }`}
    >
      <div
        className={`h-1.5 w-full ${isPast ? 'bg-slate-300' : `bg-gradient-to-r ${accentGradient}`}`}
      />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex-1 pb-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/10">
              {event.category}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500">
              {event.eventCode}
            </span>
          </div>

          <h3
            className={`mt-3 min-h-[3.5rem] text-lg font-bold tracking-tight line-clamp-2 transition-colors ${
              isPast ? 'text-slate-700' : 'text-slate-900 group-hover:text-indigo-700'
            }`}
          >
            {event.name}
          </h3>

          <div className="mt-4 space-y-2.5 text-sm text-slate-600">
            <p className="flex items-center gap-2.5">
              <Calendar
                className={`h-4 w-4 shrink-0 ${isPast ? 'text-slate-400' : 'text-indigo-500/80'}`}
              />
              <span>{formatDateTime(event.dateTime)}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin
                className={`h-4 w-4 shrink-0 ${isPast ? 'text-slate-400' : 'text-indigo-500/80'}`}
              />
              <span className="line-clamp-1">{event.venue}</span>
            </p>
          </div>

          <div className={`mt-4 rounded-xl p-3 ${isPast ? 'bg-slate-100/80' : 'bg-slate-50'}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-600">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                <strong className={!isPast && isSoldOut ? 'text-rose-600' : 'text-slate-900'}>
                  {event.availableSeats}
                </strong>
                <span>/ {event.totalSeats} seats left</span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  isPast
                    ? 'bg-slate-200/80 text-slate-600'
                    : isSoldOut
                      ? 'bg-rose-100 text-rose-700'
                      : isLowSeats
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {isPast
                  ? 'Event Ended'
                  : isSoldOut
                    ? 'Sold out'
                    : isLowSeats
                      ? 'Selling fast'
                      : 'Available'}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${
                  isPast
                    ? 'bg-slate-300'
                    : isSoldOut
                      ? 'bg-rose-500'
                      : isLowSeats
                        ? 'bg-amber-500'
                        : 'bg-indigo-600'
                }`}
                style={{ width: `${seatPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Ticket Price
            </p>
            <p className={`text-lg font-bold ${isPast ? 'text-slate-600' : 'text-slate-900'}`}>
              {event.ticketPrice === 0 ? 'Free' : formatCurrency(event.ticketPrice)}
            </p>
          </div>
          {isPast ? (
            <button
              type="button"
              disabled
              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400"
            >
              <span>Booking Closed</span>
            </button>
          ) : (
            <Link
              to={`/events/${event.id}`}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                isSoldOut
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
              }`}
            >
              <span>{isSoldOut ? 'View Details' : 'Book Tickets'}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
