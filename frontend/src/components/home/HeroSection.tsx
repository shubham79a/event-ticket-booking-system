import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function HeroSection() {
  const { user } = useAuth();

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1 text-xs font-semibold text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Event Ticketing &amp; Capacity Platform</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Sell out venues. Book seats in seconds.
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-indigo-100/90 sm:text-base">
            StagePass connects event organizers and attendees on one real-time platform—with live
            seat availability, instant booking management, and dedicated organizer controls.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-900 shadow-sm transition-colors hover:bg-indigo-50"
            >
              Explore Events
              <ArrowRight className="h-4 w-4" />
            </Link>

            {user?.role === 'ORGANIZER' ? (
              <Link
                to="/organizer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                Open Organizer Studio
              </Link>
            ) : user ? (
              <Link
                to="/bookings"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                My Bookings
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                Get Started Free
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-indigo-200">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Role-based access (Attendee &amp; Organizer)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck2 className="h-4 w-4 text-emerald-400" />
              Real-time seat tracking
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
                  <Ticket className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">Live Capacity Engine</p>
                  <p className="text-[11px] text-indigo-200">PostgreSQL + Prisma</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Active
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-950/40 p-3.5">
                <p className="text-xs text-indigo-200">Attendee Flow</p>
                <p className="mt-1 text-base font-bold text-white">Browse &amp; Book</p>
                <p className="mt-0.5 text-xs text-indigo-200/80">Filter by venue &amp; keyword</p>
              </div>
              <div className="rounded-xl bg-slate-950/40 p-3.5">
                <p className="text-xs text-indigo-200">Organizer Flow</p>
                <p className="mt-1 text-base font-bold text-white">Create &amp; Edit</p>
                <p className="mt-0.5 text-xs text-indigo-200/80">Full event CRUD studio</p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-slate-950/40 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-indigo-200">Instant Seat Sync</span>
                <span className="font-semibold text-white">availableSeats / totalSeats</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-3/4 rounded-full bg-indigo-400" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
