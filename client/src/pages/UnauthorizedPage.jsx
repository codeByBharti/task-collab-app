import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/common';

export default function UnauthorizedPage() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-rose-600">
        403
      </p>
      <h2 className="mt-1 text-xl font-bold text-slate-900">Not authorized</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        You don&apos;t have permission to view this page. Contact an administrator if you believe this is a mistake.
      </p>
      <Link to="/dashboard" className="mt-6">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
