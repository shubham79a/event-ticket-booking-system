import { BarChart3, CalendarPlus, Filter, Lock, TicketCheck, Zap } from 'lucide-react';

const FEATURES = [
  {
    icon: Filter,
    title: 'Smart Event Discovery',
    description:
      'Search across event names, categories, event codes, and venues with instant backend filtering.',
  },
  {
    icon: TicketCheck,
    title: 'Seat-Aware Reservations',
    description:
      'View remaining capacity at a glance and select exact ticket quantities with live price totals.',
  },
  {
    icon: CalendarPlus,
    title: 'Organizer Studio',
    description:
      'Publish new events, adjust pricing or seat capacity, and manage your lineup from one dashboard.',
  },
  {
    icon: Lock,
    title: 'Secure Role-Based Auth',
    description:
      'JWT-authenticated sessions separating ATTENDEE booking flows from ORGANIZER management.',
  },
  {
    icon: Zap,
    title: 'Self-Service Cancellations',
    description:
      'Attendees can review all reservations in My Bookings and cancel confirmed tickets anytime.',
  },
  {
    icon: BarChart3,
    title: 'Consistent Capacity Guardrails',
    description:
      'Server-side validation prevents reducing total seats below already booked tickets.',
  },
];

export function FeaturesGrid() {
  return (
    <section className="space-y-6">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
          Platform Capabilities
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Everything needed to run live events
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Built as a clean, modular ticketing platform for both event hosts and ticket buyers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
