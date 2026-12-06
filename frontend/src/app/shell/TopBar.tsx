import { ChevronDown, CircleHelp, LayoutGrid, Menu, Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';

import { Button, IconButton } from '../../components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/Overlay';
import { useSession, useSignupOffered } from '../../features/auth/api';
import { OrgNotificationBell } from '../../features/notifications/NotificationBell';

import { useShortcuts } from '../shortcuts/ShortcutsProvider';

import { GlobalSearchBar } from './GlobalSearchBar';
import { OrgMenu } from './OrgMenu';
import { ProfileMenu } from './ProfileMenu';
import { ProjectSwitcher } from './ProjectSwitcher';
import { useShell } from './ShellContext';
import { ThemeToggle } from './ThemeToggle';
import { useProjectContext } from './useProjectContext';
import { useShowGlobalSidebar } from './useOrgShell';

function GuestNav() {
  const { pathname } = useLocation();
  const signupOffered = useSignupOffered();
  return (
    <div className="flex items-center gap-4 text-sm">
      {pathname === '/login' ? (
        <span className="font-medium text-accent">Sign in</span>
      ) : (
        <Link to="/login" className="font-medium text-fg-muted no-underline hover:text-accent">
          Sign in
        </Link>
      )}
      {signupOffered ? (
        <Button variant="primary" size="sm" className="px-4" asChild>
          <Link to="/signup">Sign up</Link>
        </Button>
      ) : null}
    </div>
  );
}

function SignedInActions({ boardShell }: { boardShell: boolean }) {
  const ctx = useProjectContext();
  const { openCreateIssue, openHelp } = useShortcuts();

  return (
    <div className="ml-auto flex min-w-0 shrink items-center gap-1">
      {ctx?.projectKey ? (
        boardShell ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="primary"
                size="sm"
                className="board-btn-primary hidden gap-1 px-3 sm:inline-flex"
              >
                <Plus className="size-4" aria-hidden="true" />
                Create
                <ChevronDown className="size-4 opacity-80" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  openCreateIssue();
                }}
              >
                Create issue
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            className="hidden sm:inline-flex"
            onClick={openCreateIssue}
          >
            <Plus className="size-4" aria-hidden="true" />
            Create
          </Button>
        )
      ) : null}
      {ctx?.org ? (
        boardShell ? (
          <span className="hidden sm:contents">
            <OrgNotificationBell />
          </span>
        ) : (
          <OrgNotificationBell />
        )
      ) : null}
      <IconButton
        label="Keyboard shortcuts"
        size="sm"
        className="hidden sm:inline-flex"
        title="Keyboard shortcuts (?)"
        onClick={openHelp}
      >
        <CircleHelp className="size-4" aria-hidden="true" />
      </IconButton>
      <ThemeToggle />
      <ProfileMenu />
    </div>
  );
}

export function TopBar({
  orgDashboardHome = false,
  boardShell = false,
}: {
  orgDashboardHome?: boolean;
  boardShell?: boolean;
}) {
  const session = useSession();
  const { setMobileNavOpen } = useShell();
  const showGlobalNav = useShowGlobalSidebar();
  const ctx = useProjectContext();
  const signedIn = Boolean(session.data);
  const showGlobalSearch = signedIn && Boolean(ctx?.org) && (!ctx?.projectKey || boardShell);

  return (
    <header
      className={
        orgDashboardHome
          ? 'sticky top-0 z-40 org-dash-topbar max-w-full overflow-x-hidden border-b border-[var(--org-dash-border)] bg-[var(--org-dash-surface)]'
          : boardShell
            ? 'sticky top-0 z-40 board-topbar max-w-full overflow-x-clip border-b'
            : 'sticky top-0 z-40 max-w-full overflow-x-hidden border-b border-line bg-surface'
      }
    >
      <nav
        aria-label="Primary"
        className={
          boardShell
            ? 'board-topbar-nav flex h-14 min-w-0 max-w-full items-center gap-1 px-3 sm:gap-2 sm:px-5 lg:gap-3 lg:px-6'
            : 'flex h-14 min-w-0 max-w-full items-center gap-2 overflow-x-hidden px-3 sm:px-5 lg:gap-3 lg:px-6'
        }
      >
        {showGlobalNav ? (
          <IconButton
            label="Open navigation"
            size="sm"
            className="lg:hidden"
            onClick={() => {
              setMobileNavOpen(true);
            }}
          >
            <Menu className="size-4" aria-hidden="true" />
          </IconButton>
        ) : null}
        <Link
          to="/"
          className={
            boardShell
              ? 'flex min-w-0 shrink items-center gap-2 text-lg font-medium tracking-tight text-fg no-underline hover:text-accent'
              : orgDashboardHome
                ? 'flex min-w-0 shrink items-center gap-2 text-lg font-medium tracking-tight text-fg no-underline hover:text-accent'
                : 'flex shrink-0 items-center gap-2 text-lg font-medium tracking-tight text-fg no-underline hover:text-accent'
          }
        >
          <span
            className={
              orgDashboardHome
                ? 'flex size-8 items-center justify-center rounded-md bg-logo text-accent-fg'
                : boardShell
                  ? 'board-logo flex size-8 shrink-0 items-center justify-center rounded-md'
                  : 'flex size-8 items-center justify-center rounded-md bg-logo text-accent-fg'
            }
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
          </span>
          {boardShell || orgDashboardHome ? (
            <span className="sr-only sm:not-sr-only">Jira Project</span>
          ) : (
            'Jira Project'
          )}
        </Link>
        {signedIn ? (
          boardShell ? (
            <div className="board-topbar-context flex min-w-0 shrink items-center">
              <OrgMenu />
              <ProjectSwitcher />
            </div>
          ) : (
            <div className="flex min-w-0 shrink items-center">
              <OrgMenu />
              <ProjectSwitcher />
            </div>
          )
        ) : null}
        {showGlobalSearch ? (
          <GlobalSearchBar
            className={
              boardShell
                ? 'board-topbar-search min-w-0 max-w-xl flex-1 max-sm:mx-0 sm:mx-2 lg:max-w-2xl'
                : 'mx-2 min-w-0 max-w-xl flex-1 lg:max-w-2xl'
            }
            orgDashboard={orgDashboardHome}
            boardChrome={boardShell}
          />
        ) : (
          <div className="flex-1" />
        )}
        {signedIn ? <SignedInActions boardShell={boardShell} /> : <GuestNav />}
      </nav>
    </header>
  );
}
