/**
 * The catalog engine: one definition per resource drives the API (validation,
 * import, filters), the web table, the create/edit modal, the filter panel and
 * the CSV import/export format — add a column and it shows up everywhere.
 *
 * This folder only holds the engine. Each module defines its own catalogs
 * (products/catalog.ts, herd/catalog.ts…) and they are listed in registry.ts.
 */
import type { Pagination } from '../core/types';
import type { CatalogResource, CatalogRow } from './registry';

/** A choice of a `select` input: stored value and label (import accepts either). */
export interface CatalogChoice {
  value: string;
  label: string;
}

export interface CatalogColumn {
  /** Property on a list row. */
  key: string;
  /** Property in the create/update body. Defaults to `key`. */
  field?: string;
  label: string;
  /** Column header in import/export files, and the filter's URL parameter. */
  csv: string;
  required?: boolean;
  input?: 'text' | 'textarea' | 'color' | 'number' | 'status' | 'date' | 'select';
  /** Choices of a `select` input. */
  options?: readonly CatalogChoice[];
  /** Value a new row starts with in the form (e.g. a select's usual choice; `today` for a date). */
  defaultValue?: string;
  /** The form shows a searchable select of this catalog; the row shows the referenced name. */
  ref?: CatalogResource;
  /**
   * Another column's `csv`: this select's choices are narrowed by that column's value
   * (sent as a filter to the options endpoint), and it is cleared when that value changes.
   */
  dependsOn?: string;
  /** Fixed filters for a reference select, e.g. `{ sex: 'female' }` so only cows can be a mother. */
  refFilters?: Record<string, string>;
  /** Help text under the form field. */
  hint?: string;
  /** `false`: shown in the modal and CSV files but not as a list column (keeps wide records readable). */
  list?: false;
  /** Shown in the form, table and filters but not stored on this table (and not imported). */
  virtual?: boolean;
  /** Worked out by the API (e.g. a count): shown in the list and exports, never in the form or imports. */
  readOnly?: true;
  /** Sample value written to the import template. */
  example: string;
}

export interface CatalogDefinition {
  /** The permission module it belongs to: its keys are `<module>.<operation>_<action>`. */
  module: 'products' | 'herd' | 'distribution' | 'hr';
  /** URL path under /farms/:farm — the same for the API and the web app. */
  path: string;
  /** Small heading above the page title, e.g. "Product catalog". */
  eyebrow: string;
  /** Row property that names a row (aria labels, delete prompts). Defaults to `name`. */
  titleKey?: string;
  label: string;
  plural: string;
  description: string;
  columns: CatalogColumn[];
  /** Columns (by `csv`) offered in the advanced filter, besides the created-date range. */
  filters: string[];
  /** Rows can carry one image (uploaded separately from the form body). */
  image?: boolean;
}

// ─── Status ──────────────────────────────────────────────────────

export const STATUS = { active: 1, inactive: 0 } as const;
export type Status = (typeof STATUS)[keyof typeof STATUS];
export const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
] as const;
export const statusLabel = (status: unknown) => (Number(status) === STATUS.active ? 'Active' : 'Inactive');

// ─── Rows and limits ─────────────────────────────────────────────

/** A choice in a searchable reference select. */
export interface CatalogOption {
  key: string;
  name: string;
}

export interface CatalogPage<T = CatalogRow> {
  rows: T[];
  pagination: Pagination;
}

/** Most rows a single import may contain. */
export const CATALOG_IMPORT_LIMIT = 1000;
/** Most rows an export or print returns. */
export const CATALOG_EXPORT_LIMIT = 10_000;
/** Most choices a searchable select loads at once. */
export const CATALOG_OPTIONS_LIMIT = 50;

/** Image uploads: accepted types (checked by file signature) and the size limit. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
