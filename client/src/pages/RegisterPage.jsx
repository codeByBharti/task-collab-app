import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Button, ErrorMessage, Input, Spinner } from '../components/common';
import AuthBackground from '../components/layout/AuthBackground';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage, getFieldErrors } from '../utils/error';
import { getPasswordChecks, validateRegisterForm } from '../utils/validators';

export default function RegisterPage() {
  const { register, isAuthenticated, loading: authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) {
    return <Spinner fullScreen size="lg" label="Loading..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const passwordChecks = getPasswordChecks(form.password);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateRegisterForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success(`Account created! Welcome, ${user.name}.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message = getErrorMessage(err, 'Unable to create your account.');
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthBackground>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-lg font-bold text-white ring-1 ring-white/25 backdrop-blur-sm shadow-lg">
          TC
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-blue-100/85">
          New accounts start as a Team Member. Admins can update roles later.
        </p>
      </div>

      <div className="rounded-2xl border border-white/20 bg-white p-6 shadow-2xl shadow-slate-950/30 transition-colors sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && <ErrorMessage message={formError} />}

            <Input
              label="Full name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              leftIcon={User}
              value={form.name}
              onChange={handleChange('name')}
              error={errors.name}
              required
            />

            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="alex@company.com"
              leftIcon={Mail}
              value={form.email}
              onChange={handleChange('email')}
              error={errors.email}
              required
            />

            <div>
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Create a strong password"
                leftIcon={Lock}
                value={form.password}
                onChange={handleChange('password')}
                error={errors.password}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              {form.password && (
                <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {passwordChecks.map((check) => (
                    <li
                      key={check.id}
                      className={`flex items-center gap-1.5 text-xs ${
                        check.met ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      <Check
                        className={`h-3.5 w-3.5 shrink-0 ${
                          check.met ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                      />
                      <span>{check.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Input
              label="Confirm password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              leftIcon={Lock}
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              error={errors.confirmPassword}
              required
            />

            <Button type="submit" fullWidth size="lg" loading={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Sign in
            </Link>
          </p>
        </div>
    </AuthBackground>
  );
}
