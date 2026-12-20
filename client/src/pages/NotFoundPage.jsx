import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/common';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f3f6fb] px-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
        <Compass className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
        404
      </p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link to="/dashboard" className="mt-6">
        <Button>Go to dashboard</Button>
      </Link>
    </div>
  );
}
