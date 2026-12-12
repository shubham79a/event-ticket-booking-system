import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { user } = useAuth();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <Ticket className="h-4 w-4" />
              </span>
              <span>StagePass</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              Real-time event discovery, instant seat reservations, and dedicated organizer tools on
              one unified ticketing platform.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/" className="transition-colors hover:text-indigo-600">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/events" className="transition-colors hover:text-indigo-600">
                  Upcoming Events
                </Link>
              </li>
              {user && (
                <li>
                  <Link to="/bookings" className="transition-colors hover:text-indigo-600">
                    My Bookings
                  </Link>
                </li>
              )}
              {user?.role === 'ORGANIZER' && (
                <li>
                  <Link to="/organizer" className="transition-colors hover:text-indigo-600">
                    Organizer Studio
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {user ? (
                <>
                  <li className="text-slate-700">
                    Signed in as <span className="font-semibold">{user.name}</span>
                  </li>
                  <li>
                    <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {user.role}
                    </span>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="transition-colors hover:text-indigo-600">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="transition-colors hover:text-indigo-600">
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {currentYear} StagePass. All rights reserved.</p>
          <p>Built with React, Express, Prisma &amp; PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
