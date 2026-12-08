import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { VendorSignupForm } from '@/components/vendor/VendorSignupForm';
import { requireRole } from '@/lib/auth/session';
import { getRepositories } from '@/lib/repositories';

export const metadata: Metadata = { title: 'Lengkapi profil usaha', robots: { index: false } };

export default async function MitraDaftarPage() {
  const session = await requireRole(['reseller', 'super_admin']);
  const vendor = await getRepositories().vendors.getOwn({
    id: session.id,
    role: session.role,
  });
  if (vendor) redirect('/mitra');

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <header>
        <h1 className="font-display text-xl">Lengkapi profil usaha</h1>
        <p className="text-muted text-xs">
          Nama usaha dan slug portofolio permanen. Setelah ini Anda bisa menambah klien dan
          menentukan harga jual sendiri.
        </p>
      </header>
      <VendorSignupForm />
    </div>
  );
}
