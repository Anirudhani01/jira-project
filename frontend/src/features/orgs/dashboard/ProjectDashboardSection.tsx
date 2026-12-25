import { useQueries } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { UxSearchEmpty } from '../../../components/ux/UxSearchEmpty';
import { EmptyState } from '../../../components/ui/Card';
import { suggestProjectQuery } from '../../../lib/ux/searchSuggest';
import { ErrorState, ProjectGridSkeleton } from '../../../components/ui/States';
import { apiFetch } from '../../../lib/api/client';
import type { Project } from '../../../lib/api/types';
import { projectKey, useProjects } from '../../projects/api';

import {
  applyProjectDashboardFilters,
  DEFAULT_PROJECT_DASHBOARD_FILTERS,
  parseProjectDashboardFilters,
  projectDashboardFiltersActive,
  projectDashboardNonQueryFiltersActive,
  type ProjectDashboardFilters,
} from './projectDashboardFilters';
import { useProjectCardStats } from './hooks/useProjectCardStats';
import { CreateProjectDashboardCard, ProjectDashboardCard } from './ProjectDashboardCard';
import { ProjectDashboardTable } from './ProjectDashboardTable';
import { ProjectDashboardToolbar } from './ProjectDashboardToolbar';

const projectPath = (org: string, key: string) =>
  `/orgs/${encodeURIComponent(org)}/projects/${encodeURIComponent(key)}`;

/** Loads descriptions after the project list resolves (secondary data). */
function useProjectDescriptions(org: string, keys: string[]) {
  const queries = useQueries({
    queries: keys.map((key) => ({
      queryKey: projectKey(org, key),
      queryFn: () => apiFetch<Project>(projectPath(org, key)),
      staleTime: 120_000,
      enabled: keys.length > 0,
    })),
  });

  return useMemo(() => {
    const map = new Map<string, string | null>();
    keys.forEach((key, index) => {
      const data = queries[index]?.data;
      if (data) map.set(key, data.description);
    });
    return map;
  }, [keys, queries]);
}

export function ProjectDashboardSection({ org, canCreate }: { org: string; canCreate: boolean }) {
  const [params, setParams] = useSearchParams();
  const filters = parseProjectDashboardFilters(params);
  const projects = useProjects(org);

  const setFilters = useCallback(
    (patch: Partial<ProjectDashboardFilters>) => {
      const next = { ...filters, ...patch };
      const sp = new URLSearchParams();
      if (next.q.trim()) sp.set('q', next.q.trim());
      if (next.boardType !== DEFAULT_PROJECT_DASHBOARD_FILTERS.boardType)
        sp.set('type', next.boardType);
      if (next.status !== DEFAULT_PROJECT_DASHBOARD_FILTERS.status) sp.set('status', next.status);
      if (next.sort !== DEFAULT_PROJECT_DASHBOARD_FILTERS.sort) sp.set('sort', next.sort);
      if (next.view !== DEFAULT_PROJECT_DASHBOARD_FILTERS.view) sp.set('view', next.view);
      setParams(sp, { replace: true });
    },
    [filters, setParams],
  );

  const allItems = projects.data ?? [];
  const filtered = applyProjectDashboardFilters(allItems, filters);
  const descriptionKeys = useMemo(() => filtered.map((p) => p.key), [filtered]);
  // Descriptions only appear on the grid cards, so the table skips those requests.
  const descriptions = useProjectDescriptions(
    org,
    projects.isSuccess && filters.view === 'grid' ? descriptionKeys : [],
  );
  const cardStats = useProjectCardStats(org, descriptionKeys, projects.isSuccess);

  if (projects.isPending) return <ProjectGridSkeleton />;
  if (projects.isError) {
    return <ErrorState error={projects.error} onRetry={() => void projects.refetch()} />;
  }

  const showCreate = canCreate && filters.status !== 'archived';
  const empty = filtered.length === 0;
  const nonQueryFiltersActive = projectDashboardNonQueryFiltersActive(filters);
  const searchOrFilterEmpty =
    empty && (allItems.length > 0 || projectDashboardFiltersActive(filters));
  const suggestion =
    searchOrFilterEmpty && filters.q.trim()
      ? suggestProjectQuery(
          filters.q,
          allItems.map((p) => ({ key: p.key, name: p.name })),
        )
      : null;

  return (
    <section aria-labelledby="org-projects-heading" className="space-y-4">
      <h2 id="org-projects-heading" className="sr-only">
        Projects
      </h2>
      <ProjectDashboardToolbar
        filters={filters}
        onChange={setFilters}
        resultCount={filtered.length}
      />
      {searchOrFilterEmpty ? (
        <UxSearchEmpty
          query={filters.q}
          scope="projects"
          filtersActive={nonQueryFiltersActive}
          onClearFilters={() => {
            setFilters({ ...DEFAULT_PROJECT_DASHBOARD_FILTERS, q: filters.q });
          }}
          {...(filters.q.trim()
            ? {
                onClearQuery: () => {
                  setFilters({ q: '' });
                },
              }
            : {})}
          {...(suggestion
            ? {
                suggestion: {
                  label: suggestion.label,
                  onApply: () => {
                    setFilters({ q: suggestion.applyValue });
                  },
                },
              }
            : {})}
        />
      ) : empty && !showCreate ? (
        <EmptyState
          title="No matching projects"
          description="Try adjusting your search or filters."
        />
      ) : empty ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <CreateProjectDashboardCard org={org} />
        </div>
      ) : filters.view === 'grid' ? (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => {
            const stats = cardStats.data?.get(project.key);
            return (
              <ProjectDashboardCard
                key={project.key}
                org={org}
                project={project}
                description={descriptions.get(project.key) ?? null}
                {...(stats ? { stats } : {})}
                statsPending={cardStats.isPending || cardStats.isFetching}
              />
            );
          })}
        </div>
      ) : (
        <ProjectDashboardTable
          org={org}
          projects={filtered}
          stats={cardStats.data}
          statsPending={cardStats.isPending || cardStats.isFetching}
        />
      )}
    </section>
  );
}
