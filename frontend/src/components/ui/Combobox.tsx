import { Combobox as Primitive } from '@animate-ui/react/primitives/base-ui/combobox';
import { useId, useRef, useState, type ReactNode, type Ref } from 'react';

import { cn } from '../../lib/cn';
import { ChevronsUpDown, X } from '../icons';

export interface ComboOption {
  value: string;
  label: string;
  /** Secondary text shown after the label (e.g. an issue summary or an email). */
  description?: string;
  icon?: ReactNode;
  /** Extra words that match when searching (client-side filtering only). */
  keywords?: string[];
}

interface BaseProps {
  /** Visible label and accessible name. */
  label: string;
  options: ComboOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  error?: string | null;
  /** Server-side search: when set, options are shown as given (no client filtering) and the
   * typed text is reported so the caller can fetch matches. */
  onSearch?: (query: string) => void;
  loading?: boolean;
  className?: string;
  /** `field` (default): bordered form control. `quiet`: borderless until hovered, for
   * property panels where every value is an inline control (issue Details). */
  appearance?: 'field' | 'quiet';
  /** Lets a form focus the control when it holds the first invalid value. */
  triggerRef?: Ref<HTMLButtonElement>;
}
interface SingleProps extends BaseProps {
  multiple?: false;
  value: string | null;
  onChange: (value: string | null) => void;
  /** Adds a first row that clears the value (e.g. "Unassigned"). */
  clearLabel?: string;
}
interface MultiProps extends BaseProps {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
}
export type ComboboxProps = SingleProps | MultiProps;

const CLEAR = '__clear__';

/** Forwards the trigger element to a caller's ref (object or callback). */
function assignRef(ref: Ref<HTMLButtonElement> | undefined, node: HTMLButtonElement | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) (ref as { current: HTMLButtonElement | null }).current = node;
}

function matches(option: ComboOption, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [option.label, option.description ?? '', ...(option.keywords ?? [])].some((text) =>
    text.toLowerCase().includes(q),
  );
}

/** Searchable picker (single or multi). The trigger is a `combobox` button named by its label;
 * the list opens with a search box and is a `listbox` with keyboard navigation. Animated with
 * Animate UI (Base UI): the list fades and scales in, rows stagger, the highlight glides and the
 * check draws itself; still under reduced motion. Multiple choice shows removable chips. */
export function Combobox({ triggerRef, ...props }: ComboboxProps) {
  const {
    label,
    options,
    disabled,
    error,
    onSearch,
    loading,
    className,
    appearance = 'field',
  } = props;
  const clearLabel = props.multiple ? undefined : props.clearLabel;
  const [open, setOpen] = useState(false);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const labelId = useId();
  const valueId = useId();
  const errorId = useId();
  const byValue = new Map(options.map((o) => [o.value, o]));
  const selected = props.multiple ? props.value : props.value ? [props.value] : [];
  const chosen = selected.map((value) => byValue.get(value)).filter((o): o is ComboOption => !!o);

  const items = [...(clearLabel ? [CLEAR] : []), ...options.map((o) => o.value)];
  const toLabel = (value: string) =>
    value === CLEAR ? (clearLabel ?? '') : (byValue.get(value)?.label ?? value);
  const filter = onSearch
    ? null
    : (value: string, query: string) =>
        value === CLEAR
          ? (clearLabel ?? '').toLowerCase().includes(query.trim().toLowerCase())
          : matches(byValue.get(value) ?? { value, label: value }, query);

  const summary = props.multiple
    ? chosen.length === 0
      ? (props.placeholder ?? 'None')
      : chosen.map((o) => o.label).join(', ')
    : (chosen[0]?.label ?? clearLabel ?? props.placeholder ?? 'None');

  const setButton = (node: HTMLButtonElement | null) => {
    buttonRef.current = node;
    assignRef(triggerRef, node);
  };

  const onOpenChange = (next: boolean) => {
    // Inside a modal dialog, render the list in the dialog so its focus trap allows typing.
    if (next) setContainer(buttonRef.current?.closest<HTMLElement>('[role="dialog"]') ?? null);
    setOpen(next);
  };

  const trigger = (
    <Primitive.Trigger
      ref={setButton}
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-labelledby={`${labelId} ${valueId}`}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      disabled={disabled}
      className={cn(
        'flex h-8 min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-3 text-left text-sm disabled:opacity-60',
        props.multiple && 'focus-visible:outline-none',
        props.multiple && chosen.length > 0 && 'h-7 border-0 bg-transparent px-1',
      )}
    >
      <span
        id={valueId}
        className={cn(
          'flex min-w-0 items-center gap-2',
          props.multiple && chosen.length > 0 && 'sr-only',
        )}
      >
        {!props.multiple && chosen[0]?.icon ? chosen[0].icon : null}
        <span className={cn('truncate', chosen.length === 0 && !clearLabel && 'text-fg-subtle')}>
          {summary}
        </span>
      </span>
      <ChevronsUpDown className="ml-auto size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
    </Primitive.Trigger>
  );

  const frame = cn(
    'flex w-full min-w-0 items-center rounded-md text-sm',
    appearance === 'quiet'
      ? 'border border-transparent hover:bg-surface-hover data-[open]:bg-surface-hover'
      : 'border border-control bg-surface hover:border-fg-subtle',
    error && 'border-danger-border',
    disabled && 'opacity-60',
  );

  const root = props.multiple ? (
    <Primitive.Root<string, true>
      multiple
      items={items}
      value={props.value}
      onValueChange={(next) => {
        props.onChange([...next]);
      }}
      itemToStringLabel={toLabel}
      filter={filter}
      autoHighlight
      open={open}
      onOpenChange={onOpenChange}
      disabled={disabled}
      {...(onSearch
        ? {
            onInputValueChange: (q: string) => {
              onSearch(q);
            },
          }
        : {})}
    >
      <div
        className={cn(
          frame,
          'min-h-8 flex-wrap gap-1 p-0.5 has-[[role=combobox]:focus-visible]:outline-2 has-[[role=combobox]:focus-visible]:outline-offset-2 has-[[role=combobox]:focus-visible]:outline-accent',
        )}
      >
        {chosen.length > 0 ? (
          <Primitive.Chips className="flex flex-wrap items-center gap-1">
            {chosen.map((option) => (
              <Primitive.Chip
                key={option.value}
                className="flex h-6 items-center gap-1 rounded bg-surface-2 pl-2 pr-0.5 text-xs font-medium text-fg"
              >
                {option.label}
                <Primitive.ChipRemove
                  aria-label={`Remove ${option.label}`}
                  className="grid size-5 place-items-center rounded text-fg-subtle hover:bg-line hover:text-fg"
                >
                  <X className="size-3" aria-hidden="true" />
                </Primitive.ChipRemove>
              </Primitive.Chip>
            ))}
          </Primitive.Chips>
        ) : null}
        {trigger}
      </div>
      <Popup container={container} {...popupProps()} />
    </Primitive.Root>
  ) : (
    <Primitive.Root<string>
      items={items}
      value={props.value ?? (clearLabel ? CLEAR : null)}
      onValueChange={(next) => {
        props.onChange(next === null || next === CLEAR ? null : next);
      }}
      itemToStringLabel={toLabel}
      filter={filter}
      autoHighlight
      open={open}
      onOpenChange={onOpenChange}
      disabled={disabled}
      {...(onSearch
        ? {
            onInputValueChange: (q: string) => {
              onSearch(q);
            },
          }
        : {})}
    >
      <div className={frame}>{trigger}</div>
      <Popup container={container} {...popupProps()} />
    </Primitive.Root>
  );

  function popupProps() {
    return {
      label,
      searchPlaceholder: props.searchPlaceholder ?? 'Search…',
      emptyText: loading ? 'Searching…' : (props.emptyText ?? 'No matches'),
      render: (value: string) => {
        if (value === CLEAR) {
          return (
            <>
              <X className="size-4 text-fg-subtle" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{clearLabel}</span>
            </>
          );
        }
        const option = byValue.get(value);
        return (
          <>
            {option?.icon}
            <span className="min-w-0 flex-1 truncate">
              {option?.label ?? value}
              {option?.description ? (
                <span className="ml-2 text-xs text-fg-muted">{option.description}</span>
              ) : null}
            </span>
          </>
        );
      },
    };
  }

  return (
    <div className={cn('space-y-1', className)}>
      <span id={labelId} className="block text-sm font-medium text-fg">
        {label}
      </span>
      {root}
      {error ? (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Popup({
  container,
  label,
  searchPlaceholder,
  emptyText,
  render,
}: {
  container: HTMLElement | null;
  label: string;
  searchPlaceholder: string;
  emptyText: string;
  render: (value: string) => ReactNode;
}) {
  return (
    <Primitive.Portal {...(container ? { container } : {})}>
      <Primitive.Positioner
        sideOffset={4}
        align="start"
        positionMethod={container ? 'fixed' : 'absolute'}
        className="z-50"
      >
        <Primitive.Popup
          data-combobox-popup=""
          className="w-[var(--anchor-width)] min-w-56 overflow-hidden rounded-lg border border-line bg-surface text-fg shadow-lg"
        >
          <div className="flex items-center border-b border-line px-2">
            <Primitive.Input
              aria-label={`Search ${label}`}
              placeholder={searchPlaceholder}
              className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-fg-subtle"
            />
          </div>
          <Primitive.Empty className="px-2 py-3 text-center text-sm text-fg-muted empty:hidden">
            {emptyText}
          </Primitive.Empty>
          <Primitive.List className="max-h-60 overflow-y-auto p-1 empty:p-0">
            {(value: string) => (
              <Primitive.Item
                key={value}
                value={value}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm data-[highlighted]:bg-surface-hover"
              >
                {render(value)}
                <Primitive.ItemIndicator className="ml-auto text-accent">
                  {/* A plain path: the indicator draws and erases it. */}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </Primitive.ItemIndicator>
              </Primitive.Item>
            )}
          </Primitive.List>
        </Primitive.Popup>
      </Primitive.Positioner>
    </Primitive.Portal>
  );
}
