import { useState } from 'react';

import { Button } from '../../components/ui/Button';
import type { Issue } from '../../lib/api/types';

import { useComponents, useUpdateIssue } from './api';

/** The issue's components in the detail sidebar, with an inline editor for people who can edit. */
export function IssueComponentsField({
  org,
  issue,
  canEdit,
  online,
  offlineHint,
}: {
  org: string;
  issue: Issue;
  canEdit: boolean;
  online: boolean;
  offlineHint: string;
}) {
  const components = useComponents(org, issue.project_key);
  const update = useUpdateIssue(org, issue.key);
  const [draft, setDraft] = useState<string[] | null>(null);
  const current = issue.components;
  const available = components.data ?? [];

  // Nothing to show or pick when the project has no components and the issue has none.
  if (current.length === 0 && available.length === 0) return null;

  const save = () => {
    if (draft === null || !online) return;
    update.mutate(
      { changes: { component_ids: draft }, version: issue.version },
      {
        onSuccess: () => {
          setDraft(null);
        },
      },
    );
  };

  return (
    <div className="space-y-3 border-t border-line px-2 pb-1 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="components-title" className="text-sm font-medium text-fg">
          Components
        </h2>
        {canEdit && draft === null ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto px-0 py-0"
            onClick={() => {
              setDraft(current.map((c) => c.id));
            }}
          >
            Edit components
          </Button>
        ) : null}
      </div>
      {draft === null ? (
        <div className="flex flex-wrap items-center gap-2">
          {current.length === 0 ? (
            <span className="text-sm text-fg-muted">None</span>
          ) : (
            current.map((c) => (
              <span
                key={c.id}
                className="rounded-sm border border-line bg-surface-2 px-2 py-0.5 text-xs font-medium text-fg"
              >
                {c.name}
              </span>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div
            role="group"
            aria-labelledby="components-title"
            className="flex max-h-40 flex-col gap-2 overflow-y-auto"
          >
            {available.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm text-fg">
                <input
                  type="checkbox"
                  className="size-4 rounded border-line-strong accent-accent"
                  checked={draft.includes(c.id)}
                  onChange={(e) => {
                    setDraft((ids) => {
                      const base = ids ?? [];
                      return e.target.checked ? [...base, c.id] : base.filter((id) => id !== c.id);
                    });
                  }}
                />
                {c.name}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!online ? (
              <p className="w-full text-sm text-fg-muted" role="status">
                {offlineHint}
              </p>
            ) : null}
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={update.isPending || !online}
              onClick={save}
            >
              Save
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDraft(null);
                update.reset();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
