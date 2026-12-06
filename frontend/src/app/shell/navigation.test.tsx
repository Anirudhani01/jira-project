import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { json, mockApi, renderApp, SIGNED_IN } from '../../test/api';

import { SIDEBAR_COLLAPSED_KEY } from './storage';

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
  board_type: 'kanban' as const,
  archived: false,
  my_role: 'member',
  permissions: ['project.view'],
  created_at: '2026-10-27T00:00:00Z',
};
const BOARD = {
  project_key: 'WEB',
  board_type: 'kanban',
  truncated: false,
  sprint: null,
  columns: [],
  transitions: [],
};
const ORG = {
  id: '1',
  slug: 'acme',
  name: 'Acme',
  role: 'member',
  permissions: ['org.view', 'project.create'],
  created_at: '2026-10-27T00:00:00Z',
};

function mount() {
  return mockApi({
    'GET /auth/session': () => json(SESSION),
    'GET /orgs/acme': () => json(ORG),
    'GET /orgs/acme/notifications/unread-count': () => json({ count: 0 }),
    'GET /orgs/acme/projects': () =>
      json({
        items: [
          { key: 'WEB', name: 'Website', board_type: 'kanban', archived: false, my_role: 'member' },
        ],
      }),
    'GET /orgs/acme/projects/WEB': () => json(PROJECT),
    'GET /orgs/acme/projects/WEB/board': () => json(BOARD),
    'GET /orgs/acme/issue-types': () =>
      json({ items: [{ id: 't1', name: 'Task', kind: 'standard', position: 1 }] }),
    'GET /orgs/acme/priorities': () =>
      json({ items: [{ id: 'p1', name: 'Medium', sort_order: 2, color: '#888888' }] }),
    'GET /orgs/acme/projects/WEB/members': () => json({ items: [] }),
    'GET /orgs/acme/projects/WEB/labels': () => json({ items: [] }),
  });
}

describe('navigation v2', () => {
  it('lists the sections in the reference order inside the global sidebar', async () => {
    mount();
    renderApp('/o/acme');
    const nav = await screen.findByRole('navigation', { name: 'Global' });
    const titles = within(nav)
      .getAllByText(/^(Starred|Projects|Manage)$/)
      .map((node) => node.textContent);
    expect(titles).toEqual(['Projects', 'Starred']);
    // No entry for an unbuilt feature (M2: the disabled "Reports — Soon" item is gone).
    expect(within(nav).queryByText('Reports')).toBeNull();
    expect(within(nav).queryByText('Soon')).toBeNull();
    expect(within(nav).queryByText('Recent')).toBeNull();
    expect(within(nav).getByRole('link', { name: 'For you' })).toBeInTheDocument();
    expect(await within(nav).findByRole('link', { name: /Website/ })).toHaveAttribute(
      'href',
      '/o/acme/p/WEB/board',
    );
    expect(within(nav).getByRole('link', { name: 'Create project' })).toBeInTheDocument();
  });

  it('keeps recently opened issues off the sidebar (they live on the org page)', async () => {
    mount();
    localStorage.setItem(
      `jira.nav.${SESSION.user.id}.acme.recent`,
      JSON.stringify([{ kind: 'issue', key: 'WEB-4', at: 1 }]),
    );
    renderApp('/o/acme');
    const nav = await screen.findByRole('navigation', { name: 'Global' });
    expect(await within(nav).findByRole('link', { name: /Website/ })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'WEB-4' })).toBeNull();
    expect(within(nav).queryByText('Recent')).toBeNull();
  });

  it('hides the Create project shortcut without project.create', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme': () => json({ ...ORG, permissions: ['org.view'] }),
      'GET /orgs/acme/projects': () => json({ items: [] }),
    });
    renderApp('/o/acme');
    const nav = await screen.findByRole('navigation', { name: 'Global' });
    await within(nav).findByText('Projects');
    expect(within(nav).queryByRole('link', { name: 'Create project' })).toBeNull();
  });

  it('stars a project from its header and lists it under Starred, per user', async () => {
    mount();
    renderApp('/o/acme/p/WEB/issues');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Star Website' }));
    expect(screen.getByRole('button', { name: 'Unstar Website' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const stored = Object.entries(localStorage).find(([key]) => key.endsWith('.starred'));
    expect(stored?.[0]).toContain(SESSION.user.id);
    expect(JSON.parse(String(stored?.[1] ?? '[]')) as unknown).toEqual([
      { key: 'WEB', name: 'Website' },
    ]);
    await user.click(screen.getByRole('button', { name: 'Unstar Website' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Star Website' })).toBeInTheDocument();
    });
  });

  it('hides sections the user turns off in Customize sidebar', async () => {
    mount();
    renderApp('/o/acme');
    const user = userEvent.setup();
    const nav = await screen.findByRole('navigation', { name: 'Global' });
    expect(within(nav).getByText('Starred')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Customize sidebar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customize sidebar' });
    expect(within(dialog).queryByRole('checkbox', { name: 'Recent' })).toBeNull();
    await user.click(within(dialog).getByRole('checkbox', { name: 'Starred' }));
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() => {
      expect(within(nav).queryByText('Starred')).toBeNull();
    });
  });

  it('collapses with Ctrl+[ and remembers it', async () => {
    mount();
    renderApp('/o/acme');
    const user = userEvent.setup();
    await screen.findByRole('button', { name: 'Collapse sidebar' });
    await user.keyboard('{Control>}[[{/Control}');
    expect(await screen.findByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('1');
    await user.keyboard('{Control>}[[{/Control}');
    expect(await screen.findByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument();
  });

  it('shows only the tabs on the board page, which draws its own header', async () => {
    mount();
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('navigation', { name: 'Project' });
    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
  });

  it('puts project settings in the More actions menu, not in the tabs', async () => {
    mount();
    renderApp('/o/acme/p/WEB/issues');
    const user = userEvent.setup();
    const tabs = await screen.findByRole('navigation', { name: 'Project' });
    expect(within(tabs).queryByRole('link', { name: 'Settings' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    expect(await screen.findByRole('menuitem', { name: /Project settings/ })).toHaveAttribute(
      'href',
      '/o/acme/p/WEB',
    );
  });

  it('opens the create-issue dialog from the top bar Create menu', async () => {
    mount();
    renderApp('/o/acme/p/WEB/board');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /^Create/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Create issue' }));
    expect(await screen.findByRole('dialog', { name: 'Create issue' })).toBeInTheDocument();
    expect(screen.getByLabelText('Summary')).toBeInTheDocument();
  });
});
