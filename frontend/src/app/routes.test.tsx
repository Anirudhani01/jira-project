import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';

import { createQueryClient } from '../lib/queryClient';
import { ApiError } from '../lib/api/errors';
import { json, mockApi, problem, SIGNED_IN } from '../test/api';

import { AppShell } from './AppShell';
import { AppProviders } from './providers';
import { RouteErrorBoundary } from './RouteErrorBoundary';
import { routes } from './routes';

function renderAtWithRouter(path: string, routeObjects: RouteObject[] = routes) {
  const router = createMemoryRouter(routeObjects, { initialEntries: [path] });
  const view = render(
    <AppProviders client={createQueryClient()}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { router, ...view };
}

function renderAt(path: string, routeObjects: RouteObject[] = routes) {
  const router = createMemoryRouter(routeObjects, { initialEntries: [path] });
  return render(
    <AppProviders client={createQueryClient()}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe('application routes', () => {
  it('renders the shell at / and sends a signed-out visitor to sign-in', async () => {
    mockApi({ 'GET /auth/session': () => problem(401, 'unauthenticated') });
    renderAt('/');
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to your workspace' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/later milestones/)).toBeNull();
  });

  it('still sends a signed-in user from / to their organization', async () => {
    mockApi({
      'GET /auth/session': () =>
        json({ ...SIGNED_IN, orgs: [{ slug: 'acme', name: 'Acme', role: 'owner' }] }),
    });
    const { router } = renderAtWithRouter('/');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/o/acme');
    });
  });

  it('renders the not-found page for unknown routes inside the shell', () => {
    renderAt('/definitely/not/a/page');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });

  it('renders a safe error boundary without leaking error details', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function Broken(): never {
      throw new ApiError({
        status: 500,
        code: 'internal_error',
        title: 'Internal server error',
        detail: 'secret internals',
        requestId: 'req-789',
      });
    }
    renderAt('/', [
      {
        path: '/',
        element: <AppShell />,
        errorElement: <RouteErrorBoundary />,
        children: [{ index: true, element: <Broken /> }],
      },
    ]);
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByText('req-789')).toBeInTheDocument();
    expect(screen.queryByText(/secret internals/)).not.toBeInTheDocument();
  });
});
