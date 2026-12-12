import { Link } from 'react-router-dom';
import { LogOut, ShieldAlert, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AlreadySignedInCardProps {
  actionLabel: string;
}

export function AlreadySignedInCard({ actionLabel }: AlreadySignedInCardProps) {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const dashboardPath = user.role === 'ORGANIZER' ? '/organizer' : '/bookings';
  const dashboardLabel = user.role === 'ORGANIZER' ? 'Open Organizer Studio' : 'View My Bookings';

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
        <ShieldAlert className="h-6 w-6" />
      </div>

      <div className="mt-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">You&apos;re already signed in</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Please log out of your current session before {actionLabel}.
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <UserCheck className="h-5 w-5 shrink-0 text-indigo-600" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
        <span className="ml-2 shrink-0 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {user.role}
        </span>
      </div>

      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700"
        >
          <LogOut className="h-4 w-4" />
          <span>Log out &amp; switch account</span>
        </button>

        <Link
          to={dashboardPath}
          className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          {dashboardLabel}
        </Link>
      </div>
    </div>
  );
}
