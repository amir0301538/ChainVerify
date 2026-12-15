import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { clearAuthError, register as registerUser } from '../../store/authSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import { Button, ErrorState, FormField } from '../../components/ui';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  requestedRole: z.enum(['MANUFACTURER', 'DISTRIBUTOR', 'RETAILER']),
});

type Form = z.infer<typeof schema>;

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((s) => s.auth);
  const navigate = useNavigate();
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { requestedRole: 'MANUFACTURER' },
  });

  if (auth.status === 'authenticated') return <Navigate to="/app" replace />;

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1
        className="font-semibold text-[var(--cv-navy)]"
        style={{ fontSize: 'var(--cv-text-title)' }}
      >
        Register
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        ADMIN cannot be selected. New accounts start as pending approval.
      </p>
      <form
        className="cv-card mt-6 space-y-4 p-4 sm:p-6"
        onSubmit={form.handleSubmit(async (values) => {
          dispatch(clearAuthError());
          const result = await dispatch(registerUser(values));
          if (registerUser.fulfilled.match(result)) navigate('/app');
        })}
      >
        <FormField label="Name" error={form.formState.errors.name?.message}>
          <input className="cv-input" {...form.register('name')} />
        </FormField>
        <FormField label="Email" error={form.formState.errors.email?.message}>
          <input className="cv-input" type="email" {...form.register('email')} />
        </FormField>
        <FormField label="Password" error={form.formState.errors.password?.message}>
          <input className="cv-input" type="password" {...form.register('password')} />
        </FormField>
        <FormField label="Requested role" error={form.formState.errors.requestedRole?.message}>
          <select className="cv-input" {...form.register('requestedRole')}>
            <option value="MANUFACTURER">Manufacturer</option>
            <option value="DISTRIBUTOR">Distributor</option>
            <option value="RETAILER">Retailer</option>
          </select>
        </FormField>
        {auth.error ? <ErrorState message={auth.error} /> : null}
        <Button type="submit" className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        Already registered? <Link className="text-[var(--cv-blue)]" to="/login">Login</Link>
      </p>
    </div>
  );
}
