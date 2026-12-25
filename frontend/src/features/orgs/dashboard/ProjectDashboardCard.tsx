import { MoreHorizontal } from '../../../components/icons';
import { Link } from 'react-router';

import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { IconButton } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/Overlay';
import { cn } from '../../../lib/cn';
import type { ProjectListItem } from '../../../lib/api/types';
import { useStarred } from '../../../app/shell/navPrefs';
import { useSetArchived } from '../../projects/api';

import type { ProjectCardStats } from './hooks/useProjectCardStats';

export function boardTypeLabel(type: ProjectListItem['board_type']) {
  return type === 'scrum' ? 'Scrum' : 'Kanban';
}

export function roleLabel(role: string | null | undefined) {
  if (!role) return null;
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function memberCountLabel(count: number) {
  return count === 1 ? '1 member' : `${count} members`;
}

/** The "⋯" menu of a project: open, settings, star and archive. Shared by cards and table rows. */
export function ProjectActionsMenu({ org, project }: { org: string; project: ProjectListItem }) {
  const boardHref = `/o/${org}/p/${project.key}/board`;
  const settingsHref = `/o/${org}/p/${project.key}`;
  const archive = useSetArchived(org, project.key);
  const canArchive = project.my_role === 'admin';
  const { isStarred, toggle: toggleStar } = useStarred(org);
  const starred = isStarred(project.key);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label={`Actions for ${project.name}`} size="sm" className="shrink-0">
          <MoreHorizontal className="size-4" aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to={boardHref}>Open board</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={settingsHref}>Project settings</Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            toggleStar({ key: project.key, name: project.name });
          }}
        >
          {starred ? 'Unstar project' : 'Star project'}
        </DropdownMenuItem>
        {canArchive ? (
          <DropdownMenuItem
            disabled={archive.isPending}
            onSelect={() => {
              archive.mutate(!project.archived);
            }}
          >
            {project.archived ? 'Unarchive project' : 'Archive project'}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProjectStatsLine({
  project,
  stats,
  pending,
}: {
  project: ProjectListItem;
  stats: ProjectCardStats | undefined;
  pending: boolean;
}) {
  const issues = project.issue_count === 1 ? '1 issue' : `${project.issue_count} issues`;
  if (!stats && pending) {
    return (
      <p className="text-xs text-fg-subtle" aria-busy="true">
        {issues} · …
      </p>
    );
  }
  return (
    <p className="text-xs tabular-nums text-fg-subtle">
      {stats ? `${issues} · ${memberCountLabel(stats.memberCount)}` : issues}
    </p>
  );
}

/** What the card's progress bar measures, from data the API already returns: all issues of a
 * kanban project, or the active sprint of a scrum project. `null` when there is nothing to
 * measure (no issues, or a scrum project without an active sprint). */
export function projectProgress(project: ProjectListItem): {
  percent: number;
  scope: string;
} | null {
  if (project.board_type === 'scrum' && !project.active_sprint) return null;
  if (project.issue_count <= 0) return null;
  const percent = Math.round((project.done_count / project.issue_count) * 100);
  return {
    percent: Math.min(100, Math.max(0, percent)),
    scope:
      project.board_type === 'scrum' ? (project.active_sprint ?? 'Active sprint') : 'All issues',
  };
}

/** Project card of the grid view: header, pills, description, real progress, footer. */
export function ProjectDashboardCard({
  org,
  project,
  description,
  stats,
  statsPending = false,
}: {
  org: string;
  project: ProjectListItem;
  description?: string | null;
  stats?: ProjectCardStats;
  statsPending?: boolean;
}) {
  const boardHref = `/o/${org}/p/${project.key}/board`;
  const label = `${project.key} — ${project.name}`;
  const progress = projectProgress(project);

  return (
    <Card className="org-dash-card relative flex h-full flex-col gap-3 p-4 transition-shadow hover:shadow-md">
      <div className="absolute right-2 top-2 z-10">
        <ProjectActionsMenu org={org} project={project} />
      </div>
      <div className="flex items-start gap-3 pr-8">
        <Avatar name={project.name} size="md" className="shrink-0 rounded-md" />
        <div className="min-w-0">
          {/* Stretched link: its label is exactly its text, and its click area is the card. */}
          <Link
            to={boardHref}
            aria-label={label}
            className="group block rounded-md no-underline outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-accent"
          >
            <span className="block truncate text-base font-semibold text-fg group-hover:text-accent">
              {project.name}
            </span>
            <span className="block font-mono text-xs text-fg-subtle">{project.key}</span>
          </Link>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="accent" pill>
          {boardTypeLabel(project.board_type)}
        </Badge>
        {project.archived ? (
          <Badge tone="warning" pill>
            Archived
          </Badge>
        ) : (
          <Badge tone="success" variant="outline" pill>
            <span className="size-1.5 rounded-full bg-success" aria-hidden />
            Active
          </Badge>
        )}
        {project.my_role && project.my_role !== 'admin' ? (
          <Badge pill>{roleLabel(project.my_role)}</Badge>
        ) : null}
      </div>
      {description ? (
        <p className="line-clamp-2 text-support leading-relaxed text-fg-muted">{description}</p>
      ) : null}
      <div className="mt-auto space-y-1.5 rounded-md bg-surface-2/70 p-3">
        {progress ? (
          <>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate text-fg-muted">{progress.scope}</span>
              <span className="font-semibold tabular-nums text-fg">{progress.percent}% done</span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label={`${project.name} progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percent}
            >
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </>
        ) : (
          <p className="text-xs text-fg-subtle">
            {project.board_type === 'scrum' && !project.active_sprint
              ? 'No active sprint'
              : 'No issues yet'}
          </p>
        )}
      </div>
      <ProjectStatsLine project={project} stats={stats} pending={statsPending} />
    </Card>
  );
}

export function CreateProjectDashboardCard({ org }: { org: string }) {
  return (
    <Link
      to={`/o/${org}/projects/new`}
      className={cn(
        'group flex h-full min-h-36 flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center no-underline',
        'border-line bg-surface transition-colors',
        'hover:border-accent hover:bg-accent-soft/40',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
      )}
      aria-label="Create new project"
    >
      <span className="org-dash-on-accent-soft flex size-12 items-center justify-center rounded-full bg-accent-soft">
        <span className="text-2xl font-light leading-none" aria-hidden>
          +
        </span>
      </span>
      <p className="mt-3 text-sm font-medium text-fg">Create new project</p>
      <p className="mt-1 max-w-[14rem] text-xs leading-relaxed text-fg-subtle">
        Start a new project to plan, track and manage your work.
      </p>
    </Link>
  );
}
