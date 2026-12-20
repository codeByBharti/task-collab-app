import { Loader2 } from 'lucide-react';

const SIZES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export default function Spinner({
  size = 'md',
  label,
  fullScreen = false,
  className = '',
}) {
  const content = (
    <div className={`flex flex-col items-center justify-center gap-2.5 ${className}`}>
      <Loader2
        className={`${SIZES[size] || SIZES.md} animate-spin text-blue-600`}
        aria-hidden="true"
      />
      {label && <p className="text-sm text-slate-500">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] p-6">
        {content}
      </div>
    );
  }

  return content;
}
