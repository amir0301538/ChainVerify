import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthError, login } from '../../store/authSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import { Button, ErrorState, FormField } from '../../components/ui';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

type Form = z.infer<typeof schema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((s) => s.auth);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/app';
  const form = useForm<Form>({ resolver: zodResolver(schema) });

  if (auth.status === 'authenticated') return <Navigate to="/app" replace />;

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1
        className="font-semibold text-[var(--cv-navy)]"
        style={{ fontSize: 'var(--cv-text-title)' }}
      >
        Login
      </h1>
      <form
        className="cv-card mt-6 space-y-4 p-4 sm:p-6"
        onSubmit={form.handleSubmit(async (values) => {
          dispatch(clearAuthError());
          const result = await dispatch(login(values));
          if (login.fulfilled.match(result)) navigate(from);
        })}
      >
        <FormField label="Email" error={form.formState.errors.email?.message}>
          <input className="cv-input" type="email" {...form.register('email')} />
        </FormField>
        <FormField label="Password" error={form.formState.errors.password?.message}>
          <input className="cv-input" type="password" {...form.register('password')} />
        </FormField>
        {auth.error ? <ErrorState message={auth.error} /> : null}
        <Button type="submit" disabled={auth.status === 'loading'} className="w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        No account? <Link className="text-[var(--cv-blue)]" to="/register">Register</Link>
      </p>
    </div>
  );
}
