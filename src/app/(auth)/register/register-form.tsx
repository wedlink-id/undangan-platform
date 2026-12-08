'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { registerAction, type AuthFormState } from '@/app/(auth)/actions';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

const initialState: AuthFormState = { status: 'idle' };

export function RegisterForm({ next }: { next?: string }) {
  const [state, formAction, isPending] = useActionState(registerAction, initialState);

  return (
    <Card className="space-y-4">
      <form action={formAction} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next ?? ''} />
        <Field label="Nama lengkap" htmlFor="fullName" error={state.fieldErrors?.fullName}>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            placeholder="Nama Anda"
            aria-invalid={Boolean(state.fieldErrors?.fullName)}
            required
          />
        </Field>

        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            aria-invalid={Boolean(state.fieldErrors?.email)}
            required
          />
        </Field>

        <Field
          label="Kata sandi"
          htmlFor="password"
          hint="Minimal 8 karakter."
          error={state.fieldErrors?.password}
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(state.fieldErrors?.password)}
            required
          />
        </Field>

        <Field
          label="Ulangi kata sandi"
          htmlFor="confirmPassword"
          error={state.fieldErrors?.confirmPassword}
        >
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
            required
          />
        </Field>

        {state.status === 'error' && state.message ? <Alert>{state.message}</Alert> : null}

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? 'Mendaftar…' : 'Daftar'}
        </Button>
      </form>

      <p className="text-muted text-center text-sm">
        Sudah punya akun?{' '}
        <Link
          href="/login"
          className="text-primary font-semibold underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </Card>
  );
}
