import { Slot as SlotPrimitive } from 'radix-ui';
import { AnimateIcon } from '@animate-ui/react/icons';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';

import { cn } from '../../lib/cn';
import { Loader2 } from '../icons';

/** Variants (see /__design): primary, secondary (outlined), subtle (filled, quiet), ghost,
 * danger (destructive) and link. Every variant has hover, focus (global ring), active
 * (pressed), disabled and, through `loading`, a busy state. */
export const buttonVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-accent-fg shadow-sm hover:bg-accent-hover active:bg-accent-hover',
        secondary:
          'border border-control bg-surface text-fg hover:bg-surface-hover active:bg-surface-2',
        subtle: 'bg-surface-2 text-fg hover:bg-line active:bg-line-strong',
        ghost: 'text-fg-muted hover:bg-surface-hover hover:text-fg active:bg-surface-2',
        danger: 'bg-danger text-accent-fg shadow-sm hover:opacity-90 active:opacity-100',
        link: 'text-link underline-offset-2 hover:underline',
      },
      size: { sm: 'h-7 px-3 text-sm', md: 'h-8 px-3 text-sm', lg: 'h-10 px-4 text-sm' },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a router `Link`) with button styling. */
  asChild?: boolean;
  /** Busy: shows a spinner, sets aria-busy and blocks further clicks (no double submits). */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, loading = false, type = 'button', ...props },
  ref,
) {
  const Component = asChild ? SlotPrimitive.Root : 'button';
  // Hovering anywhere on the button plays its icon's animation (icons from components/icons).
  // The busy state renders through the same wrapper so the element (and focus) survives the
  // switch between busy and ready.
  if (loading && !asChild) {
    const { children, disabled, ...rest } = props;
    return (
      <AnimateIcon animateOnHover asChild>
        <button
          ref={ref}
          type={type}
          className={cn(buttonVariants({ variant, size }), className)}
          disabled={disabled ?? true}
          aria-busy="true"
          {...rest}
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {children}
        </button>
      </AnimateIcon>
    );
  }
  return (
    <AnimateIcon animateOnHover asChild>
      <Component
        ref={ref}
        {...(asChild ? {} : { type })}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    </AnimateIcon>
  );
});

/** Square icon-only button; `label` is the accessible name (and tooltip source). */
export const IconButton = forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, 'children'> & { label: string; children: React.ReactNode }
>(function IconButton({ label, className, size = 'md', children, ...props }, ref) {
  return (
    <Button
      ref={ref}
      aria-label={label}
      variant="ghost"
      size={size}
      className={cn(size === 'sm' ? 'w-7 px-0' : 'w-8 px-0', className)}
      {...props}
    >
      {children}
    </Button>
  );
});
