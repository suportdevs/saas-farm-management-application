import type { Metadata } from 'next';
import { CatalogScreen, type CatalogSearchParams } from '@/modules/catalog/components/catalog-screen';

export const metadata: Metadata = { title: 'Mortality' };

/** Deaths in the herd (marks the animal as dead): /farms/<farm>/herd/mortality. */
export default async function MortalityPage({ params, searchParams }: { params: Promise<{ farm: string }>; searchParams: Promise<CatalogSearchParams> }) {
  const [{ farm }, query] = await Promise.all([params, searchParams]);
  return <CatalogScreen farm={farm} resource="mortality" searchParams={query} />;
}
