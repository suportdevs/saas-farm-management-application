import { z } from 'zod';
import { CATALOG_IMPORT_LIMIT, CATALOG_OPTIONS_LIMIT } from './engine';
import { optional, required } from './fields';
import { catalogSchemas, fieldOf, filterColumns, importColumns, type CatalogResource } from './registry';

/* Request shapes every catalog shares: import rows, list / filter / options queries, bulk keys. */

// ─── Import rows ─────────────────────────────────────────────────

/**
 * One CSV row, keyed by the CSV header. Validates each cell like the form
 * does, then re-keys it by body field. Reference cells stay as text (a code or
 * name) — the API resolves them to rows.
 */
export function catalogImportRowSchema(resource: CatalogResource) {
  const columns = importColumns(resource);
  const body: Record<string, z.ZodType> = catalogSchemas[resource].shape;
  const shape = Object.fromEntries(
    columns.map((c) => [
      c.csv,
      c.ref ? (c.required ? required(c.label, 150) : optional(150)) : body[fieldOf(c)]!,
    ]),
  );
  return z
    .object(shape)
    .transform(
      (row) =>
        Object.fromEntries(columns.map((c) => [fieldOf(c), row[c.csv]])) as Record<string, unknown>,
    );
}

export const catalogImportSchema = (resource: CatalogResource) =>
  z.object({
    rows: z
      .array(catalogImportRowSchema(resource))
      .min(1, 'The file has no rows')
      .max(
        CATALOG_IMPORT_LIMIT,
        `Import at most ${CATALOG_IMPORT_LIMIT.toLocaleString('en')} rows at a time`,
      ),
  });

// ─── Queries ─────────────────────────────────────────────────────

/** Query-string values: empty → undefined. */
const param = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());
const day = z.iso.date('Use YYYY-MM-DD');

/**
 * Search and advanced filters, as URL parameters:
 *   q, from, to (created date), <ref>=<key>, status=1|0, <select>=<value>,
 *   <number>Min / <number>Max, <date>From / <date>To
 */
export function catalogFilterSchema(resource: CatalogResource) {
  const shape: Record<string, z.ZodType> = {
    q: param(z.string().trim().max(100)),
    from: param(day),
    to: param(day),
  };
  for (const c of filterColumns(resource)) {
    if (c.ref) shape[c.csv] = param(z.uuid());
    else if (c.input === 'status') shape[c.csv] = param(z.enum(['1', '0']).transform(Number));
    else if (c.input === 'date') {
      shape[`${c.csv}From`] = param(day);
      shape[`${c.csv}To`] = param(day);
    } else if (c.input === 'select') shape[c.csv] = param(z.enum(c.options!.map((o) => o.value) as [string, ...string[]]));
    else if (c.input === 'number') {
      shape[`${c.csv}Min`] = param(z.coerce.number());
      shape[`${c.csv}Max`] = param(z.coerce.number());
    }
  }
  return z.object(shape);
}

export const catalogListSchema = (resource: CatalogResource) =>
  catalogFilterSchema(resource).extend({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  });

export type CatalogFilters = Record<string, string | number | undefined>;
export type CatalogListQuery = CatalogFilters & { page: number; pageSize: number };

/** Searchable-select choices: `q` plus the same filters as the list (e.g. products of a category). */
export const catalogOptionsSchema = (resource: CatalogResource) =>
  catalogFilterSchema(resource).extend({
    /** Comma-separated keys — resolves the labels of already-selected values. */
    keys: param(
      z
        .string()
        .transform((v) => v.split(',').filter(Boolean))
        .pipe(z.array(z.uuid()).max(CATALOG_OPTIONS_LIMIT)),
    ),
  });

/** Selected rows, for bulk delete and status toggle. */
export const bulkKeysSchema = z.object({
  keys: z.array(z.uuid()).min(1, 'Select at least one row').max(500),
});
