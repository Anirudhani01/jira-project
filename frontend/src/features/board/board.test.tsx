import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { Issue } from '../../lib/api/types';
import { json, mockApi, problem, renderApp, SIGNED_IN } from '../../test/api';

import { allowedColumnIds, applyMove, planMove } from './boardState';
import { board, card, DOING, TODO } from './board.test.fixtures';

describe('board state', () => {
  it('computes drop targets from the workflow transitions', () => {
    const b = board();
    const todoCard = b.columns[0]?.issues[0] as Issue;
    expect([...allowedColumnIds(b, todoCard)].sort()).toEqual(['c1', 'c2']);
  });

  it('plans neighbours for a reorder and for a cross-column move', () => {
    const b = board();
    expect(planMove(b, 'WEB-2', 'c1', 0)).toEqual({
      toStatusId: TODO,
      statusChanged: false,
      afterKey: null,
      beforeKey: 'WEB-1',
    });
    expect(planMove(b, 'WEB-1', 'c2', 1)).toEqual({
      toStatusId: DOING,
      statusChanged: true,
      afterKey: 'WEB-3',
      beforeKey: null,
    });
    expect(planMove(b, 'WEB-1', 'c3', 0)).toBeNull();
  });

  it('applies a move optimistically without mutating the input and updates WIP counts', () => {
    const b = board();
    const next = applyMove(b, 'WEB-1', 'c2', 0);
    expect(b.columns[0]?.issues).toHaveLength(2);
    expect(next.columns[0]?.issues.map((c) => c.key)).toEqual(['WEB-2']);
    expect(next.columns[0]?.over_wip_limit).toBe(false);
    expect(next.columns[1]?.issues.map((c) => c.key)).toEqual(['WEB-1', 'WEB-3']);
    expect(applyMove(b, 'WEB-1', 'c3', 0)).toBe(b);
  });
});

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
  permissions: ['issue.transition', 'project.view'],
  created_at: '2026-10-27T00:00:00Z',
};

describe('board page', () => {
  it('shows columns, WIP state and moves a card through the menu with If-Match', async () => {
    let current = board();
    const calls = mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(current),
      'POST /orgs/acme/issues/WEB-1/move': () => {
        current = {
          ...current,
          columns: current.columns.map((c, i) => ({
            ...c,
            issues:
              i === 0
                ? c.issues.slice(1)
                : i === 1
                  ? [...c.issues, card('WEB-1', DOING, 2)]
                  : c.issues,
          })),
        };
        return json(card('WEB-1', DOING, 2));
      },
    });
    renderApp('/o/acme/p/WEB/board');
    expect(await screen.findByRole('heading', { name: 'WEB board' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    // Nothing on the board advertises an unbuilt feature (M2).
    expect(screen.queryByRole('button', { name: /Advanced filters/i })).toBeNull();
    expect(screen.queryByText(/not available yet/i)).toBeNull();
    // Without permission to create issues the column menu would be empty, so it is not offered.
    expect(screen.queryByRole('button', { name: /^Column actions for / })).toBeNull();
    expect(screen.getByText(/over limit/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More actions for WEB-1' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Doing' }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST')).toBe(true);
    });
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.headers.get('If-Match')).toBe('"v1"');
    expect(post?.body).toEqual({ to_status_id: DOING, after_key: 'WEB-3' });
    const doing = screen.getByRole('region', { name: /Doing/ });
    await waitFor(() => {
      expect(within(doing).getByRole('link', { name: 'WEB-1' })).toBeInTheDocument();
    });
  });

  describe('sprint card (scrum)', () => {
    const DAY = 86_400_000;
    const start = new Date(Date.now() - 3.5 * DAY);
    const SPRINT = {
      id: 'sp1',
      project_key: 'WEB',
      name: 'Sprint 1',
      goal: 'Ship mobile board polish',
      state: 'active',
      start_at: start.toISOString(),
      end_at: new Date(start.getTime() + 14 * DAY).toISOString(),
      completed_at: null,
      issue_count: 4,
      points_total: 0,
      points_done: 0,
    };
    const scrumMocks = (projects: Response) => ({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () =>
        json({ ...PROJECT, board_type: 'scrum', permissions: ['project.view'] }),
      'GET /orgs/acme/projects/WEB/board': () =>
        json({
          ...board(),
          board_type: 'scrum',
          sprint: { id: 'sp1', name: 'Sprint 1', state: 'active' },
        }),
      'GET /orgs/acme/projects/WEB/backlog': () =>
        json({
          project_key: 'WEB',
          truncated: false,
          backlog: [],
          sprints: [{ sprint: SPRINT, issues: [] }],
        }),
      'GET /orgs/acme/projects': () => projects,
    });

    it('shows the active sprint chip and real progress from the project list', async () => {
      mockApi(
        scrumMocks(
          json({
            items: [
              {
                key: 'WEB',
                name: 'Website',
                board_type: 'scrum',
                archived: false,
                my_role: 'member',
                issue_count: 4,
                done_count: 1,
                active_sprint: 'Sprint 1',
              },
            ],
          }),
        ),
      );
      renderApp('/o/acme/p/WEB/board');
      expect(await screen.findByText('Sprint 1 · active')).toBeInTheDocument();
      const done = await screen.findByRole('progressbar', { name: 'Sprint issues done' });
      expect(done).toHaveAttribute('aria-valuenow', '1');
      expect(done).toHaveAttribute('aria-valuemax', '4');
      expect(screen.getByText('1 / 4')).toBeInTheDocument();
      const time = await screen.findByRole('progressbar', { name: 'Sprint time elapsed' });
      expect(time).toHaveAttribute('aria-valuenow', '3');
      expect(time).toHaveAttribute('aria-valuemax', '14');
      expect(screen.getByText('3 / 14 days')).toBeInTheDocument();
      expect(screen.getByText('Ship mobile board polish')).toBeInTheDocument();
    });

    it('leaves out the done bar until the project counts are available', async () => {
      mockApi(scrumMocks(problem(500, 'internal_error')));
      renderApp('/o/acme/p/WEB/board');
      expect(
        await screen.findByRole('progressbar', { name: 'Sprint time elapsed' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('progressbar', { name: 'Sprint issues done' })).toBeNull();
    });
  });

  it('keeps the drag handle and the move menu reachable by name on every card', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
    });
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('heading', { name: 'WEB board' });
    for (const key of ['WEB-1', 'WEB-2', 'WEB-3']) {
      expect(screen.getByRole('button', { name: `More actions for ${key}` })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: new RegExp(`^Drag ${key}:`) })).toBeInTheDocument();
    }
  });

  it('rolls the board back and shows an error when the server rejects the move', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
      'POST /orgs/acme/issues/WEB-1/move': () => problem(412, 'version_conflict'),
    });
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('heading', { name: 'WEB board' });
    await userEvent.click(screen.getByRole('button', { name: 'More actions for WEB-1' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Doing' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The board was restored');
    const todo = screen.getByRole('region', { name: /To Do/ });
    expect(within(todo).getByRole('link', { name: 'WEB-1' })).toBeInTheDocument();
  });

  it('shows allowlisted copy when move is forbidden', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
      'POST /orgs/acme/issues/WEB-1/move': () =>
        problem(403, 'forbidden', { detail: 'You cannot move issues in this project' }),
    });
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('heading', { name: 'WEB board' });
    await userEvent.click(screen.getByRole('button', { name: 'More actions for WEB-1' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Doing' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The board was restored');
    expect(alert).not.toHaveTextContent('You cannot move issues');
    expect(alert.textContent).toMatch(/permission/i);
  });

  it('offers no move controls without the transition permission', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json({ ...PROJECT, permissions: ['project.view'] }),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
    });
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('heading', { name: 'WEB board' });
    expect(
      screen.queryByRole('button', { name: 'More actions for WEB-1' }),
    ).not.toBeInTheDocument();
  });

  it('offers a column menu with only working actions to people who can create issues', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () =>
        json({ ...PROJECT, permissions: [...PROJECT.permissions, 'issue.create'] }),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
    });
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('heading', { name: 'WEB board' });
    const menuButton = screen.getAllByRole('button', { name: /^Column actions for / })[0];
    if (!menuButton) throw new Error('column menu missing');
    await userEvent.click(menuButton);
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Create issue']);
    expect(screen.queryByText(/not available yet/i)).toBeNull();
  });

  it('opens issue detail when the card title is clicked', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
      'GET /orgs/acme/issues/WEB-1': () => json(card('WEB-1', TODO, 1)),
    });
    renderApp('/o/acme/p/WEB/board');
    await screen.findByRole('heading', { name: 'WEB board' });
    const todo = screen.getByRole('region', { name: /To Do/ });
    await userEvent.click(within(todo).getByRole('link', { name: 'Summary WEB-1' }));
    expect(await screen.findByRole('heading', { name: /WEB-1/i })).toBeInTheDocument();
  });

  it('shows filter-empty copy when filters hide all cards in a column', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
    });
    renderApp('/o/acme/p/WEB/board?q=nomatch');
    await screen.findByRole('heading', { name: 'WEB board' });
    expect(screen.getAllByText('No issues match your search').length).toBeGreaterThan(0);
  });

  it('filters cards client-side from the URL', async () => {
    mockApi({
      'GET /auth/session': () => json(SESSION),
      'GET /orgs/acme/projects/WEB': () => json(PROJECT),
      'GET /orgs/acme/projects/WEB/board': () => json(board()),
    });
    renderApp('/o/acme/p/WEB/board?q=WEB-2');
    await screen.findByRole('heading', { name: 'WEB board' });
    expect(screen.queryByRole('link', { name: 'WEB-1' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WEB-2' })).toBeInTheDocument();
  });
});
