'use client';

import { useActionState } from 'react';
import { requestPasswordResetAction, type AuthFormState } from '@/app/(auth)/actions';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

const initialState: AuthFormState = { status: 'idle' };

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(requestPasswordResetAction, initialState);

  return (
    <Card className="space-y-4">
      <form action={formAction} className="space-y-4" noValidate>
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

        {state.status === 'success' && state.message ? (
          <Alert tone="success">{state.message}</Alert>
        ) : null}
        {state.status === 'error' && state.message ? <Alert>{state.message}</Alert> : null}

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? 'Mengirim…' : 'Kirim tautan'}
        </Button>
      </form>
    </Card>
  );
}
