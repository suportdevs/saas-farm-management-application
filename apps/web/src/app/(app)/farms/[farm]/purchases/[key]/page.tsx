import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ModuleLocked } from '@/components/app/module-locked';
import { PurchaseForm } from '@/modules/purchases/components/purchase-form';
import { getFarmContext } from '@/modules/farms/server';
import { getPurchase } from '@/modules/purchases/server';

export const metadata: Metadata = { title: 'Purchase' };

/** /farms/<farm>/purchases/<key> — view or edit (read-only without the edit permission). */
export default async function PurchasePage({ params }: { params: Promise<{ farm: string; key: string }> }) {
  const { farm, key } = await params;
  const ctx = await getFarmContext(farm);
  // Switched off, or Herd (which it needs) is off: explain instead of a 404.
  if (ctx.modules.purchase !== 'enabled') return <ModuleLocked ctx={ctx} module="purchase" />;
  const purchase = await getPurchase(farm, key);
  if (!purchase) notFound();
  return <PurchaseForm purchase={purchase} />;
}
