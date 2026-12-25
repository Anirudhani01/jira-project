import {
  Bell,
  CheckCircle2,
  CircleDot,
  FolderKanban,
  Plus,
  Search,
  Settings,
  Users,
} from '../components/icons';
import { useState } from 'react';

import { Alert } from '../components/ui/Alert';

import { Avatar, AvatarStack } from '../components/ui/Avatar';
import { Badge, Count } from '../components/ui/Badge';
import { Button, IconButton, type ButtonProps } from '../components/ui/Button';
import { Breadcrumbs, Pagination } from '../components/ui/Navigation';
import { Card, EmptyState, Skeleton, StatTile } from '../components/ui/Card';
import { Checkbox, Radio, Select, Switch, SwitchCard } from '../components/ui/Controls';
import { Field, Input, Textarea } from '../components/ui/Input';
import { PriorityIcon, StatusLozenge, TypeIcon } from '../components/ui/IssueIcons';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
} from '../components/ui/Overlay';
import {
  UxEmptyState,
  UxErrorState,
  UxOfflineNotice,
  UxPermissionDenied,
  UxSearchEmpty,
  UxSlowHint,
} from '../components/ux';
import { toUxPermissionDeniedProps } from '../lib/ux/permissionDenied';
import { ErrorState, LoadingState, ProjectGridSkeleton } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { ApiError, networkError } from '../lib/api/errors';
import { THEME_OPTIONS, useTheme, type ThemePreference } from '../theme/ThemeProvider';

const SWATCHES: [string, string][] = [
  ['Background', 'bg-bg'],
  ['Surface', 'bg-surface'],
  ['Surface 2', 'bg-surface-2'],
  ['Sidebar', 'bg-sidebar'],
  ['Border', 'bg-line'],
  ['Input border', 'bg-control'],
  ['Text', 'bg-fg'],
  ['Secondary text', 'bg-fg-muted'],
  ['Muted text', 'bg-fg-subtle'],
  ['Primary', 'bg-accent'],
  ['Primary light', 'bg-accent-soft'],
  ['Primary border', 'bg-accent-border'],
  ['Success', 'bg-success'],
  ['Warning', 'bg-warning'],
  ['Error text', 'bg-danger'],
  ['Error border', 'bg-danger-border'],
  ['Info', 'bg-info'],
  ['Success light', 'bg-success-soft'],
];

const BUTTON_VARIANTS: [NonNullable<ButtonProps['variant']>, string][] = [
  ['primary', 'Primary'],
  ['secondary', 'Secondary'],
  ['subtle', 'Subtle'],
  ['ghost', 'Ghost'],
  ['danger', 'Destructive'],
  ['link', 'Link'],
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`ds-${title}`} className="space-y-3">
      <h2 id={`ds-${title}`} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Development-only component gallery (route `/__design`): every primitive and state in one
 * place, used for visual QA and the accessibility checks. */
export function DesignPage() {
  const { preference, setPreference } = useTheme();
  const toast = useToast();
  const [switchOn, setSwitchOn] = useState(true);
  const [pageNumber, setPageNumber] = useState(1);
  return (
    <div className="space-y-10">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Design system</h1>
        <label className="flex items-center gap-2 text-sm">
          Theme
          <Select
            value={preference}
            onChange={(e) => {
              setPreference(e.target.value as ThemePreference);
            }}
            className="w-32"
          >
            {THEME_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
      </header>

      <Section title="Foundations">
        <p className="max-w-prose text-sm text-fg-muted">
          Every colour below is a role token from <code>src/index.css</code>; components never use
          raw colours. Switch the theme above to see light, paper and dark.
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-support font-semibold text-fg-muted">Colour roles</h3>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SWATCHES.map(([label, cls]) => (
                <li key={label} className="flex items-center gap-2 text-xs text-fg-muted">
                  <span className={`size-6 shrink-0 rounded-sm border border-line ${cls}`} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-support font-semibold text-fg-muted">Type scale</h3>
            <div className="space-y-1 rounded-lg border border-line bg-surface p-4">
              <p className="text-2xl font-semibold">Page title · 24 / 600</p>
              <p className="text-lg font-semibold">Section title · 18 / 600</p>
              <p className="text-base font-semibold">Card title · 16 / 600</p>
              <p className="text-sm">Body text · 14 / 400</p>
              <p className="text-support text-fg-muted">Supporting text · 13 / 400</p>
              <p className="text-xs text-fg-subtle">Metadata · 12 / 400</p>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-support font-semibold text-fg-muted">Radius and elevation</h3>
            <div className="flex flex-wrap items-end gap-3 text-xs text-fg-muted">
              <span className="grid size-16 place-items-center rounded-sm border border-line bg-surface">
                6 px
              </span>
              <span className="grid size-16 place-items-center rounded-md border border-line bg-surface">
                8 px
              </span>
              <span className="grid size-16 place-items-center rounded-lg border border-line bg-surface shadow-sm">
                card
              </span>
              <span className="grid size-16 place-items-center rounded-lg border border-line bg-surface shadow-md">
                menu
              </span>
              <span className="grid size-16 place-items-center rounded-xl border border-line bg-surface shadow-lg">
                dialog
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-support font-semibold text-fg-muted">Icons</h3>
            <p className="text-xs text-fg-subtle">
              One outline set (lucide), 16 px in controls, 2 px stroke.
            </p>
            <div className="flex flex-wrap gap-3 text-fg-muted">
              <Search className="size-4" aria-hidden="true" />
              <Bell className="size-4" aria-hidden="true" />
              <Plus className="size-4" aria-hidden="true" />
              <Settings className="size-4" aria-hidden="true" />
              <Users className="size-4" aria-hidden="true" />
              <FolderKanban className="size-4" aria-hidden="true" />
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Buttons">
        <p className="text-sm text-fg-muted">
          Hover, pressed and keyboard focus are live: hover a button or press Tab to see them.
        </p>
        <div className="overflow-x-auto">
          <table className="text-sm">
            <caption className="sr-only">Button variants and states</caption>
            <thead>
              <tr className="text-left text-xs text-fg-subtle">
                <th scope="col" className="pb-2 pr-4 font-semibold">
                  Variant
                </th>
                <th scope="col" className="pb-2 pr-4 font-semibold">
                  Default
                </th>
                <th scope="col" className="pb-2 pr-4 font-semibold">
                  Disabled
                </th>
                <th scope="col" className="pb-2 pr-4 font-semibold">
                  Loading
                </th>
                <th scope="col" className="pb-2 font-semibold">
                  Small, with icon
                </th>
              </tr>
            </thead>
            <tbody>
              {BUTTON_VARIANTS.map(([variant, label]) => (
                <tr key={variant}>
                  <th scope="row" className="py-1.5 pr-4 text-left font-normal text-fg-muted">
                    {label}
                  </th>
                  <td className="py-1.5 pr-4">
                    <Button variant={variant}>{label}</Button>
                  </td>
                  <td className="py-1.5 pr-4">
                    <Button variant={variant} disabled>
                      {label}
                    </Button>
                  </td>
                  <td className="py-1.5 pr-4">
                    <Button variant={variant} loading>
                      Saving
                    </Button>
                  </td>
                  <td className="py-1.5">
                    <Button variant={variant} size="sm">
                      <Plus className="size-4" aria-hidden="true" /> Add
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-fg-muted">Icon-only (always named, with a tooltip):</span>
          <Tooltip label="Notifications">
            <IconButton label="Notifications">
              <Bell className="size-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>
          <Tooltip label="Settings">
            <IconButton label="Settings">
              <Settings className="size-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </div>
      </Section>

      <Section title="Form controls">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="grid gap-3">
            <Field label="Default" hint="A short, specific title.">
              {(props) => <Input placeholder="e.g. Login button misaligned" {...props} />}
            </Field>
            <Field label="Filled">
              {(props) => <Input defaultValue="Checkout total rounding" {...props} />}
            </Field>
            <Field label="Required" required>
              {(props) => <Input required placeholder="Summary" {...props} />}
            </Field>
            <Field label="With error" error="Enter at least two characters.">
              {(props) => (
                <div className="relative">
                  <Search
                    className="absolute left-2 top-2 size-4 text-fg-subtle"
                    aria-hidden="true"
                  />
                  <Input className="pl-8" defaultValue="a" {...props} />
                </div>
              )}
            </Field>
            <Field label="Disabled">
              {(props) => <Input disabled defaultValue="Read-only value" {...props} />}
            </Field>
            <Field label="Description">{(props) => <Textarea {...props} />}</Field>
          </div>
          <div className="grid content-start gap-4">
            <Field label="Select">
              {(props) => (
                <Select {...props} defaultValue="medium">
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </Select>
              )}
            </Field>
            <Field label="Date">
              {(props) => <Input type="date" defaultValue="2026-12-06" {...props} />}
            </Field>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-fg">Checkboxes</legend>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox defaultChecked /> Checked
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox /> Unchecked
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked="indeterminate" /> Some selected
              </label>
              <label className="flex items-center gap-2 text-sm text-fg-disabled">
                <Checkbox disabled /> Disabled
              </label>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-fg">Radio group</legend>
              {(['Kanban', 'Scrum'] as const).map((board) => (
                <label key={board} className="flex items-center gap-2 text-sm">
                  <Radio name="ds-board" defaultChecked={board === 'Kanban'} /> {board}
                </label>
              ))}
            </fieldset>
            <label className="flex items-center gap-2 text-sm">
              <Switch defaultChecked aria-label="Email notifications" /> Email notifications
            </label>
            <SwitchCard
              title="Story points"
              description="Allow story points on issues in this organization."
              icon={<Settings className="size-4" />}
              checked={switchOn}
              onCheckedChange={setSwitchOn}
            />
          </div>
        </div>
      </Section>

      <Section title="Badges, status and people">
        <div className="space-y-2">
          {(['soft', 'solid', 'outline'] as const).map((variant) => (
            <div key={variant} className="flex flex-wrap items-center gap-2">
              <span className="w-16 text-xs text-fg-subtle">{variant}</span>
              {(['neutral', 'accent', 'info', 'success', 'warning', 'danger'] as const).map(
                (tone) => (
                  <Badge key={tone} tone={tone} variant={variant} pill={variant !== 'soft'}>
                    {tone}
                  </Badge>
                ),
              )}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {(['Epic', 'Story', 'Task', 'Bug', 'Sub-task'] as const).map((name) => (
            <span key={name} className="flex items-center gap-2 text-sm">
              <TypeIcon name={name} /> {name}
            </span>
          ))}
          {(['Highest', 'High', 'Medium', 'Low', 'Lowest'] as const).map((name) => (
            <span key={name} className="flex items-center gap-1 text-sm">
              <PriorityIcon name={name} /> {name}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusLozenge name="To Do" category="todo" />
          <StatusLozenge name="In Progress" category="in_progress" />
          <StatusLozenge name="Done" category="done" />
          <Count>12</Count>
        </div>
        <div className="flex items-center gap-4">
          <Avatar name="Ann Example" />
          <Avatar name="Bob Stone" size="md" />
          <AvatarStack
            names={['Ann Example', 'Bob Stone', 'Cy Park', 'Di Lee', 'Ed Roe', 'Fay Wu']}
          />
        </div>
      </Section>

      <Section title="Feedback">
        <div className="grid gap-3 lg:grid-cols-2">
          <Alert tone="info" title="Sprint starts tomorrow">
            Issues added now go into Sprint 4.
          </Alert>
          <Alert tone="success" title="Settings saved">
            Changes apply to every project.
          </Alert>
          <Alert tone="warning" title="Over WIP limit">
            In Progress has 6 issues; the limit is 5.
          </Alert>
          <Alert tone="danger" title="Could not save">
            Check your connection and try again.
          </Alert>
        </div>
      </Section>

      <Section title="Navigation">
        <Breadcrumbs
          items={[
            { label: 'Demo Org', to: '/__design' },
            { label: 'Shop', to: '/__design' },
            { label: 'Board' },
          ]}
        />
        <Pagination page={pageNumber} pageSize={10} total={47} onPageChange={setPageNumber} />
      </Section>

      <Section title="Data display">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Projects" value={2} icon={<FolderKanban className="size-4" />} />
          <StatTile
            label="Open issues"
            value={8}
            tone="info"
            icon={<CircleDot className="size-4" />}
          />
          <StatTile
            label="Done"
            value={2}
            tone="success"
            icon={<CheckCircle2 className="size-4" />}
            note="of 10 issues"
          />
          <StatTile label="Members" value={3} tone="neutral" icon={<Users className="size-4" />} />
        </div>
        <div className="overflow-x-auto rounded-lg border border-line bg-surface shadow-sm">
          <table className="w-full text-sm">
            <caption className="sr-only">Example table</caption>
            <thead className="border-b border-line bg-surface-2/60 text-left text-xs text-fg-subtle">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">
                  Key
                </th>
                <th scope="col" className="px-4 py-2 font-semibold">
                  Summary
                </th>
                <th scope="col" className="px-4 py-2 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-2 font-semibold">
                  Assignee
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[
                ['SHOP-1', 'Fix checkout total rounding', 'in_progress', 'Ann Example'],
                ['SHOP-2', 'Product image lazy-load', 'todo', 'Bob Stone'],
              ].map(([key, summary, category, who]) => (
                <tr key={key} className="hover:bg-surface-hover">
                  <td className="px-4 py-2 font-mono text-xs text-link">{key}</td>
                  <td className="px-4 py-2">{summary}</td>
                  <td className="px-4 py-2">
                    <StatusLozenge
                      name={category === 'todo' ? 'To Do' : 'In Progress'}
                      category={category as 'todo' | 'in_progress'}
                    />
                  </td>
                  <td className="px-4 py-2">
                    <span className="flex items-center gap-2">
                      <Avatar name={who ?? ''} /> {who}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="space-y-2 p-4">
            <h3 className="text-base font-semibold">Card</h3>
            <p className="text-sm text-fg-muted">White surface, hairline border, 12 px radius.</p>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </Card>
          <EmptyState
            icon={<FolderKanban className="size-5" />}
            title="No issues yet"
            description="Create the first issue to start planning this sprint."
            action={{ label: 'Create issue', onClick: () => undefined }}
          />
        </div>
      </Section>

      <Section title="Global UX standards (M1)">
        <p className="max-w-prose text-sm text-fg-muted">
          Presentational demos for the ten application-wide UX standards. Feature pages are not
          migrated in M1.
        </p>
        <div className="grid gap-8">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">1. Empty state</h3>
            <UxEmptyState
              title="No issues yet"
              description="Create the first issue to start planning this sprint."
              reason="no_data"
              action={{ label: 'Create issue', onClick: () => undefined }}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">2. Loading state</h3>
            <LoadingState label="Loading issues" />
            <ProjectGridSkeleton />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">3. Error state</h3>
            <div className="grid gap-4 lg:grid-cols-2">
              <UxErrorState error={networkError(new TypeError('Failed to fetch'))} />
              <UxErrorState
                error={
                  new ApiError({
                    status: 503,
                    code: 'service_unavailable',
                    title: 'Unavailable',
                    requestId: 'req-design-demo',
                  })
                }
                onRetry={() => undefined}
              />
            </div>
            <ErrorState
              error={new ApiError({ status: 500, code: 'internal', title: 'Error' })}
              onRetry={() => undefined}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">4. Offline notice</h3>
            <UxOfflineNotice offline variant="banner" />
            <UxOfflineNotice offline={false} variant="inline" />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">5. Slow connection hint</h3>
            <UxSlowHint visible stage="Still loading issues…" />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">6. No search results</h3>
            <UxSearchEmpty
              query="acme-mobile"
              scope="issues"
              filtersActive
              onClearFilters={() => undefined}
              onClearQuery={() => undefined}
              suggestion={{ label: 'acme-mobile-app', onApply: () => undefined }}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">7. Permission denied</h3>
            <UxPermissionDenied {...toUxPermissionDeniedProps('org-audit', { orgSlug: 'demo' })} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">8. Session expired</h3>
            <UxErrorState
              error={
                new ApiError({
                  status: 401,
                  code: 'unauthenticated',
                  title: 'Authentication required',
                })
              }
              context={{ hadEstablishedSession: true }}
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">9. Form validation</h3>
            <div className="max-w-md">
              <Field label="Email" error="Enter a valid email address.">
                {(props) => <Input defaultValue="not-an-email" {...props} />}
              </Field>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg-muted">10. Success state</h3>
            <Button
              variant="primary"
              onClick={() => {
                toast({
                  title: 'Issue created',
                  description: 'PROJ-42 is ready on the backlog.',
                  variant: 'success',
                });
              }}
            >
              Show success toast
            </Button>
          </div>
        </div>
      </Section>

      <Section title="Overlays">
        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button>Open dialog</Button>
            </DialogTrigger>
            <DialogContent title="Create issue" description="Fill in the details below.">
              <Field label="Summary" required>
                {(props) => <Input required {...props} />}
              </Field>
              <DialogFooter>
                <DialogClose asChild>
                  <Button>Cancel</Button>
                </DialogClose>
                <Button variant="primary">Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>Menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Issue</DropdownMenuLabel>
              <DropdownMenuItem>Edit</DropdownMenuItem>
              <DropdownMenuItem>Move to…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Popover>
            <PopoverTrigger asChild>
              <Button>Popover</Button>
            </PopoverTrigger>
            <PopoverContent>You are all caught up.</PopoverContent>
          </Popover>
          <Button
            onClick={() => {
              toast({
                title: 'Saved',
                description: 'Your changes were saved.',
                variant: 'success',
              });
            }}
          >
            Success toast
          </Button>
          <Button
            onClick={() => {
              toast({
                title: 'Could not save',
                description: 'Reload and try again.',
                variant: 'error',
              });
            }}
          >
            Error toast
          </Button>
        </div>
        <Tabs defaultValue="all">
          <TabsList aria-label="Activity filter">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="all" className="py-3 text-fg-muted">
            Everything that happened on this issue.
          </TabsContent>
          <TabsContent value="comments" className="py-3 text-fg-muted">
            Comments only.
          </TabsContent>
          <TabsContent value="history" className="py-3 text-fg-muted">
            Field changes only.
          </TabsContent>
        </Tabs>
      </Section>
    </div>
  );
}
