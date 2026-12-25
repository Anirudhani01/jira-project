import { AlertCircle } from 'lucide-react';
import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';

import { cn } from '../../lib/cn';

/** Shared look of text inputs, textareas and selects: one height, one border (3:1 on every
 * surface), the global focus ring, and the same error and disabled states. */
export const controlClass =
  'w-full rounded-md border border-control bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle hover:border-fg-subtle disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled aria-[invalid=true]:border-danger-border';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(controlClass, 'h-8', className)} {...props} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(controlClass, 'min-h-20 py-2', className)} {...props} />;
});

/** Error text under a field: icon plus message, so the state is not carried by colour alone. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1 text-xs text-danger">
      <AlertCircle className="mt-px size-3.5 shrink-0 text-danger-border" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/** Label + control + hint/error wired together with ids, for any single control. */
export function Field({
  label,
  hint,
  error,
  required = false,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  /** Shows a required marker after the label (the control itself sets `required`). */
  required?: boolean;
  children: (props: {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
  }) => ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className={cn('block text-sm font-medium text-fg', required && REQUIRED_MARK)}
      >
        {label}
      </label>
      {children({
        id,
        ...(note ? { 'aria-describedby': noteId } : {}),
        ...(error ? { 'aria-invalid': true } : {}),
      })}
      {error ? (
        <FieldError id={noteId}>{error}</FieldError>
      ) : hint ? (
        <p id={noteId} className="text-xs text-fg-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Visual required marker, drawn by CSS so it is not part of the label's text (screen
 * readers get "required" from the control itself). Add to a <label>'s classes. */
export const REQUIRED_MARK = "after:ml-0.5 after:text-danger after:content-['*']";
