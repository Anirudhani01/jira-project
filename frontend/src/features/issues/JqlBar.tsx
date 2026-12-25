import { X } from '../../components/icons';
import { useRef, useState, type SyntheticEvent } from 'react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../lib/api/errors';

export const JQL_EXAMPLES = [
  'assignee = currentUser() AND statusCategory != Done',
  'priority IN (High, Highest) AND created >= -7d',
  'labels = bug AND sprint = openSprints()',
  'text ~ "login" ORDER BY updated DESC',
] as const;

/** The server's message for a query it could not run, with where it went wrong. */
export function queryProblem(error: unknown): { message: string; position: number | null } | null {
  if (!(error instanceof ApiError) || error.code !== 'invalid_query') return null;
  const first = error.fieldErrors[0];
  return {
    message: first?.message ?? error.detail ?? error.title,
    position: first?.position ?? null,
  };
}

/** Shows the applied query with the offending character marked. */
function Pointer({ query, position }: { query: string; position: number }) {
  const at = Math.min(position, query.length);
  return (
    <p className="overflow-x-auto font-mono text-xs text-fg-muted" aria-hidden="true">
      {query.slice(0, at)}
      <mark className="rounded-sm bg-danger/20 px-px text-danger">
        {query.slice(at, at + 1) || '␣'}
      </mark>
      {query.slice(at + 1)}
    </p>
  );
}

function Help() {
  return (
    <details className="text-sm text-fg-muted">
      <summary className="cursor-pointer select-none text-fg">Query syntax</summary>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <p>
          <span className="font-medium text-fg">Fields</span> project, key, type, status,
          statusCategory, priority, assignee, reporter, tester, labels, component, sprint,
          fixVersion, parent, storyPoints, created, updated, resolved, text, summary
        </p>
        <p>
          <span className="font-medium text-fg">Operators</span> = != ~ !~ &gt; &gt;= &lt; &lt;= IN,
          NOT IN, IS EMPTY, IS NOT EMPTY; combine with AND, OR, NOT and parentheses
        </p>
        <p>
          <span className="font-medium text-fg">Values</span> words or &quot;quoted text&quot;,
          currentUser(), openSprints(), dates such as 2026-12-01 or -7d (also h and w)
        </p>
        <p>
          <span className="font-medium text-fg">Order</span> ORDER BY updated, created, key,
          priority or status, then ASC or DESC
        </p>
      </div>
    </details>
  );
}

/** A query box for the issue list. `value` is the applied query; it is applied on Enter or
 * Run. Mount it with `key={value}` so it resets when the query changes elsewhere. */
export function JqlBar({
  value,
  error,
  onApply,
  autoFocus = false,
}: {
  value: string;
  error: unknown;
  onApply: (next: string) => void;
  autoFocus?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  const problem = queryProblem(error);

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    onApply(draft.trim());
  };

  return (
    <div className="space-y-2">
      <form role="search" aria-label="Query" onSubmit={submit} className="flex items-start gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <Input
            ref={input}
            type="text"
            aria-label="Query"
            aria-invalid={problem ? true : undefined}
            autoFocus={autoFocus}
            spellCheck={false}
            autoComplete="off"
            maxLength={2000}
            placeholder={'status = "In Progress" AND assignee = currentUser()'}
            className="font-mono"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
          />
          {problem ? (
            <div role="alert" className="space-y-1">
              <p className="text-sm text-danger">
                {problem.position === null
                  ? problem.message
                  : `Character ${String(problem.position + 1)}: ${problem.message}`}
              </p>
              {problem.position !== null && draft === value ? (
                <Pointer query={value} position={problem.position} />
              ) : null}
            </div>
          ) : null}
        </div>
        <Button type="submit" variant="secondary">
          Run query
        </Button>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setDraft('');
              onApply('');
            }}
          >
            <X className="size-4" aria-hidden="true" />
            Clear query
          </Button>
        ) : null}
      </form>
      {!draft ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Query examples" role="group">
          <span className="text-sm text-fg-muted">Try</span>
          {JQL_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-fg hover:border-fg-subtle"
              onClick={() => {
                setDraft(example);
                input.current?.focus();
              }}
            >
              {example}
            </button>
          ))}
        </div>
      ) : null}
      <Help />
    </div>
  );
}
