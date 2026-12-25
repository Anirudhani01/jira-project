import { Search } from '../../components/icons';
import { useParams, useSearchParams } from 'react-router';

import { Button } from '../../components/ui/Button';
import { EmptyState, Skeleton } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/States';
import { UxSearchEmpty } from '../../components/ux/UxSearchEmpty';

import { useIssues, useIssueTypes, usePriorities } from './api';
import { IssueListColumnPicker } from './IssueListColumnPicker';
import { useIssueListColumns } from './issueListColumns';
import { DEFAULT_ISSUE_LIST_SORT, type IssueListSort } from './issueListSort';
import { readIssueListSort } from './issueListSearchParams';
import { IssueListTable } from './IssueListTable';
import { JqlBar, queryProblem } from './JqlBar';

/** Columns are remembered per organization here, not per project. */
const ALL_PROJECTS = '*';

/** Search issues across every project the signed-in person can see, with free text and queries. */
export function OrgIssuesPage() {
  const { org = '' } = useParams();
  const [search, setSearch] = useSearchParams();
  const types = useIssueTypes(org);
  const priorities = usePriorities(org);
  const { visible: columns, setColumn, reset } = useIssueListColumns(org, ALL_PROJECTS);
  const sort = readIssueListSort(search);
  const jql = search.get('jql') ?? '';
  const text = search.get('q') ?? '';
  const issues = useIssues(org, {
    sort,
    ...(jql ? { jql } : {}),
    ...(text ? { q: text } : {}),
  });

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(search);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearch(next);
  };
  const setSort = (next: IssueListSort) => {
    setParam('sort', next === DEFAULT_ISSUE_LIST_SORT ? '' : next);
  };

  const items = issues.data?.pages.flatMap((page) => page.items) ?? [];
  const filtered = jql !== '' || text !== '';
  const problem = queryProblem(issues.error);

  return (
    <section aria-labelledby="org-issues-title" className="w-full space-y-6">
      <PageHeader
        titleId="org-issues-title"
        title="Issues"
        description="Search every project you can see, by text or with a query."
      />

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <form
            role="search"
            className="min-w-0 flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get('q');
              setParam('q', typeof value === 'string' ? value.trim() : '');
            }}
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
                aria-hidden="true"
              />
              <Input
                key={text}
                name="q"
                type="search"
                aria-label="Search issues"
                maxLength={200}
                placeholder="Search by text or key (e.g. WEB-12)"
                defaultValue={text}
                className="pl-9"
              />
            </div>
          </form>
          {items.length > 0 ? (
            <IssueListColumnPicker visible={columns} onSetColumn={setColumn} onReset={reset} />
          ) : null}
        </div>
        <JqlBar
          key={jql}
          value={jql}
          error={issues.error}
          onApply={(next) => {
            setParam('jql', next);
          }}
        />
        {items.length > 0 ? (
          <p className="text-sm tabular-nums text-fg-muted">
            {items.length}
            {issues.hasNextPage ? '+' : ''} issue{items.length === 1 ? '' : 's'}
          </p>
        ) : null}
      </div>

      {issues.isPending ? (
        <div role="status" aria-label="Loading issues…" className="space-y-2">
          <span className="sr-only">Loading issues…</span>
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : null}
      {issues.isError && problem === null ? <ErrorState error={issues.error} /> : null}

      {issues.isSuccess && items.length === 0 && filtered ? (
        <UxSearchEmpty
          query={text}
          scope="issues"
          filtersActive={jql !== ''}
          onClearFilters={() => {
            setParam('jql', '');
          }}
          {...(text
            ? {
                onClearQuery: () => {
                  setParam('q', '');
                },
              }
            : {})}
        />
      ) : null}
      {issues.isSuccess && items.length === 0 && !filtered ? (
        <EmptyState
          title="No issues yet"
          description="Issues from the projects you can see appear here."
        />
      ) : null}

      {items.length > 0 ? (
        <div className="space-y-4">
          <div className="max-h-[min(70vh,48rem)] overflow-auto rounded-lg border border-line">
            <IssueListTable
              org={org}
              items={items}
              columns={columns}
              types={types.data ?? []}
              priorities={priorities.data ?? []}
              members={[]}
              sort={sort}
              onSort={setSort}
              canEdit={false}
              canAssign={false}
              canTransition={false}
            />
          </div>
          {issues.hasNextPage ? (
            <Button
              type="button"
              variant="secondary"
              disabled={issues.isFetchingNextPage}
              onClick={() => {
                void issues.fetchNextPage();
              }}
            >
              {issues.isFetchingNextPage ? 'Loading…' : 'Load more'}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
