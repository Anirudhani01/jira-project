import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';

const tones = {
  info: { box: 'border-info/30 bg-info-soft', icon: 'text-info', Icon: Info },
  success: { box: 'border-success/30 bg-success-soft', icon: 'text-success', Icon: CheckCircle2 },
  warning: { box: 'border-warning/30 bg-warning-soft', icon: 'text-warning', Icon: AlertTriangle },
  danger: {
    box: 'border-danger-border/40 bg-danger-soft',
    icon: 'text-danger-border',
    Icon: AlertCircle,
  },
} as const;

/** Inline system message (info, success, warning, error). An icon and the title carry the
 * meaning, not colour alone. `role="alert"` only for errors that need to interrupt. */
export function Alert({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof tones;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { box, icon, Icon } = tones[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-lg border p-3 text-sm', box, className)}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', icon)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-fg">{title}</p>
        {children ? <div className="mt-0.5 text-fg-muted">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
