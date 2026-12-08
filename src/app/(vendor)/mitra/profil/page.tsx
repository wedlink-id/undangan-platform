import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VendorProfileForm } from '@/components/vendor/VendorProfileForm';
import { requireRole } from '@/lib/auth/session';
import { getRepositories } from '@/lib/repositories';

export const metadata: Metadata = { title: 'Profil usaha', robots: { index: false } };

export default async function MitraProfilPage() {
  const session = await requireRole(['reseller', 'super_admin']);
  const vendor = await getRepositories().vendors.getOwn({
    id: session.id,
    role: session.role,
  });
  if (!vendor) notFound();

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-xl">Profil usaha</h1>
        <p className="text-muted text-xs">
          Data ini tampil di etalase vendor dan penutup undangan klien Anda.
        </p>
      </header>
      <VendorProfileForm vendor={vendor} />
    </div>
  );
}
