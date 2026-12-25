import type { ProjectListItem } from '../../../lib/api/types';

import { donePercent } from './OrgDashboardHeader';
import { projectProgress } from './ProjectDashboardCard';

const project = (overrides: Partial<ProjectListItem>): ProjectListItem => ({
  key: 'WEB',
  name: 'Website',
  board_type: 'kanban',
  issue_count: 0,
  done_count: 0,
  active_sprint: null,
  archived: false,
  my_role: 'admin',
  ...overrides,
});

describe('projectProgress (only from real counts)', () => {
  it('measures a kanban project over all its issues', () => {
    expect(projectProgress(project({ issue_count: 8, done_count: 2 }))).toEqual({
      percent: 25,
      scope: 'All issues',
    });
  });

  it('measures a scrum project over its active sprint, named', () => {
    expect(
      projectProgress(
        project({ board_type: 'scrum', active_sprint: 'Sprint 3', issue_count: 3, done_count: 3 }),
      ),
    ).toEqual({ percent: 100, scope: 'Sprint 3' });
  });

  it('shows no percentage when there is nothing to measure', () => {
    expect(projectProgress(project({ issue_count: 0 }))).toBeNull();
    expect(
      projectProgress(project({ board_type: 'scrum', active_sprint: null, issue_count: 5 })),
    ).toBeNull();
  });
});

describe('donePercent', () => {
  it('is the real share of done issues, and null when unknown or empty', () => {
    expect(donePercent(10, 2)).toBe(20);
    expect(donePercent(0, 0)).toBeNull();
    expect(donePercent(null, 2)).toBeNull();
    expect(donePercent(4, null)).toBeNull();
  });
});
