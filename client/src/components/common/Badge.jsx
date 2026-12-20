import {
  PRIORITY_BADGE_MAP,
  ROLE_BADGE_MAP,
  STATUS_BADGE_MAP,
} from '../../utils/constants';

const VARIANTS = {
  neutral:
    'bg-slate-100 text-slate-700 ring-slate-200',
  primary:
    'bg-blue-50 text-blue-700 ring-blue-200',
  info:
    'bg-sky-50 text-sky-700 ring-sky-200',
  success:
    'bg-emerald-50 text-emerald-700 ring-emerald-200',
  warning:
    'bg-amber-50 text-amber-700 ring-amber-200',
  danger:
    'bg-rose-50 text-rose-700 ring-rose-200',
};

export default function Badge({
  variant,
  status,
  priority,
  role,
  children,
  className = '',
}) {
  let resolvedVariant = variant || 'neutral';
  let content = children;

  if (status && STATUS_BADGE_MAP[status]) {
    resolvedVariant = variant || STATUS_BADGE_MAP[status].variant;
    content = children ?? STATUS_BADGE_MAP[status].label;
  } else if (priority && PRIORITY_BADGE_MAP[priority]) {
    resolvedVariant = variant || PRIORITY_BADGE_MAP[priority].variant;
    content = children ?? PRIORITY_BADGE_MAP[priority].label;
  } else if (role && ROLE_BADGE_MAP[role]) {
    resolvedVariant = variant || ROLE_BADGE_MAP[role].variant;
    content = children ?? ROLE_BADGE_MAP[role].label;
  }

  return (
    <span
      className={[
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        VARIANTS[resolvedVariant] || VARIANTS.neutral,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {content}
    </span>
  );
}
