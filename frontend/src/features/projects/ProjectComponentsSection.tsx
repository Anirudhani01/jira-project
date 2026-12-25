import { useState, type SyntheticEvent } from 'react';

import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card, Skeleton } from '../../components/ui/Card';
import { Select } from '../../components/ui/Controls';
import { FormError } from '../../components/ui/Form';
import { Field, Input } from '../../components/ui/Input';
import { ErrorState } from '../../components/ui/States';
import { ApiError } from '../../lib/api/errors';
import type { Component, ProjectMember } from '../../lib/api/types';
import { describeError } from '../../lib/forms';
import {
  useComponents,
  useCreateComponent,
  useDeleteComponent,
  useUpdateComponent,
} from '../issues/api';

interface Draft {
  name: string;
  description: string;
  lead: string;
}

const EMPTY: Draft = { name: '', description: '', lead: '' };

/** A 409 means the name is taken; everything else is a general failure. */
function nameError(error: unknown): string | null {
  return error instanceof ApiError && error.status === 409
    ? 'A component with this name already exists.'
    : null;
}

function generalError(error: unknown): string | null {
  return error && !nameError(error) ? describeError(error) : null;
}

function ComponentForm({
  initial,
  members,
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  initial: Draft;
  members: ProjectMember[];
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (draft: Draft) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const name = draft.name.trim();
    if (name) onSubmit({ ...draft, name, description: draft.description.trim() });
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <FormError>{generalError(error)}</FormError>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" required error={nameError(error)}>
          {(props) => (
            <Input
              {...props}
              value={draft.name}
              maxLength={100}
              autoComplete="off"
              onChange={(e) => {
                setDraft({ ...draft, name: e.target.value });
              }}
            />
          )}
        </Field>
        <Field label="Lead">
          {(props) => (
            <Select
              {...props}
              value={draft.lead}
              onChange={(e) => {
                setDraft({ ...draft, lead: e.target.value });
              }}
            >
              <option value="">No lead</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.display_name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Description">
        {(props) => (
          <Input
            {...props}
            value={draft.description}
            maxLength={1000}
            onChange={(e) => {
              setDraft({ ...draft, description: e.target.value });
            }}
          />
        )}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending || !draft.name.trim()}>
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function ComponentRow({
  org,
  project,
  component,
  members,
  canManage,
}: {
  org: string;
  project: string;
  component: Component;
  members: ProjectMember[];
  canManage: boolean;
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const update = useUpdateComponent(org, project);
  const remove = useDeleteComponent(org, project);

  if (mode === 'edit') {
    return (
      <li className="px-4 py-4 sm:px-5">
        <ComponentForm
          initial={{
            name: component.name,
            description: component.description ?? '',
            lead: component.lead?.id ?? '',
          }}
          members={members}
          submitLabel="Save"
          pending={update.isPending}
          error={update.error}
          onCancel={() => {
            update.reset();
            setMode('view');
          }}
          onSubmit={(draft) => {
            update.mutate(
              {
                id: component.id,
                changes: {
                  name: draft.name,
                  description: draft.description || null,
                  lead_id: draft.lead || null,
                },
              },
              {
                onSuccess: () => {
                  setMode('view');
                },
              },
            );
          }}
        />
      </li>
    );
  }

  const count = component.issue_count;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <p className="truncate font-medium text-fg">{component.name}</p>
        {component.description ? (
          <p className="truncate text-sm text-fg-muted">{component.description}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex w-40 items-center gap-2 text-sm text-fg-muted">
          {component.lead ? (
            <>
              <Avatar name={component.lead.display_name} size="xs" />
              <span className="truncate">{component.lead.display_name}</span>
            </>
          ) : (
            'No lead'
          )}
        </span>
        <span className="w-16 text-right text-sm tabular-nums text-fg-muted">
          {count} {count === 1 ? 'issue' : 'issues'}
        </span>
        {canManage && mode === 'view' ? (
          <div className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit ${component.name}`}
              onClick={() => {
                setMode('edit');
              }}
            >
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-danger"
              aria-label={`Delete ${component.name}`}
              onClick={() => {
                setMode('delete');
              }}
            >
              Delete
            </Button>
          </div>
        ) : null}
      </div>
      {mode === 'delete' ? (
        <div className="flex w-full flex-wrap items-center gap-3 rounded-md bg-surface-2 px-3 py-2">
          <p className="text-sm text-fg">
            Delete {component.name}?{' '}
            {count > 0
              ? `It will be removed from ${String(count)} ${count === 1 ? 'issue' : 'issues'}.`
              : null}
          </p>
          <FormError>{remove.error ? describeError(remove.error) : null}</FormError>
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate(component.id);
            }}
          >
            Delete component
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              remove.reset();
              setMode('view');
            }}
          >
            Cancel
          </Button>
        </div>
      ) : null}
    </li>
  );
}

/** Project settings tab: group issues by part of the product, with an optional lead each. */
export function ProjectComponentsSection({
  org,
  project,
  members,
  canManage,
  archived,
}: {
  org: string;
  project: string;
  members: ProjectMember[];
  canManage: boolean;
  archived: boolean;
}) {
  const components = useComponents(org, project);
  const create = useCreateComponent(org, project);
  const [formKey, setFormKey] = useState(0);
  const editable = canManage && !archived;

  if (components.isPending) {
    return (
      <Card className="space-y-4 p-5 sm:p-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-12 w-full" />
      </Card>
    );
  }
  if (components.isError) return <ErrorState error={components.error} />;
  const items = components.data;

  return (
    <Card className="space-y-4 p-5 sm:p-6" aria-labelledby="project-components-title">
      <div>
        <h2 id="project-components-title" className="text-lg font-semibold text-fg">
          Components
        </h2>
        <p className="mt-1 text-sm text-fg-muted">
          Group issues by part of the product. Each issue can belong to several components.
        </p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-fg-muted">No components yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((c) => (
            <ComponentRow
              key={c.id}
              org={org}
              project={project}
              component={c}
              members={members}
              canManage={editable}
            />
          ))}
        </ul>
      )}
      {editable ? (
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="text-sm font-medium text-fg">Add a component</h3>
          <ComponentForm
            key={formKey}
            initial={EMPTY}
            members={members}
            submitLabel="Add component"
            pending={create.isPending}
            error={create.error}
            onSubmit={(draft) => {
              create.mutate(
                {
                  name: draft.name,
                  ...(draft.description ? { description: draft.description } : {}),
                  ...(draft.lead ? { lead_id: draft.lead } : {}),
                },
                {
                  onSuccess: () => {
                    setFormKey((n) => n + 1);
                  },
                },
              );
            }}
          />
        </div>
      ) : null}
    </Card>
  );
}
