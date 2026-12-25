import { CheckCircle2, CircleDot, FolderKanban, Users } from '../../../components/icons';
import { Link } from 'react-router';

import { Button } from '../../../components/ui/Button';
import { StatTile } from '../../../components/ui/Card';
import { useSession } from '../../auth/api';

const count = (value: number | null) => value ?? '—';

/** Share of the issues in play that are done, or null when it cannot be computed. */
export function donePercent(issueTotal: number | null, doneTotal: number | null): number | null {
  if (issueTotal === null || doneTotal === null || issueTotal <= 0) return null;
  return Math.round((doneTotal / issueTotal) * 100);
}

export function OrgDashboardHeader({
  orgName,
  orgSlug,
  canCreateProject,
  canInviteMembers,
  projectCount,
  issueTotal,
  doneTotal = null,
  memberCount,
  showTotals = true,
}: {
  orgName: string;
  orgSlug: string;
  canCreateProject: boolean;
  canInviteMembers: boolean;
  /** Totals once loaded; `null` while loading or on error (shown as "—"). */
  projectCount: number | null;
  issueTotal: number | null;
  doneTotal?: number | null;
  memberCount: number | null;
  /** The stat tiles belong to the Projects tab (the dashboard); other tabs keep the title. */
  showTotals?: boolean;
}) {
  const session = useSession();
  const displayName = session.data?.user.display_name ?? '';
  const firstName = displayName.split(/\s+/)[0] || 'there';
  const percent = donePercent(issueTotal, doneTotal);

  return (
    <header className="org-dash-header space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold leading-tight tracking-tight text-fg">{orgName}</h1>
          <p className="text-support text-fg-subtle">
            Projects, work in progress and recent activity in this organization.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canInviteMembers ? (
            <Button variant="secondary" size="sm" className="org-dash-btn-secondary" asChild>
              <Link to={`/o/${orgSlug}/settings/members`}>Invite members</Link>
            </Button>
          ) : null}
          {canCreateProject ? (
            <Button variant="primary" size="sm" className="org-dash-btn-primary" asChild>
              <Link to={`/o/${orgSlug}/projects/new`}>New project</Link>
            </Button>
          ) : null}
        </div>
      </div>
      {showTotals ? (
        <section aria-label="Organization totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Projects"
            value={count(projectCount)}
            icon={<FolderKanban className="size-4" />}
          />
          <StatTile
            label="Issues in play"
            value={count(issueTotal)}
            tone="info"
            icon={<CircleDot className="size-4" />}
            note="Kanban boards and active sprints"
          />
          <StatTile
            label="Done"
            value={count(doneTotal)}
            tone="success"
            icon={<CheckCircle2 className="size-4" />}
            {...(percent === null ? {} : { note: `${percent}% of issues in play` })}
          />
          <StatTile
            label="Members"
            value={count(memberCount)}
            tone="neutral"
            icon={<Users className="size-4" />}
          />
        </section>
      ) : null}
      <p className="sr-only">Signed in as {firstName}</p>
    </header>
  );
}
