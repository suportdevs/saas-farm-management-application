'use client';

import { CATALOG, type CatalogColumn } from '@kit/shared';
import { useFarm } from '@/modules/farms/context';

/**
 * Whether a catalog column is shown: a reference to a catalog whose module is
 * off (a batch's supplier while Distribution is switched off) is hidden in the
 * table, form, filters and downloads. Saved values are kept.
 */
export function useColumnShown() {
  const { modules } = useFarm();
  return (c: CatalogColumn) => !c.ref || modules[CATALOG[c.ref].module] === 'enabled';
}
