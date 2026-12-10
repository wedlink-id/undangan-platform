'use client';

import Script from 'next/script';
import { TURNSTILE_SCRIPT } from '@/lib/captcha/turnstile';

/**
 * Widget Turnstile (Fase 25B lanjutan). Hanya dirender bila site key tersedia;
 * tanpa kunci, form tetap aman lewat honeypot + rate limit di server.
 *
 * Token dikirim otomatis oleh Cloudflare sebagai field `cf-turnstile-response`,
 * jadi tidak perlu state React.
 */
export function TurnstileWidget({ siteKey }: { siteKey: string | null }) {
  if (!siteKey) return null;

  return (
    <>
      <Script src={TURNSTILE_SCRIPT} strategy="afterInteractive" async defer />
      <div
        className="cf-turnstile"
        data-sitekey={siteKey}
        data-theme="light"
        data-testid="turnstile-widget"
      />
    </>
  );
}
