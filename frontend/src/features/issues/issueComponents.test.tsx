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
  permissions: ['org.view', 'org.manage'],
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
const API = { id: 'c-api', name: 'API', description: null, lead: null, issue_count: 1 };
const WEB_UI = { id: 'c-ui', name: 'Web UI', description: null, lead: null, issue_count: 0 };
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
  components: [{ id: API.id, name: API.name }],
  version: 3,
  created_at: '2026-10-28T00:00:00Z',
  updated_at: '2026-10-28T00:00:00Z',
};

const BASE = {
  'GET /auth/session': () => json(SESSION),
  'GET /orgs/acme': () => json(ORG),
  'GET /orgs/acme/notifications/unread-count': () => json({ count: 0 }),
  'GET /orgs/acme/projects/WEB': () => json(PROJECT),
  'GET /orgs/acme/projects/WEB/members': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/labels': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/sprints': () => json({ items: [] }),
  'GET /orgs/acme/projects/WEB/components': () => json({ items: [API, WEB_UI] }),
  'GET /orgs/acme/issue-types': () => json({ items: [TASK] }),
  'GET /orgs/acme/priorities': () => json({ items: [MEDIUM] }),
  'GET /orgs/acme/issues/WEB-1': () => json(ISSUE),
  'GET /orgs/acme/issues/WEB-1/activity': () => json({ items: [], next_cursor: null }),
  'GET /orgs/acme/issues/WEB-1/transitions': () => json({ items: [] }),
  'GET /orgs/acme/issues/WEB-1/children': () => json({ items: [], done: 0, total: 0 }),
  'GET /orgs/acme/issues/WEB-1/comments': () => json({ items: [], next_cursor: null }),
};

describe('issue components', () => {
  it('shows the issue components on the detail page', async () => {
    mockApi(BASE);
    renderApp('/o/acme/issues/WEB-1');
    expect(await screen.findByRole('heading', { name: 'Components' })).toBeInTheDocument();
    expect(screen.getByText('API')).toBeInTheDocument();
  });

  it('saves the chosen components with the issue version', async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      ...BASE,
      'PATCH /orgs/acme/issues/WEB-1': () =>
        json({
          ...ISSUE,
          components: [ISSUE.components[0], { id: WEB_UI.id, name: WEB_UI.name }],
          version: 4,
        }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await user.click(await screen.findByRole('button', { name: 'Edit components' }));
    await user.click(screen.getByRole('checkbox', { name: 'Web UI' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Web UI')).toBeInTheDocument();
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.body).toEqual({ component_ids: [API.id, WEB_UI.id] });
    expect(patch?.headers.get('If-Match')).toBe('"v3"');
  });

  it('hides the section when the project has no components and the issue has none', async () => {
    mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB/components': () => json({ items: [] }),
      'GET /orgs/acme/issues/WEB-1': () => json({ ...ISSUE, components: [] }),
    });
    renderApp('/o/acme/issues/WEB-1');
    await screen.findByRole('heading', { name: 'Labels' });
    expect(screen.queryByRole('heading', { name: 'Components' })).not.toBeInTheDocument();
  });

  it('filters the issue list by component', async () => {
    const user = userEvent.setup();
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/issues': () => json({ items: [ISSUE], next_cursor: null }),
    });
    renderApp('/o/acme/p/WEB/issues');
    const filter = await screen.findByLabelText(/Component/);
    await user.selectOptions(filter, WEB_UI.id);
    await screen.findByText('Login button misaligned');
    const filtered = calls.filter(
      (c) => c.path.endsWith('/issues') && c.search.includes(`component=${WEB_UI.id}`),
    );
    expect(filtered.length).toBeGreaterThan(0);
  });
});
