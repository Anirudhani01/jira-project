import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '../../lib/cn';
import { Button } from './Button';

/** White surface, thin border, 12px radius, subtle shadow. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-lg border border-line bg-surface shadow-sm', className)}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-surface-2', className)} />
  );
}

const statTone = {
  accent: 'bg-accent-soft text-accent-on-soft',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
  neutral: 'bg-surface-2 text-fg-muted',
} as const;

/** One headline number on a white card with a coloured icon circle (colour is decoration:
 * the label carries the meaning). Values must come from real data. */
export function StatTile({
  label,
  value,
  icon,
  tone = 'accent',
  note,
  className,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: keyof typeof statTone;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex min-h-[5.5rem] items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[0_6px_18px_rgb(16_24_40/0.08)]',
        className,
      )}
    >
      <span
        className={cn('grid size-10 shrink-0 place-items-center rounded-full', statTone[tone])}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-support text-fg-subtle">{label}</p>
        <p className="text-2xl font-semibold leading-tight tabular-nums text-fg">{value}</p>
        {note ? <p className="mt-0.5 text-xs text-fg-subtle">{note}</p> : null}
      </div>
    </div>
  );
}

/** Explains an empty screen and offers the next step. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void } | { label: string; to: string };
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="mb-1 grid size-10 place-items-center rounded-full bg-surface-2 text-fg-subtle">
          {icon}
        </div>
      ) : null}
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      {description ? <p className="max-w-sm text-sm text-fg-muted">{description}</p> : null}
      {action ? (
        'to' in action ? (
          <Button variant="primary" className="mt-2" asChild>
            <Link to={action.to}>{action.label}</Link>
          </Button>
        ) : (
          <Button variant="primary" onClick={action.onClick} className="mt-2">
            {action.label}
          </Button>
        )
      ) : null}
    </div>
  );
}
