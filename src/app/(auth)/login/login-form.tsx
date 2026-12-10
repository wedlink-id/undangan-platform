'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { loginAction, type AuthFormState } from '@/app/(auth)/actions';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

const initialState: AuthFormState = { status: 'idle' };

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <Card className="space-y-4">
      <form action={formAction} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next ?? ''} />

        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            aria-invalid={Boolean(state.fieldErrors?.email)}
            aria-describedby={state.fieldErrors?.email ? 'email-error' : undefined}
            required
          />
        </Field>

        <Field label="Kata sandi" htmlFor="password" error={state.fieldErrors?.password}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Minimal 8 karakter"
            aria-invalid={Boolean(state.fieldErrors?.password)}
            aria-describedby={state.fieldErrors?.password ? 'password-error' : undefined}
            required
          />
        </Field>

        {state.status === 'error' && state.message ? <Alert>{state.message}</Alert> : null}

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? 'Memproses…' : 'Masuk'}
        </Button>
      </form>

      <p className="text-muted text-center text-sm">
        <Link
          href="/lupa-kata-sandi"
          className="text-primary font-semibold underline-offset-4 hover:underline"
        >
          Lupa kata sandi?
        </Link>
      </p>

      <p className="text-muted text-center text-sm">
        Belum punya akun?{' '}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}
          className="text-primary font-semibold underline-offset-4 hover:underline"
        >
          Daftar
        </Link>
      </p>
    </Card>
  );
}
