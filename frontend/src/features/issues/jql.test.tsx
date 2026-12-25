import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { json, mockApi, renderApp, SIGNED_IN } from '../../test/api';

const SESSION = {
  ...SIGNED_IN,
  user: { ...SIGNED_IN.user, email_verified: true },
  orgs: [{ slug: 'acme', name: 'Acme', role: 'owner' }],
};
const ORG = {
  id: '22222222-2222-2222-2222-222222222222',
  slug: 'acme',
  name: 'Acme',
  role: 'owner',
  permissions: ['org.view', 'org.manage', 'project.create'],
  created_at: '2026-10-27T00:00:00Z',
};
const PROJECT = {
  id: '33333333-3333-3333-3333-333333333333',
  key: 'WEB',
  name: 'Website',
  description: null,
  board_type: 'kanban',
  archived: false,
  my_role: 'admin',
  permissions: ['project.manage', 'project.view', 'issue.edit', 'issue.create'],
  created_at: '2026-10-27T00:00:00Z',
};
const TASK = { id: 't-task', name: 'Task', kind: 'standard', position: 2, is_active: true };
const MEDIUM = { id: 'p-med', name: 'Medium', sort_order: 2, color: '#888888', is_active: true };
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
  version: 1,
  created_at: '2026-10-28T00:00:00Z',
  updated_at: '2026-10-28T00:00:00Z',
};
const OPS_ISSUE = { ...ISSUE, id: 'o1', key: 'OPS-7', project_key: 'OPS', summary: 'Rotate keys' };

const BASE = {
  'GET /auth/session': () => json(SESSION),
  'GET /orgs/acme': () => json(ORG),
  'GET /orgs/acme/notifications/unread-count': () => json({ count: 0 }),
  'GET /orgs/acme/projects': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB': () => json(PROJECT),
  'GET /orgs/acme/projects/WEB/members': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/labels': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/components': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/sprints': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/saved-filters': () => json({ items: [] }),
  'GET /orgs/acme/issue-types': () => json({ items: [TASK] }),
  'GET /orgs/acme/priorities': () => json({ items: [MEDIUM] }),
};

const invalidQuery = () =>
  Response.json(
    {
      status: 422,
      code: 'invalid_query',
      title: 'Unprocessable Content',
      detail: 'Expected a value.',
      errors: [{ field: 'query.jql', message: 'Expected a value.', position: '8' }],
    },
    { status: 422 },
  );

describe('project issue list query', () => {
  it('opens the query bar and sends the query with the request', async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await screen.findByText('Login button misaligned');
    expect(screen.queryByRole('textbox', { name: 'Query' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Query' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Query' }),
      'priority = Medium ORDER BY key DESC',
    );
    await user.click(screen.getByRole('button', { name: 'Run query' }));

    await screen.findByRole('button', { name: 'Clear query' });
    const sent = calls.filter(
      (c) => c.path.endsWith('/issues') && c.search.includes('jql=priority'),
    );
    expect(sent.length).toBeGreaterThan(0);
    expect(new URLSearchParams(sent[0]?.search).get('jql')).toBe(
      'priority = Medium ORDER BY key DESC',
    );
  });

  it('shows a bad query inline with its position, not as a page error', async () => {
    mockApi({
      ...BASE,
      'GET /orgs/acme/issues': (call) =>
        call.search.includes('jql=') ? invalidQuery() : json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues?jql=status%20%3D');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Character 9: Expected a value.');
    expect(screen.getByRole('textbox', { name: 'Query' })).toBeInvalid();
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
  });

  it('fills the box from an example', async () => {
    const user = userEvent.setup();
    mockApi({
      ...BASE,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    await user.click(await screen.findByRole('button', { name: 'Query' }));
    await user.click(screen.getByRole('button', { name: 'text ~ "login" ORDER BY updated DESC' }));
    expect(screen.getByRole('textbox', { name: 'Query' })).toHaveValue(
      'text ~ "login" ORDER BY updated DESC',
    );
  });

  it('clears the query', async () => {
    const user = userEvent.setup();
    const { router } = (() => {
      mockApi({
        ...BASE,
        'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
      });
      return renderApp('/o/acme/p/WEB/issues?jql=priority%20%3D%20Medium');
    })();
    await user.click(await screen.findByRole('button', { name: 'Clear query' }));
    expect(router.state.location.search).toBe('');
  });
});

describe('organization issues page', () => {
  it('lists issues across projects from the sidebar link', async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE, OPS_ISSUE], next_cursor: null }),
    });
    const { router } = renderApp('/o/acme');
    await user.click(await screen.findByRole('link', { name: 'Issues' }));
    expect(router.state.location.pathname).toBe('/o/acme/issues');
    expect(await screen.findByRole('heading', { name: 'Issues' })).toBeInTheDocument();
    expect(await screen.findByText('Rotate keys')).toBeInTheDocument();
    expect(screen.getByText('Login button misaligned')).toBeInTheDocument();
    const listCall = calls.find((c) => c.path.endsWith('/issues') && c.method === 'GET');
    expect(new URLSearchParams(listCall?.search).has('project')).toBe(false);
  });

  it('runs a query across projects and reports a bad one inline', async () => {
    const user = userEvent.setup();
    mockApi({
      ...BASE,
      'GET /orgs/acme/issues': (call) => {
        const jql = new URLSearchParams(call.search).get('jql');
        if (jql === 'status =') return invalidQuery();
        return json({ items: jql ? [OPS_ISSUE] : [ISSUE, OPS_ISSUE], next_cursor: null });
      },
    });
    renderApp('/o/acme/issues');
    await screen.findByText('Login button misaligned');
    const box = screen.getByRole('textbox', { name: 'Query' });

    await user.type(box, 'project = OPS');
    await user.click(screen.getByRole('button', { name: 'Run query' }));
    await screen.findByText('Rotate keys');
    expect(screen.queryByText('Login button misaligned')).not.toBeInTheDocument();

    await user.clear(screen.getByRole('textbox', { name: 'Query' }));
    await user.type(screen.getByRole('textbox', { name: 'Query' }), 'status =');
    await user.click(screen.getByRole('button', { name: 'Run query' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Character 9: Expected a value.');
  });

  it('searches by text', async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/issues');
    await screen.findByText('Login button misaligned');
    await user.type(screen.getByRole('searchbox', { name: 'Search issues' }), 'login{Enter}');
    await screen.findByText('Login button misaligned');
    expect(calls.some((c) => new URLSearchParams(c.search).get('q') === 'login')).toBe(true);
  });
});
