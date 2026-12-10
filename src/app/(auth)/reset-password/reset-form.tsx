'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { updatePasswordAction, type AuthFormState } from '@/app/(auth)/actions';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

const initialState: AuthFormState = { status: 'idle' };

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(updatePasswordAction, initialState);

  return (
    <Card className="space-y-4">
      <form action={formAction} className="space-y-4" noValidate>
        <Field label="Kata sandi baru" htmlFor="password" error={state.fieldErrors?.password}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            aria-invalid={Boolean(state.fieldErrors?.password)}
            required
          />
        </Field>

        <Field
          label="Ulangi kata sandi baru"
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

        {state.status === 'success' && state.message ? (
          <Alert tone="success">{state.message}</Alert>
        ) : null}
        {state.status === 'error' && state.message ? <Alert>{state.message}</Alert> : null}

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? 'Menyimpan…' : 'Simpan kata sandi'}
        </Button>
      </form>

      {state.status === 'success' ? (
        <p className="text-muted text-center text-sm">
          <Link
            href="/login"
            className="text-primary font-semibold underline-offset-4 hover:underline"
          >
            Masuk dengan kata sandi baru
          </Link>
        </p>
      ) : null}
    </Card>
  );
}
