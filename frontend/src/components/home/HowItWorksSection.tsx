import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../types/api';

export function HowItWorksSection() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pendingRoleSwitch, setPendingRoleSwitch] = useState<Role | null>(null);

  const handleConfirmSwitch = () => {
    const targetRole = pendingRoleSwitch;
    setPendingRoleSwitch(null);
    logout();
    navigate(targetRole === 'ORGANIZER' ? '/register?role=ORGANIZER' : '/login');
  };

  return (
    <>
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <div>
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              For Attendees
            </span>
            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Find experiences and reserve seats fast
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>Filter live events by keyword or venue on the Events page.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>Check real-time seat counts and pick your ticket quantity.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>Track and cancel reservations anytime in My Bookings.</span>
              </li>
            </ul>
          </div>

          {user?.role === 'ORGANIZER' ? (
            <button
              type="button"
              onClick={() => setPendingRoleSwitch('ATTENDEE')}
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Switch to Attendee Account
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/events"
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Browse Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-900 p-7 text-white shadow-sm">
          <div>
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              For Organizers
            </span>
            <h3 className="mt-4 text-xl font-bold text-white">
              Launch and manage your event lineup
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Create events with custom event codes, pricing, and seat capacity.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Update event schedules, venues, or capacity from Organizer Studio.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Remove cancelled events cleanly with ownership enforcement.</span>
              </li>
            </ul>
          </div>

          {user?.role === 'ORGANIZER' ? (
            <Link
              to="/organizer"
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-indigo-300 hover:text-white"
            >
              Open Organizer Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : user?.role === 'ATTENDEE' ? (
            <button
              type="button"
              onClick={() => setPendingRoleSwitch('ORGANIZER')}
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-indigo-300 hover:text-white"
            >
              Switch to Organizer Account
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/register?role=ORGANIZER"
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-indigo-300 hover:text-white"
            >
              Create an Organizer Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </section>

      {pendingRoleSwitch && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-switch-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div>
                <h3 id="role-switch-title" className="text-lg font-bold text-slate-900">
                  Log out to switch roles?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  You are currently signed in as{' '}
                  <span className="font-semibold text-slate-900">{user.name}</span> ({user.role}).
                  To continue as an{' '}
                  <span className="font-semibold text-slate-900">{pendingRoleSwitch}</span>, you
                  need to log out first.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingRoleSwitch(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={handleConfirmSwitch}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out &amp; Continue</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
