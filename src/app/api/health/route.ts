import { NextResponse } from 'next/server';
import { env, isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

/**
 * Health check (Fase 14) untuk uptime monitor: memastikan aplikasi hidup dan
 * memberi tahu lapisan data mana yang dipakai. Tidak membocorkan rahasia.
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      status: 'ok',
      app: 'undangan-digital',
      time: new Date().toISOString(),
      dataLayer: isSupabaseConfigured ? 'supabase' : 'mock',
      email: env.RESEND_API_KEY ? 'resend' : 'outbox',
      monitoring: env.SENTRY_DSN ? 'sentry' : 'off',
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
