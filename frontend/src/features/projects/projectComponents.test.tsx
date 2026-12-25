import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { Component } from '../../lib/api/types';
import { json, mockApi, problem, renderApp, SIGNED_IN } from '../../test/api';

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
const MEMBER = {
  user_id: '44444444-4444-4444-4444-444444444444',
  display_name: 'Max Member',
  email: 'max@example.com',
  role: 'member',
};
const API: Component = {
  id: 'c-api',
  name: 'API',
  description: 'Public endpoints',
  lead: { id: MEMBER.user_id, display_name: 'Max Member' },
  issue_count: 3,
};
const CHECKOUT: Component = {
  id: 'c-checkout',
  name: 'Checkout',
  description: null,
  lead: null,
  issue_count: 1,
};

const BASE = {
  'GET /auth/session': () => json(SESSION),
  'GET /orgs/acme': () => json(ORG),
  'GET /orgs/acme/notifications/unread-count': () => json({ count: 0 }),
  'GET /orgs/acme/projects/WEB': () => json(PROJECT),
  'GET /orgs/acme/projects/WEB/members': () => json({ items: [MEMBER] }),
};

describe('project components tab', () => {
  it('lists components with description, lead and issue count', async () => {
    mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB/components': () => json({ items: [API, CHECKOUT] }),
    });
    renderApp('/o/acme/p/WEB?tab=components');
    expect(await screen.findByRole('heading', { name: 'Components' })).toBeInTheDocument();
    expect(await screen.findByText('Public endpoints')).toBeInTheDocument();
    expect(screen.getByText('3 issues')).toBeInTheDocument();
    expect(screen.getByText('1 issue')).toBeInTheDocument();
    expect(screen.getAllByText('Max Member').length).toBeGreaterThan(0);
  });

  it('creates a component with a lead', async () => {
    const user = userEvent.setup();
    let items = [CHECKOUT];
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB/components': () => json({ items }),
      'POST /orgs/acme/projects/WEB/components': () => {
        items = [...items, API];
        return json(API, 201);
      },
    });
    renderApp('/o/acme/p/WEB?tab=components');
    await screen.findByText('Checkout');
    await user.type(screen.getByLabelText(/^Name/), 'API');
    await user.selectOptions(screen.getByLabelText('Lead'), MEMBER.user_id);
    await user.click(screen.getByRole('button', { name: 'Add component' }));
    expect(await screen.findByText('Public endpoints')).toBeInTheDocument();
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.body).toEqual({ name: 'API', lead_id: MEMBER.user_id });
  });

  it('shows a duplicate-name error on the field', async () => {
    const user = userEvent.setup();
    mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB/components': () => json({ items: [API] }),
      'POST /orgs/acme/projects/WEB/components': () => problem(409, 'component_name_taken'),
    });
    renderApp('/o/acme/p/WEB?tab=components');
    await screen.findByText('API');
    await user.type(screen.getByLabelText(/^Name/), 'api');
    await user.click(screen.getByRole('button', { name: 'Add component' }));
    expect(
      await screen.findByText('A component with this name already exists.'),
    ).toBeInTheDocument();
  });

  it('edits a component in place', async () => {
    const user = userEvent.setup();
    let items = [API];
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB/components': () => json({ items }),
      'PATCH /orgs/acme/projects/WEB/components/c-api': () => {
        items = [{ ...API, name: 'Public API' }];
        return json(items[0]);
      },
    });
    renderApp('/o/acme/p/WEB?tab=components');
    await user.click(await screen.findByRole('button', { name: 'Edit API' }));
    const name = screen.getAllByLabelText(/^Name/)[0] as HTMLElement;
    await user.clear(name);
    await user.type(name, 'Public API');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Public API')).toBeInTheDocument();
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.body).toMatchObject({ name: 'Public API', lead_id: MEMBER.user_id });
  });

  it('asks before deleting and says how many issues lose the component', async () => {
    const user = userEvent.setup();
    let items = [API, CHECKOUT];
    const calls = mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB/components': () => json({ items }),
      'DELETE /orgs/acme/projects/WEB/components/c-api': () => {
        items = [CHECKOUT];
        return new Response(null, { status: 204 });
      },
    });
    renderApp('/o/acme/p/WEB?tab=components');
    await user.click(await screen.findByRole('button', { name: 'Delete API' }));
    expect(screen.getByText(/It will be removed from 3 issues/)).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Delete component' }));
    await screen.findByText('Checkout');
    expect(screen.queryByText('Public endpoints')).not.toBeInTheDocument();
  });

  it('is read-only without project.manage', async () => {
    mockApi({
      ...BASE,
      'GET /orgs/acme/projects/WEB': () =>
        json({ ...PROJECT, my_role: 'member', permissions: ['project.view'] }),
      'GET /orgs/acme/projects/WEB/components': () => json({ items: [API] }),
    });
    renderApp('/o/acme/p/WEB?tab=components');
    const panel = await screen.findByRole('heading', { name: 'Components' });
    expect(await screen.findByText('API')).toBeInTheDocument();
    expect(within(panel.closest('div') as HTMLElement).queryByText('Add a component')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add component' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit API' })).not.toBeInTheDocument();
  });
});
