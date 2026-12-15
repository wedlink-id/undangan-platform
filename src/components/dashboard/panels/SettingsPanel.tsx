import { notFound } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { FeatureLinkCard } from '@/components/dashboard/panels/FeatureCard';
import { VersionHistory } from '@/components/editor/settings/VersionHistory';
import { MusicPicker } from '@/components/editor/appearance/MusicPicker';
import { SettingsForms } from '@/components/editor/settings/SettingsForms';
import { LanguageForm } from '@/components/dashboard/panels/LanguageForm';
import { planLabelOf } from '@/lib/dashboard/menu';
import { env } from '@/lib/env';
import { getUserRepositories } from '@/lib/repositories/server';
import type { InvitationDTO } from '@/types/dto';

function timezoneOf(value: string): 'WIB' | 'WITA' | 'WIT' {
  return value === 'WITA' || value === 'WIT' ? value : 'WIB';
}

/** Panel Pengaturan (docs/15 §5) untuk `?menu=settings&form=musik|bahasa|lainnya`. */
export async function SettingsPanel({
  invitation,
  formKey,
}: {
  invitation: InvitationDTO;
  formKey: string;
}) {
  const plan = await (await getUserRepositories()).plans.get(invitation.plan);
  if (!plan) notFound();
  const planLabel = planLabelOf(invitation.plan);

  if (formKey === 'musik') {
    return (
      <section className="space-y-3">
        <header>
          <h1 className="font-display text-2xl">Latar musik</h1>
          <p className="text-muted text-sm">
            Lagu yang diputar saat tamu membuka undangan. Bisa juga tanpa musik.
          </p>
        </header>
        <div className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
          <MusicPicker
            invitationId={invitation.id}
            plan={invitation.plan}
            initialMusic={invitation.music}
          />
        </div>
        <p className="text-muted rounded-xl bg-amber-50 px-3 py-2 text-[0.68rem] leading-relaxed text-amber-900">
          <strong>Catatan hak cipta.</strong> Pustaka di atas hanya berisi musik berlisensi. Bila
          mengunggah lagu sendiri, Anda menyatakan memiliki hak atau izin memakainya, dan
          bertanggung jawab atas klaim dari pemilik hak cipta.
        </p>
      </section>
    );
  }

  if (formKey === 'bahasa') {
    return (
      <div className="space-y-3">
        <header>
          <h1 className="font-display text-2xl">Bahasa</h1>
          <p className="text-muted text-sm">
            Bahasa utama undangan. Field Inggris per section diisi di editor, atau lewat tombol
            terjemahkan bila adapter sudah aktif.
          </p>
        </header>
        <LanguageForm
          invitationId={invitation.id}
          lang={invitation.lang}
          bilingual={plan.features.bilingual === true}
          planLabel={planLabel}
        />
      </div>
    );
  }

  if (formKey === 'lainnya') {
    const session = await requireSession();
    const versions = await (
      await getUserRepositories()
    ).versions
      .list({ id: session.id, role: session.role }, invitation.id)
      .catch(() => []);
    return (
      <div className="space-y-3">
        <header>
          <h1 className="font-display text-2xl">Lainnya</h1>
          <p className="text-muted text-sm">
            Alamat undangan, zona waktu, privasi, duplikat, hapus undangan, dan riwayat versi.
          </p>
        </header>
        <SettingsForms
          invitation={invitation}
          features={plan.features}
          timezone={timezoneOf(invitation.content.countdown.timezone)}
          publicBaseUrl={env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}
        />
        <VersionHistory invitationId={invitation.id} versions={versions} />
      </div>
    );
  }

  return (
    <FeatureLinkCard
      title="Pengaturan"
      description="Pilih sub-menu di kolom kiri."
      href={`/configuration/${invitation.id}?menu=settings&form=musik`}
      cta="Buka latar musik"
    />
  );
}
