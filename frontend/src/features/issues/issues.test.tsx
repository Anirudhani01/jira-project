import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { json, mockApi, problem, renderApp, SIGNED_IN } from '../../test/api';

const SESSION = {
  ...SIGNED_IN,
  user: { ...SIGNED_IN.user, email_verified: true },
  orgs: [{ slug: 'acme', name: 'Acme', role: 'member' }],
};
const PROJECT = {
  id: '33333333-3333-3333-3333-333333333333',
  key: 'WEB',
  name: 'Website',
  description: null,
  board_type: 'kanban',
  archived: false,
  my_role: 'member',
  permissions: ['issue.create', 'issue.edit', 'project.view'],
  created_at: '2026-10-27T00:00:00Z',
};
const TASK = { id: 't-task', name: 'Task', kind: 'standard', position: 2 };
const SUBTASK = { id: 't-sub', name: 'Sub-task', kind: 'subtask', position: 4 };
const MEDIUM = { id: 'p-med', name: 'Medium', sort_order: 2, color: '#888888' };
const HIGH = { id: 'p-high', name: 'High', sort_order: 1, color: '#ff0000' };
const ISSUE = {
  id: '55555555-5555-5555-5555-555555555555',
  key: 'WEB-1',
  project_key: 'WEB',
  summary: 'Login button misaligned',
  description: null,
  type: { id: TASK.id, name: 'Task', kind: 'standard' },
  status: { id: 's1', name: 'To Do', category: 'todo' },
  priority: { id: MEDIUM.id, name: 'Medium', color: MEDIUM.color },
  reporter: { id: SIGNED_IN.user.id, display_name: 'Ann Example' },
  assignee: null,
  parent: null,
  labels: [],
  components: [],
  version: 3,
  created_at: '2026-10-28T00:00:00Z',
  updated_at: '2026-10-28T00:00:00Z',
};
const CONFIG = {
  'GET /auth/session': () => json(SESSION),
  'GET /orgs/acme/projects/WEB': () => json(PROJECT),
  'GET /orgs/acme/issue-types': () => json({ items: [TASK, SUBTASK] }),
  'GET /orgs/acme/priorities': () => json({ items: [HIGH, MEDIUM] }),
  'GET /orgs/acme/projects/WEB/members': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/labels': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/components': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/sprints': () => json({ items: [] }),
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('issue list', () => {
  it('lists issues and creates one with an Idempotency-Key, offering sub-tasks', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
      'POST /orgs/acme/projects/WEB/issues': () => json({ ...ISSUE, key: 'WEB-2' }, 201),
      'GET /orgs/acme/issues/WEB-2': () => json({ ...ISSUE, key: 'WEB-2' }),
      'GET /orgs/acme/issues/WEB-2/activity': () => json({ items: [], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    expect(await screen.findByText('Login button misaligned')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create issue' }));
    const dialog = await screen.findByRole('dialog');
    const typePicker = await within(dialog).findByRole('combobox', { name: /^Type/ });
    await waitFor(() => {
      expect(typePicker).toHaveAccessibleName(/Task/);
    });
    // Sub-tasks are offered; the dialog requires a parent before it will submit one.
    await userEvent.click(typePicker);
    expect(await screen.findByRole('option', { name: /Sub-task/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Task/ })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.type(within(dialog).getByLabelText('Summary'), 'New issue');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create' }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST')).toBe(true);
    });
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/);
    expect(post?.body).toEqual({ type_id: TASK.id, priority_id: MEDIUM.id, summary: 'New issue' });
  });

  it('searches by text and sends q to the API', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await screen.findByText('Login button misaligned');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search issues' }), 'login{enter}');
    await waitFor(() => {
      expect(
        calls.some((c) => c.path === '/orgs/acme/issues' && c.search.includes('q=login')),
      ).toBe(true);
    });
  });

  it('omits optional column headers when hidden in storage', async () => {
    localStorage.setItem(
      'jira.issues.columns.acme.WEB',
      JSON.stringify({ status: false, assignee: false }),
    );
    mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await screen.findByText('Login button misaligned');
    const table = screen.getByRole('table', { name: 'Issues' });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(4);
    expect(within(table).getByRole('button', { name: 'Sort by Issue' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'Type' })).toBeInTheDocument();
    expect(within(table).getByRole('button', { name: 'Sort by Priority' })).toBeInTheDocument();
  });

  it('shows assignee column after enabling it in the picker', async () => {
    localStorage.setItem(
      'jira.issues.columns.acme.WEB',
      JSON.stringify({ status: true, assignee: false }),
    );
    mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await screen.findByText('Login button misaligned');
    const table = screen.getByRole('table', { name: 'Issues' });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(5);
    expect(within(table).queryByRole('columnheader', { name: 'Assignee' })).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Choose visible columns' }));
    const assigneeToggle = await screen.findByRole('menuitemcheckbox', { name: 'Assignee' });
    expect(assigneeToggle).toHaveAttribute('aria-checked', 'false');
    await user.click(assigneeToggle);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.getByRole('columnheader', { name: 'Assignee' })).toBeInTheDocument();
    });
    expect(
      within(screen.getByRole('table', { name: 'Issues' })).getAllByRole('columnheader'),
    ).toHaveLength(6);
  });

  it('adds a Tester column (off by default) and a Tester filter to the issue list', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues': () =>
        json({
          items: [{ ...ISSUE, tester: { id: 'u-2', display_name: 'Bea Example' } }],
          next_cursor: null,
        }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await screen.findByText('Login button misaligned');
    const user = userEvent.setup();
    expect(screen.queryByRole('columnheader', { name: 'Tester' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Choose visible columns' }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Tester' }));
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('columnheader', { name: 'Tester' })).toBeInTheDocument();
    expect(screen.getAllByText('Bea Example').length).toBeGreaterThan(0);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Tester' }), 'me');
    await waitFor(() => {
      expect(
        calls.some((c) => c.path === '/orgs/acme/issues' && c.search.includes('tester=me')),
      ).toBe(true);
    });
  });

  it('sorts by key via the Issue header and updates the URL', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await screen.findByText('Login button misaligned');
    await userEvent.click(
      within(screen.getByRole('table', { name: 'Issues' })).getByRole('button', {
        name: 'Sort by Issue',
      }),
    );
    await waitFor(() => {
      expect(
        calls.some((c) => c.path === '/orgs/acme/issues' && c.search.includes('sort=-key')),
      ).toBe(true);
    });
  });

  it('hides creation without the permission', async () => {
    mockApi({
      ...CONFIG,
      'GET /orgs/acme/projects/WEB': () => json({ ...PROJECT, permissions: ['project.view'] }),
      'GET /orgs/acme/issues': () => json({ items: [], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    expect(await screen.findByText('No issues yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create issue' })).not.toBeInTheDocument();
  });
});

describe('issue detail', () => {
  it('sends If-Match and keeps the draft with a reload banner on 412', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () =>
        json({
          items: [
            {
              id: 1,
              actor: ISSUE.reporter,
              action: 'created',
              field: null,
              old_value: null,
              new_value: null,
              created_at: ISSUE.created_at,
            },
          ],
          next_cursor: null,
        }),
      'PATCH /orgs/acme/issues/WEB-1': () => problem(412, 'version_conflict'),
    });
    renderApp('/o/acme/issues/WEB-1');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit summary' }));
    const input = screen.getByLabelText('Summary');
    await userEvent.clear(input);
    await userEvent.type(input, 'My edit');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Someone else changed this issue/)).toBeInTheDocument();
    expect(screen.getByLabelText('Summary')).toHaveValue('My edit');
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.headers.get('If-Match')).toBe('"v3"');
    expect(patch?.body).toEqual({ summary: 'My edit' });
    expect(screen.getByRole('button', { name: 'Reload latest version' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete issue' })).not.toBeInTheDocument();
  });

  it('shows the not-found page for inaccessible issues', async () => {
    mockApi({ ...CONFIG, 'GET /orgs/acme/issues/WEB-9': () => problem(404, 'not_found') });
    renderApp('/o/acme/issues/WEB-9');
    expect(await screen.findByRole('heading', { name: /not found/i })).toBeInTheDocument();
  });

  it('shows permission copy on forbidden issue update', async () => {
    mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
      'GET /orgs/acme/issues/WEB-1/comments': () => json({ items: [], next_cursor: null }),
      'PATCH /orgs/acme/issues/WEB-1': () =>
        problem(403, 'forbidden', { detail: 'must not appear in UI' }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit summary' }));
    await userEvent.clear(screen.getByLabelText('Summary'));
    await userEvent.type(screen.getByLabelText('Summary'), 'Blocked edit');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/project admin/i)).toBeInTheDocument();
    expect(screen.queryByText('must not appear in UI')).not.toBeInTheDocument();
  });

  it('shows permission copy on forbidden issue delete', async () => {
    mockApi({
      ...CONFIG,
      'GET /orgs/acme/projects/WEB': () =>
        json({ ...PROJECT, permissions: [...PROJECT.permissions, 'issue.delete'] }),
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
      'GET /orgs/acme/issues/WEB-1/comments': () => json({ items: [], next_cursor: null }),
      'DELETE /orgs/acme/issues/WEB-1': () =>
        problem(403, 'forbidden', { detail: 'must not appear in UI' }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await userEvent.click(await screen.findByRole('button', { name: 'Issue actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete issue' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(await screen.findByText(/project admin/i)).toBeInTheDocument();
    expect(screen.queryByText('must not appear in UI')).not.toBeInTheDocument();
  });
});

describe('issue detail: M7 (transitions, assignee, labels)', () => {
  const ADMIN_PROJECT = {
    ...PROJECT,
    permissions: [
      'issue.assign',
      'issue.create',
      'issue.delete',
      'issue.edit',
      'issue.transition',
      'project.view',
    ],
  };
  const DONE = { id: 's2', name: 'Done', category: 'done' };
  const MEMBER = {
    user_id: 'u-2',
    display_name: 'Bea Example',
    email: 'bea@example.com',
    role: 'member',
  };
  const BUG = { id: 'l-1', name: 'bug', color: '#ff0000' };

  it('lists and applies a status transition with If-Match', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/projects/WEB': () => json(ADMIN_PROJECT),
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () =>
        json({ items: [{ id: 't-done', name: 'Move to Done', to_status: DONE }] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
      'POST /orgs/acme/issues/WEB-1/transitions': () =>
        json({ ...ISSUE, status: DONE, version: 4 }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await userEvent.click(
      await screen.findByRole('button', { name: /Status: To Do\. Choose a new status/i }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: /Done/i }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path.endsWith('/transitions'))).toBe(true);
    });
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.headers.get('If-Match')).toBe('"v3"');
    expect(post?.body).toEqual({ transition_id: 't-done' });
    await waitFor(() => {
      expect(screen.getByText('Status').nextElementSibling).toHaveTextContent('Done');
    });
  });

  it('edits the assignee via the combobox', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/projects/WEB': () => json(ADMIN_PROJECT),
      'GET /orgs/acme/projects/WEB/members': () => json({ items: [MEMBER] }),
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
      'PATCH /orgs/acme/issues/WEB-1': () =>
        json({ ...ISSUE, assignee: { id: MEMBER.user_id, display_name: MEMBER.display_name } }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await userEvent.click(
      await screen.findByRole('button', { name: /Assignee: Unassigned\. Choose assignee/i }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: /Bea Example/i }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'PATCH')).toBe(true);
    });
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.body).toEqual({ assignee_id: MEMBER.user_id });
    expect(
      await screen.findByRole('button', { name: /Assignee: Bea Example\. Choose assignee/i }),
    ).toBeInTheDocument();
  });

  it('sets and clears the tester from the issue page', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/projects/WEB': () => json(ADMIN_PROJECT),
      'GET /orgs/acme/projects/WEB/members': () => json({ items: [MEMBER] }),
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
      'PATCH /orgs/acme/issues/WEB-1': () =>
        json({
          ...ISSUE,
          version: 4,
          tester: { id: MEMBER.user_id, display_name: MEMBER.display_name },
        }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await userEvent.click(
      await screen.findByRole('button', { name: /Tester: No tester\. Choose tester/i }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: /Bea Example/i }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'PATCH')).toBe(true);
    });
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ tester_id: MEMBER.user_id });
    const set = await screen.findByRole('button', {
      name: /Tester: Bea Example\. Choose tester/i,
    });

    await userEvent.click(set);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'No tester' }));
    await waitFor(() => {
      expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(2);
    });
    expect(calls.filter((c) => c.method === 'PATCH')[1]?.body).toEqual({ tester_id: null });
  });

  it('shows the tester read-only without the assign permission', async () => {
    mockApi({
      ...CONFIG,
      'GET /orgs/acme/issues/WEB-1': () =>
        json({
          ...ISSUE,
          tester: { id: 'u-2', display_name: 'Bea Example' },
        }),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
    });
    renderApp('/o/acme/issues/WEB-1');
    const field = (await screen.findByText('Tester')).nextElementSibling;
    expect(field).toHaveTextContent('Bea Example');
    expect(screen.queryByRole('button', { name: /Tester:/i })).not.toBeInTheDocument();
  });

  it('replaces the full label set from the picker', async () => {
    const calls = mockApi({
      ...CONFIG,
      'GET /orgs/acme/projects/WEB': () => json(ADMIN_PROJECT),
      'GET /orgs/acme/projects/WEB/labels': () => json({ items: [BUG] }),
      'GET /orgs/acme/projects/WEB/components': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
      'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
      'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
      'PATCH /orgs/acme/issues/WEB-1': () => json({ ...ISSUE, labels: [BUG] }),
    });
    renderApp('/o/acme/issues/WEB-1');
    expect(await screen.findByText('None')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit labels' }));
    await userEvent.click(screen.getByLabelText('bug'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'PATCH')).toBe(true);
    });
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.body).toEqual({ label_ids: [BUG.id] });
    expect(await screen.findByText('bug')).toBeInTheDocument();
  });
});
