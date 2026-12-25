import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiFetch } from '../../lib/api/client';
import type {
  ChildrenList,
  Component,
  Issue,
  IssueActivityList,
  IssueList,
  IssueType,
  Label,
  Priority,
  Sprint,
  Transition,
} from '../../lib/api/types';
import { DEFAULT_ISSUE_LIST_SORT, type IssueListSort } from './issueListSort';

const orgBase = (org: string) => `/orgs/${encodeURIComponent(org)}`;
const issuePath = (org: string, key: string) => `${orgBase(org)}/issues/${encodeURIComponent(key)}`;
const projectPath = (org: string, project: string) =>
  `${orgBase(org)}/projects/${encodeURIComponent(project)}`;
export const issuesKey = (org: string) => ['org', org.toLowerCase(), 'issues'] as const;
const issueKey = (org: string, key: string) => [...issuesKey(org), key.toUpperCase()] as const;

export interface IssueFilters {
  /** Omit to search every project the caller can see. */
  project?: string;
  status_category?: string;
  type?: string;
  priority?: string;
  assignee?: string;
  tester?: string;
  label?: string;
  component?: string;
  sprint?: string;
  q?: string;
  /** A query such as `status = Done ORDER BY updated DESC`; see JqlBar. */
  jql?: string;
  sort?: IssueListSort;
}

export function useIssues(org: string, filters: IssueFilters) {
  return useInfiniteQuery({
    queryKey: [...issuesKey(org), 'list', filters],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams(
        Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])),
      );
      if (!params.has('sort')) params.set('sort', filters.sort ?? DEFAULT_ISSUE_LIST_SORT);
      if (pageParam) params.set('cursor', pageParam);
      return apiFetch<IssueList>(`${orgBase(org)}/issues?${params.toString()}`);
    },
    getNextPageParam: (last) => last.next_cursor,
  });
}

export function useIssue(org: string, key: string, enabled = true) {
  return useQuery({
    queryKey: issueKey(org, key),
    queryFn: () => apiFetch<Issue>(issuePath(org, key)),
    enabled: enabled && key.trim().length > 0,
  });
}

/** Cursor-paginated, same pattern as `useComments`/`useIssues`: the issue detail page
 * merges this with comments into one timeline (`features/comments/timeline.ts`). Each
 * `fetchNextPage` requests the next API page (forward in `created_at` / activity-id order)
 * using the prior response's `next_cursor`. */
export function useIssueActivity(org: string, key: string) {
  return useInfiniteQuery({
    queryKey: [...issueKey(org, key), 'activity'],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      if (pageParam) params.set('cursor', pageParam);
      const query = params.toString();
      return apiFetch<IssueActivityList>(
        `${issuePath(org, key)}/activity${query ? `?${query}` : ''}`,
      );
    },
    getNextPageParam: (last) => last.next_cursor,
  });
}

export function useIssueTypes(org: string) {
  return useQuery({
    queryKey: ['org', org.toLowerCase(), 'issue-types'],
    queryFn: () =>
      apiFetch<{ items: IssueType[] }>(`${orgBase(org)}/issue-types`).then((r) => r.items),
  });
}

export function usePriorities(org: string) {
  return useQuery({
    queryKey: ['org', org.toLowerCase(), 'priorities'],
    queryFn: () =>
      apiFetch<{ items: Priority[] }>(`${orgBase(org)}/priorities`).then((r) => r.items),
  });
}

export interface NewIssue {
  type_id: string;
  priority_id: string;
  summary: string;
  description?: string;
  assignee_id?: string | null;
  tester_id?: string | null;
  parent_id?: string | null;
  label_ids?: string[];
  component_ids?: string[];
  story_points?: number | null;
  fix_version_id?: string | null;
}

/** Create with an Idempotency-Key, so a retried submission never creates a duplicate. */
export function useCreateIssue(org: string, project: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: NewIssue; idempotencyKey: string }) =>
      apiFetch<Issue>(`${orgBase(org)}/projects/${encodeURIComponent(project)}/issues`, {
        method: 'POST',
        json: body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: issuesKey(org) });
    },
  });
}

export type IssueChanges = Partial<
  Pick<
    NewIssue,
    | 'summary'
    | 'type_id'
    | 'priority_id'
    | 'assignee_id'
    | 'tester_id'
    | 'parent_id'
    | 'label_ids'
    | 'component_ids'
    | 'story_points'
    | 'fix_version_id'
  >
> & {
  description?: string | null;
  reporter_id?: string;
};

/** PATCH with If-Match: a stale version answers 412 (shown as a conflict). */
export function useUpdateIssue(org: string, key: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ changes, version }: { changes: IssueChanges; version: number }) =>
      apiFetch<Issue>(issuePath(org, key), {
        method: 'PATCH',
        json: changes,
        headers: { 'If-Match': `"v${String(version)}"` },
      }),
    onSuccess: (issue) => {
      queryClient.setQueryData(issueKey(org, key), issue);
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: [...issueKey(org, key), 'activity'] });
      await queryClient.invalidateQueries({ queryKey: [...issuesKey(org), 'list'] });
    },
  });
}

/** Moves the issue to another project (If-Match; the old key keeps resolving). */
export function useRelocateIssue(org: string, key: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ targetProjectKey, version }: { targetProjectKey: string; version: number }) =>
      apiFetch<Issue>(`${issuePath(org, key)}/relocate`, {
        method: 'POST',
        json: { target_project_key: targetProjectKey },
        headers: { 'If-Match': `"v${String(version)}"` },
      }),
    onSuccess: (issue) => {
      queryClient.setQueryData(issueKey(org, issue.key), issue);
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: issuesKey(org) });
      await queryClient.invalidateQueries({ queryKey: ['org', org.toLowerCase(), 'projects'] });
    },
  });
}

export function useDeleteIssue(org: string, key: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<undefined>(issuePath(org, key), { method: 'DELETE' }),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: [...issuesKey(org), 'list'] });
    },
  });
}

export function useChildren(org: string, key: string) {
  return useQuery({
    queryKey: [...issueKey(org, key), 'children'],
    queryFn: () => apiFetch<ChildrenList>(`${issuePath(org, key)}/children`),
  });
}

export function useTransitions(org: string, key: string, enabled = true) {
  return useQuery({
    queryKey: [...issueKey(org, key), 'transitions'],
    queryFn: () =>
      apiFetch<{ items: Transition[] }>(`${issuePath(org, key)}/transitions`).then((r) => r.items),
    enabled: enabled && key.trim().length > 0,
  });
}

/** Applies a transition with If-Match: a stale version answers 412 (shown as a conflict),
 * exactly like a field edit. */
export function useApplyTransition(org: string, key: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ transitionId, version }: { transitionId: string; version: number }) =>
      apiFetch<Issue>(`${issuePath(org, key)}/transitions`, {
        method: 'POST',
        json: { transition_id: transitionId },
        headers: { 'If-Match': `"v${String(version)}"` },
      }),
    onSuccess: (issue) => {
      queryClient.setQueryData(issueKey(org, key), issue);
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: [...issueKey(org, key), 'activity'] });
      await queryClient.invalidateQueries({ queryKey: [...issuesKey(org), 'list'] });
    },
  });
}

export function useProjectSprints(org: string, project: string) {
  return useQuery({
    queryKey: ['org', org.toLowerCase(), 'project', project.toUpperCase(), 'sprints'],
    queryFn: () =>
      apiFetch<{ items: Sprint[] }>(`${projectPath(org, project)}/sprints`).then((r) => r.items),
  });
}

export function useLabels(org: string, project: string) {
  return useQuery({
    queryKey: ['org', org.toLowerCase(), 'projects', project.toUpperCase(), 'labels'],
    queryFn: () =>
      apiFetch<{ items: Label[] }>(`${projectPath(org, project)}/labels`).then((r) => r.items),
  });
}

export function useCreateLabel(org: string, project: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; color: string }) =>
      apiFetch<Label>(`${projectPath(org, project)}/labels`, { method: 'POST', json: body }),
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['org', org.toLowerCase(), 'projects', project.toUpperCase(), 'labels'],
      });
    },
  });
}

const componentsKey = (org: string, project: string) =>
  ['org', org.toLowerCase(), 'projects', project.toUpperCase(), 'components'] as const;

export function useComponents(org: string, project: string) {
  return useQuery({
    queryKey: componentsKey(org, project),
    queryFn: () =>
      apiFetch<{ items: Component[] }>(`${projectPath(org, project)}/components`).then(
        (r) => r.items,
      ),
  });
}

export interface ComponentInput {
  name: string;
  description?: string | null;
  lead_id?: string | null;
}

/** Create, edit and delete share one invalidation: the list also carries each issue count. */
function useComponentMutation<TVars>(
  org: string,
  project: string,
  request: (vars: TVars) => Promise<unknown>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: componentsKey(org, project) });
      await queryClient.invalidateQueries({ queryKey: [...issuesKey(org), 'list'] });
    },
  });
}

export function useCreateComponent(org: string, project: string) {
  return useComponentMutation(org, project, (body: ComponentInput) =>
    apiFetch<Component>(`${projectPath(org, project)}/components`, { method: 'POST', json: body }),
  );
}

export function useUpdateComponent(org: string, project: string) {
  return useComponentMutation(
    org,
    project,
    ({ id, changes }: { id: string; changes: Partial<ComponentInput> }) =>
      apiFetch<Component>(`${projectPath(org, project)}/components/${id}`, {
        method: 'PATCH',
        json: changes,
      }),
  );
}

export function useDeleteComponent(org: string, project: string) {
  return useComponentMutation(org, project, (id: string) =>
    apiFetch<null>(`${projectPath(org, project)}/components/${id}`, { method: 'DELETE' }),
  );
}

export interface IssueSearchHit {
  id: string;
  key: string;
  summary: string;
  type: { name: string; kind: string };
}

/** Lightweight lookup for pickers (parent, links): matches summary text or a key such as
 * `WEB-3`; an empty query lists the project's most recently updated issues. */
export function useIssueSearch(org: string, project: string, query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: [...issuesKey(org), 'search', project.toUpperCase(), q],
    queryFn: () => {
      const params = new URLSearchParams({
        project: project.toUpperCase(),
        sort: '-updated_at',
        limit: '10',
      });
      if (q) params.set('q', q);
      return apiFetch<IssueList>(`${orgBase(org)}/issues?${params.toString()}`).then((r) =>
        r.items.map((i): IssueSearchHit => ({
          id: i.id,
          key: i.key,
          summary: i.summary,
          type: i.type,
        })),
      );
    },
    staleTime: 15_000,
  });
}

/** Org-wide issue lookup for the command palette: text or a key, newest first. Nothing is
 * requested until at least two characters are typed. */
export function useOrgIssueSearch(org: string, query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: [...issuesKey(org), 'palette', q],
    enabled: org.length > 0 && q.length >= 2,
    queryFn: () => {
      const params = new URLSearchParams({ q, sort: '-updated_at', limit: '8' });
      return apiFetch<IssueList>(`${orgBase(org)}/issues?${params.toString()}`).then((r) =>
        r.items.map((i) => ({
          id: i.id,
          key: i.key,
          summary: i.summary,
          type: i.type,
        })),
      );
    },
    staleTime: 15_000,
  });
}
