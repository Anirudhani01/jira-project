import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { apiFetch, setCsrfToken } from '../../lib/api/client';
import { json, mockApi, problem, renderApp, SIGNED_IN } from '../../test/api';

import { SIGNUP_ACCEPTED_MESSAGE } from './pages/SignupPage';
import { safeNext } from './safeNext';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('safeNext', () => {
  it.each([
    ['/account', '/account'],
    ['/account?tab=1#x', '/account?tab=1#x'],
    [null, '/'],
    ['', '/'],
    ['https://evil.test/x', '/'],
    ['//evil.test/x', '/'],
    ['/\\evil.test', '/'],
    ['javascript:alert(1)', '/'],
    ['/\t/evil.test', '/'],
    ['/\n/evil.test', '/'],
    ['/%2F%2Fevil.test', '/%2F%2Fevil.test'],
  ])('%s -> %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

describe('CSRF header', () => {
  it('is sent on unsafe requests only, once known', async () => {
    const calls = mockApi({
      'GET /x': () => json({}),
      'POST /x': () => json({}),
    });
    setCsrfToken('tok');
    await apiFetch('/x');
    await apiFetch('/x', { method: 'POST', json: {} });
    expect(calls[0]?.headers.get('x-csrf-token')).toBeNull();
    expect(calls[1]?.headers.get('x-csrf-token')).toBe('tok');
    setCsrfToken(null);
  });
});

describe('RequireAuth', () => {
  it('redirects signed-out users to login with a next path', async () => {
    mockApi({ 'GET /auth/session': () => problem(401, 'unauthenticated') });
    const { router } = renderApp('/account?tab=sessions');
    await screen.findByRole('heading', { name: 'Welcome back' });
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent('/account?tab=sessions')}`,
    );
  });

  it('includes hash in next when redirecting to login', async () => {
    mockApi({ 'GET /auth/session': () => problem(401, 'unauthenticated') });
    const { router } = renderApp('/account#sessions');
    await screen.findByRole('heading', { name: 'Welcome back' });
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/account#sessions')}`);
  });

  it('uses safeNext for redirect targets (same helper as RequireAuth)', () => {
    expect(safeNext('//evil.test/phish')).toBe('/');
    expect(safeNext('/account?tab=sessions#pane')).toBe('/account?tab=sessions#pane');
  });
});

describe('LoginPage', () => {
  it('signs in and returns to the requested page', async () => {
    let signedIn = false;
    const calls = mockApi({
      'GET /auth/session': () => (signedIn ? json(SIGNED_IN) : problem(401, 'unauthenticated')),
      'POST /auth/login': () => {
        signedIn = true;
        return new Response(null, { status: 204 });
      },
      'GET /me/sessions': () => json({ items: [] }),
    });
    const { router } = renderApp('/login?next=%2Faccount');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'Velvet-Harbor-Lantern-93');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/account');
    });
    const login = calls.find((c) => c.method === 'POST' && c.path === '/auth/login');
    expect(login?.body).toEqual({ email: 'ann@example.com', password: 'Velvet-Harbor-Lantern-93' }); // gitleaks:allow (synthetic test password)
  });

  it('shows a generic error for bad credentials', async () => {
    mockApi({
      'GET /auth/session': () => problem(401, 'unauthenticated'),
      'POST /auth/login': () => problem(401, 'invalid_credentials'),
    });
    renderApp('/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password-123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });

  it('explains rate limiting', async () => {
    mockApi({
      'GET /auth/session': () => problem(401, 'unauthenticated'),
      'POST /auth/login': () => problem(429, 'rate_limited'),
    });
    renderApp('/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password-123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts');
  });
});

describe('SignupPage', () => {
  it('shows the same neutral confirmation for every accepted signup', async () => {
    mockApi({
      'GET /auth/session': () => problem(401, 'unauthenticated'),
      'POST /auth/signup': () => json({ status: 'accepted' }, 202),
    });
    renderApp('/signup');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Name'), 'Ann');
    await user.type(screen.getByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'Velvet-Harbor-Lantern-93');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('status')).toHaveTextContent(SIGNUP_ACCEPTED_MESSAGE);
  });

  it('maps server password rejections onto the field', async () => {
    mockApi({
      'GET /auth/session': () => problem(401, 'unauthenticated'),
      'POST /auth/signup': () =>
        problem(422, 'password_rejected', {
          errors: [{ field: 'body.password', message: 'This password has appeared in a breach.' }],
        }),
    });
    renderApp('/signup');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Name'), 'Ann');
    await user.type(screen.getByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password-123456');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('This password has appeared in a breach.')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('focuses the first client validation error on submit', async () => {
    mockApi({ 'GET /auth/session': () => problem(401, 'unauthenticated') });
    renderApp('/signup');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter your name.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveFocus();
  });

  it('validates the minimum password length before calling the API', async () => {
    const calls = mockApi({ 'GET /auth/session': () => problem(401, 'unauthenticated') });
    renderApp('/signup');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Name'), 'Ann');
    await user.type(screen.getByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least 12 characters.')).toBeInTheDocument();
    expect(calls.some((c) => c.path === '/auth/signup')).toBe(false);
  });
});

describe('sign-up visibility and the demo hint (GET /auth/config)', () => {
  const signedOut = { 'GET /auth/session': () => problem(401, 'unauthenticated') };
  const config = (signup_enabled: boolean, demo_hint: string | null = null) => ({
    ...signedOut,
    'GET /auth/config': () => json({ signup_enabled, demo_hint }),
  });
  const banner = () => screen.getByRole('banner');

  it('offers sign-up on the login page and in the top bar when it is open', async () => {
    mockApi(config(true));
    renderApp('/login');
    expect(await screen.findByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/signup',
    );
    expect(screen.getByText(/New to Jira Project\?/)).toBeInTheDocument();
    expect(within(banner()).getByRole('link', { name: 'Sign up' })).toBeInTheDocument();
  });

  it('leaves no path to sign-up when it is closed', async () => {
    const calls = mockApi(config(false));
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Welcome back' });
    await waitFor(() => {
      expect(calls.some((c) => c.path === '/auth/config')).toBe(true);
    });
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: 'Create an account' })).toBeNull();
    });
    expect(screen.queryByText(/New to Jira Project\?/)).toBeNull();
    expect(within(banner()).queryByRole('link', { name: 'Sign up' })).toBeNull();
    expect(within(banner()).getByText('Sign in')).toBeInTheDocument();
    expect(
      screen.queryAllByRole('link').filter((l) => l.getAttribute('href') === '/signup'),
    ).toEqual([]);
  });

  it('keeps offering sign-up if the config cannot be loaded (the server still decides)', async () => {
    mockApi({ ...signedOut, 'GET /auth/config': () => problem(500, 'internal_error') });
    renderApp('/login');
    expect(await screen.findByRole('link', { name: 'Create an account' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the demo hint only when one is configured', async () => {
    mockApi(config(false, 'Demo: demo@example.com / Demo-Password-2026'));
    renderApp('/login');
    expect(
      await screen.findByText('Demo: demo@example.com / Demo-Password-2026'),
    ).toBeInTheDocument();
  });

  it('shows no demo hint by default', async () => {
    const calls = mockApi(config(true));
    renderApp('/login');
    await screen.findByRole('link', { name: 'Create an account' });
    expect(calls.some((c) => c.path === '/auth/config')).toBe(true);
    expect(screen.queryByText(/demo/i)).toBeNull();
  });

  it('explains that sign-up is closed instead of showing the form', async () => {
    const calls = mockApi(config(false));
    renderApp('/signup');
    expect(await screen.findByRole('heading', { name: 'Sign-up is closed' })).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(screen.queryByLabelText('Name')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Create account' })).toBeNull();
    expect(calls.some((c) => c.path === '/auth/signup')).toBe(false);
  });

  it('shows the unchanged sign-up form when sign-up is open', async () => {
    mockApi({ ...config(true), 'POST /auth/signup': () => json({ status: 'accepted' }, 202) });
    renderApp('/signup');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Name'), 'Ann');
    await user.type(screen.getByLabelText('Email'), 'ann@example.com');
    await user.type(screen.getByLabelText('Password'), 'Velvet-Harbor-Lantern-93');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('status')).toHaveTextContent(SIGNUP_ACCEPTED_MESSAGE);
  });
});
