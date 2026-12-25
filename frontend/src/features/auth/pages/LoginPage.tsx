import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowRight, KeyRound } from '../../../components/icons';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';

import { Button } from '../../../components/ui/Button';
import { FormError, TextField } from '../../../components/ui/Form';
import { ApiError } from '../../../lib/api/errors';
import { describeError } from '../../../lib/forms';
import { applyServerErrorsWithFocus } from '../../../lib/ux/formFocus';
import { AuthLayout } from '../AuthLayout';
import { authFieldClass, authSubmitClass } from '../authUi';
import { useLogin, usePublicConfig, useSession, useSignupOffered } from '../api';
import { safeNext } from '../safeNext';

const schema = z.object({
  email: z.email('Enter a valid email address.').max(254),
  password: z.string().min(1, 'Enter your password.').max(128),
});
type Values = z.infer<typeof schema>;

const FIELD_ORDER = ['email', 'password'] as const;

export function LoginPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const session = useSession();
  const login = useLogin();
  const signupOffered = useSignupOffered();
  const demoHint = usePublicConfig().data?.demo_hint;
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { errors } = form.formState;

  if (session.data) return <Navigate to={next} replace />;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values);
      await navigate(next, { replace: true });
    } catch (error) {
      applyServerErrorsWithFocus(
        error,
        FIELD_ORDER,
        FIELD_ORDER,
        form.setError,
        form.control,
        form.setFocus,
      );
    }
  });

  const failure =
    login.error instanceof ApiError && login.error.status === 401
      ? 'Email or password is incorrect.'
      : login.error && !(login.error instanceof ApiError && login.error.status === 422)
        ? describeError(login.error)
        : null;

  return (
    <AuthLayout>
      <section
        aria-labelledby="login-title"
        className="mx-auto w-full max-w-[400px] space-y-8 py-4 lg:py-0"
      >
        <div className="space-y-2">
          <h1
            id="login-title"
            className="text-[1.75rem] font-semibold leading-tight tracking-[-0.025em] text-fg"
          >
            Welcome back
          </h1>
          <p className="text-[0.9375rem] leading-relaxed text-fg-muted">
            Sign in to pick up where your team left off.
          </p>
          {demoHint ? (
            <p className="!mt-4 flex items-start gap-2.5 rounded-lg border border-dashed border-line bg-surface-2 px-3 py-2.5 text-sm text-fg-muted">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{demoHint}</span>
            </p>
          ) : null}
        </div>
        <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-5">
          <FormError>{failure}</FormError>
          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            className={authFieldClass}
            error={errors.email?.message}
            {...form.register('email')}
          />
          <div className="relative">
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className={authFieldClass}
              error={errors.password?.message}
              {...form.register('password')}
            />
            <Link
              to="/forgot-password"
              className="absolute right-0 top-0 text-sm font-medium text-accent hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Button
            type="submit"
            variant="primary"
            disabled={login.isPending}
            aria-busy={login.isPending}
            className={`group ${authSubmitClass}`}
          >
            Sign in
            <ArrowRight
              className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Button>
        </form>
        {signupOffered ? (
          <p className="border-t border-line pt-6 text-center text-sm text-fg-muted">
            New to Jira Project?{' '}
            <Link to="/signup" className="font-medium text-accent hover:underline">
              Create an account
            </Link>
          </p>
        ) : null}
      </section>
    </AuthLayout>
  );
}
