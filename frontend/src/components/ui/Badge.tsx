import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '../../lib/cn';

/** Small label. `tone` carries meaning (never colour alone: the text says it too);
 * `variant` is soft (default), solid or outline; `pill` makes it fully rounded. */
const badgeVariants = cva('inline-flex items-center gap-1 px-2 text-xs font-medium leading-5', {
  variants: {
    tone: {
      neutral: '',
      info: '',
      success: '',
      warning: '',
      danger: '',
      accent: '',
    },
    variant: { soft: '', solid: '', outline: 'border bg-surface' },
    pill: { true: 'rounded-full', false: 'rounded-sm' },
  },
  compoundVariants: [
    { variant: 'soft', tone: 'neutral', className: 'bg-surface-2 text-fg-muted' },
    { variant: 'soft', tone: 'info', className: 'bg-info-soft text-info' },
    { variant: 'soft', tone: 'success', className: 'bg-success-soft text-success' },
    { variant: 'soft', tone: 'warning', className: 'bg-warning-soft text-warning' },
    { variant: 'soft', tone: 'danger', className: 'bg-danger-soft text-danger' },
    { variant: 'soft', tone: 'accent', className: 'bg-accent-soft text-accent-on-soft' },
    { variant: 'solid', tone: 'neutral', className: 'bg-fg-muted text-surface' },
    { variant: 'solid', tone: 'info', className: 'bg-info text-accent-fg' },
    { variant: 'solid', tone: 'success', className: 'bg-success text-accent-fg' },
    { variant: 'solid', tone: 'warning', className: 'bg-warning text-accent-fg' },
    { variant: 'solid', tone: 'danger', className: 'bg-danger text-accent-fg' },
    { variant: 'solid', tone: 'accent', className: 'bg-accent text-accent-fg' },
    { variant: 'outline', tone: 'neutral', className: 'border-line-strong text-fg-muted' },
    { variant: 'outline', tone: 'info', className: 'border-info/40 text-info' },
    { variant: 'outline', tone: 'success', className: 'border-success/40 text-success' },
    { variant: 'outline', tone: 'warning', className: 'border-warning/40 text-warning' },
    { variant: 'outline', tone: 'danger', className: 'border-danger-border/50 text-danger' },
    { variant: 'outline', tone: 'accent', className: 'border-accent-border text-accent-on-soft' },
  ],
  defaultVariants: { tone: 'neutral', variant: 'soft', pill: false },
});

export function Badge({
  className,
  tone,
  variant,
  pill,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone, variant, pill }), className)} {...props} />;
}

/** Count bubble used in column headers and sidebars. */
export function Count({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn('rounded-full bg-surface-2 px-2 text-xs font-medium text-fg-muted', className)}
    >
      {children}
    </span>
  );
}
