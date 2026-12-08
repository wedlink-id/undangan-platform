import { HelpPanel } from '@/components/dashboard/panels/HelpPanel';

export default async function HelpPage({
  searchParams,
}: {
  searchParams: Promise<{ form?: string }>;
}) {
  const { form } = await searchParams;
  return <HelpPanel formKey={form ?? 'faq'} />;
}
