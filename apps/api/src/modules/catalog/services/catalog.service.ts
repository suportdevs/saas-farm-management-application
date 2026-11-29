import {
  and,
  asc,
  count,
  eq,
  getTableColumns,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { PgColumn, PgSelect, PgTable, SelectedFields } from 'drizzle-orm/pg-core';
import {
  CATALOG,
  CATALOG_EXPORT_LIMIT,
  CATALOG_OPTIONS_LIMIT,
  fieldOf,
  filterColumns,
  hasStatus,
  STATUS,
  type CatalogDefinition,
  type CatalogFilters,
  type CatalogListQuery,
  type CatalogResource,
  type ImageType,
} from '@kit/shared';
import { conflict, db, escapeLike, forbidden, notFound, storage, validationError } from '../../../core';
import type { Tx } from '../../farms';
import { imageFileName, imageTypeOf } from './image.service';

/** The columns every catalog table shares (see `base()` and `audit()` in models/columns.ts). */
export type CatalogTable = PgTable & {
  id: PgColumn;
  key: PgColumn;
  tenantId: PgColumn;
  /** Most catalogs have one; ones without it (weight records) set `title` and `orderBy`. */
  name?: PgColumn;
  createdAt: PgColumn;
  deletedAt: PgColumn;
};

/** The farm a request works in. */
export interface Tenant {
  id: string;
  timezone: string;
}

export type Values = Record<string, unknown>;
type FieldErrors = Record<string, string[]>;

export interface UniqueRule {
  /** Unique index name, as declared in the model. */
  index: string;
  column: PgColumn;
  /** Body field the index guards. */
  field: string;
}

export interface Reference {
  /** Foreign-key column on this catalog's table. */
  column: PgColumn;
  /** The catalog it points at — or a function returning it, for a catalog that points at itself (an animal's mother). */
  catalog: Catalog | (() => Catalog);
  /** Matched besides the name when importing — e.g. a category's code, a unit's short name. */
  matchBy: PgColumn;
}

/** Rows of another table that point at this one. */
export interface Dependent {
  table: CatalogTable;
  column: PgColumn;
  label: string;
  /** Plural of `label` when it isn't just label + "s" (batch → batches). */
  plural?: string;
}

export interface CatalogConfig {
  resource: CatalogResource;
  table: CatalogTable;
  /** Columns a list row returns — only what the table, edit modal and export use. */
  fields: SelectedFields;
  /** Joins needed by `fields`: inner for required references, left for optional ones. */
  joins?: { table: PgTable; on: SQL; left?: boolean }[];
  /** Own columns matched by the search box and the searchable selects. */
  search: PgColumn[];
  /** What a searchable select shows for a row. Defaults to the name. */
  title?: SQL<string> | PgColumn;
  /** How lists and selects are sorted: a column (ascending) or e.g. `desc(column)`. Defaults to the name. */
  orderBy?: PgColumn | SQL;
  unique: UniqueRule[];
  /** Reference fields of the body (`categoryKey`…) and the foreign keys they fill. */
  references?: Record<string, Reference>;
  /** Filters on virtual columns (by `csv`), which aren't foreign keys of this table. */
  virtualFilters?: Record<string, (tenantId: string, key: string) => SQL>;
  /** Rows that block deleting a row of this catalog. */
  usedBy?: Dependent[];
  /** Rows soft-deleted together with a row of this catalog. */
  cascade?: Omit<Dependent, 'label'>[];
  /** Runs in the same transaction after rows are created (form or import). `rows` include `id`. */
  onCreated?: (tx: Tx, tenantId: string, userId: string, rows: Values[]) => Promise<void>;
  /** Runs before `adding` rows are created (form or import) — throw to stop it, e.g. a plan limit. */
  beforeCreate?: (tenantId: string, adding: number) => Promise<void>;
  /** Runs after rows are created, updated, imported or deleted — e.g. to refresh totals elsewhere. */
  afterWrite?: (tenantId: string) => Promise<void>;
  /** Runs before a list or export is read — e.g. to refresh values that depend on today's date. */
  beforeRead?: (tenantId: string) => Promise<void>;
  /**
   * The table also holds built-in rows (`tenant_id` null) that every farm sees
   * in lists and selects but can't change — e.g. the system breeds.
   */
  systemRows?: boolean;
  /**
   * Turns body fields into table columns before a write (form or import), e.g.
   * several bank fields into one JSON column. Reads undo it in `fields`.
   */
  encode?: (values: Values) => Values;
}

const lower = (column: PgColumn) => sql<string>`lower(${column})`;
const plural = (n: number, word: string) => (n === 1 ? word : `${word}s`);
/** "a unit", "an animal". */
const article = (word: string) => (/^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`);
/** The catalog a reference points at. */
const targetOf = (ref: Reference) => (typeof ref.catalog === 'function' ? ref.catalog() : ref.catalog);

/** Postgres unique violation → the index name. Drizzle wraps driver errors in `cause`. */
function violatedIndex(err: unknown): string | null {
  const pg = ((err as { cause?: unknown })?.cause ?? err) as { code?: string; constraint?: string };
  return pg?.code === '23505' ? (pg.constraint ?? '') : null;
}

/**
 * CRUD for one catalog table, scoped to a tenant. Every query filters by
 * tenant and skips soft-deleted rows; reads select only `config.fields`.
 * Everything resource-specific comes from the config and the shared
 * definition (`CATALOG[resource]`).
 */
export class Catalog {
  readonly definition: CatalogDefinition;
  private readonly columns: Record<string, PgColumn>;
  private readonly references: [field: string, ref: Reference, property: string][];

  constructor(readonly config: CatalogConfig) {
    this.definition = CATALOG[config.resource];
    this.columns = getTableColumns(config.table);
    // Body field → table property of its foreign key (categoryKey → categoryId).
    this.references = Object.entries(config.references ?? {}).map(([field, ref]) => [
      field,
      ref,
      Object.entries(this.columns).find(([, c]) => c === ref.column)![0],
    ]);
  }

  /**
   * Adds rows that block deleting a row of this catalog, from a module that can't be
   * imported here (e.g. herd batches pointing at distribution suppliers).
   */
  addUsedBy(dependent: Dependent) {
    this.config.usedBy = [...(this.config.usedBy ?? []), dependent];
  }

  get resource() {
    return this.config.resource;
  }

  // ─── Reads ─────────────────────────────────────────────────────

  async list(tenant: Tenant, { page, pageSize, ...filters }: CatalogListQuery) {
    await this.config.beforeRead?.(tenant.id);
    const where = this.filtered(tenant, filters);
    const [rows, [total]] = await Promise.all([
      this.rows(where)
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ value: count() }).from(this.config.table).where(where),
    ]);
    return { rows, pagination: { page, pageSize, total: total?.value ?? 0 } };
  }

  /** Every matching row, for export and print. */
  async export(tenant: Tenant, filters: CatalogFilters) {
    await this.config.beforeRead?.(tenant.id);
    return this.rows(this.filtered(tenant, filters)).limit(CATALOG_EXPORT_LIMIT);
  }

  /**
   * Choices for a searchable select: active rows matching `q` and the filters
   * (e.g. a category's products), or the rows with these `keys` (to label
   * values already selected, even if inactive).
   */
  options(tenant: Tenant, { keys, ...filters }: CatalogFilters & { keys?: string[] }) {
    const t = this.config.table;
    const where = keys
      ? this.visibleTo(tenant.id, inArray(t.key, keys))
      : this.filtered(
          tenant,
          filters,
          hasStatus(this.resource) ? eq(this.column('status'), STATUS.active) : undefined,
        );
    return db
      .select({ key: t.key, name: this.config.title ?? t.name! })
      .from(t)
      .where(where)
      .orderBy(this.sortOrder)
      .limit(CATALOG_OPTIONS_LIMIT);
  }

  /** Internal id of a row (for foreign keys), or null. */
  async idOf(tenantId: string, key: string): Promise<number | null> {
    const t = this.config.table;
    const [row] = await db
      .select({ id: t.id })
      .from(t)
      .where(this.visibleTo(tenantId, eq(t.key, key)))
      .limit(1);
    return (row?.id as number | undefined) ?? null;
  }

  /** Rows whose name or `alt` column matches one of `values` (case-insensitive): lowercased value → id. */
  async idsByName(tenantId: string, values: string[], alt: PgColumn): Promise<Map<string, number>> {
    const t = this.config.table;
    const name = t.name ?? alt;
    const wanted = [...new Set(values.map((v) => v.toLowerCase()))];
    if (!wanted.length) return new Map();
    const rows = await db
      .select({ id: t.id, name: lower(name), alt: lower(alt) })
      .from(t)
      .where(
        this.visibleTo(tenantId, or(inArray(lower(name), wanted), inArray(lower(alt), wanted))),
      );
    const ids = new Map<string, number>();
    // A code / short-name match wins over a name match.
    for (const r of rows) ids.set(r.name, r.id as number);
    for (const r of rows) if (r.alt) ids.set(r.alt, r.id as number);
    return ids;
  }

  // ─── Writes ────────────────────────────────────────────────────

  async create(tenantId: string, userId: string, input: Values) {
    await this.config.beforeCreate?.(tenantId, 1);
    const values = this.encode(await this.resolveKeys(tenantId, input));
    const [row] = await this.insert(tenantId, userId, [values]);
    await this.config.afterWrite?.(tenantId);
    return { key: row!.key as string };
  }

  async update(tenantId: string, userId: string, key: string, input: Values) {
    const t = this.config.table;
    const values = this.encode(await this.resolveKeys(tenantId, input));
    const [row] = await this.guard(() =>
      db
        .update(t)
        .set({ ...values, updatedBy: userId } as never)
        .where(this.active(tenantId, eq(t.key, key)))
        .returning({ key: t.key }),
    );
    if (!row) throw await this.missing(tenantId, [key]);
    await this.config.afterWrite?.(tenantId);
    return row as { key: string };
  }

  /** Flips the status of each row: active ↔ inactive. Returns how many were updated. */
  async toggleStatus(tenantId: string, userId: string, keys: string[]) {
    const t = this.config.table;
    const status = this.column('status');
    const rows = await db
      .update(t)
      .set({ status: sql`${STATUS.active} - ${status}`, updatedBy: userId } as never)
      .where(this.active(tenantId, inArray(t.key, keys)))
      .returning({ key: t.key });
    if (!rows.length) throw await this.missing(tenantId, keys);
    return rows.length;
  }

  /** Soft-deletes the rows with these keys (and their cascaded rows). Returns how many were deleted. */
  async remove(tenantId: string, userId: string, keys: string[]) {
    const t = this.config.table;
    const found = await db
      .select({ id: t.id })
      .from(t)
      .where(this.active(tenantId, inArray(t.key, keys)));
    if (!found.length) throw await this.missing(tenantId, keys);
    const ids = found.map((r) => r.id as number);
    await this.assertUnused(tenantId, ids);
    const deleted = { deletedAt: new Date(), deletedBy: userId } as never;
    await db.transaction(async (tx) => {
      await tx.update(t).set(deleted).where(inArray(t.id, ids));
      for (const { table, column } of this.config.cascade ?? []) {
        await tx
          .update(table)
          .set(deleted)
          .where(and(eq(table.tenantId, tenantId), isNull(table.deletedAt), inArray(column, ids)));
      }
    });
    await this.config.afterWrite?.(tenantId);
    return ids.length;
  }

  /** Inserts all rows or none. Returns how many were imported. */
  async import(tenantId: string, userId: string, rows: Values[]) {
    await this.config.beforeCreate?.(tenantId, rows.length);
    await this.assertUniqueRows(tenantId, rows);
    const values = (await this.resolveNames(tenantId, rows)).map((v) => this.encode(v));
    const imported = (await this.insert(tenantId, userId, values)).length;
    await this.config.afterWrite?.(tenantId);
    return imported;
  }

  // ─── Images ────────────────────────────────────────────────────

  /** Replaces (or with `null`, removes) a row's image. Returns the new file name. */
  async setImage(
    tenantId: string,
    userId: string,
    key: string,
    image: { data: Buffer; type: ImageType } | null,
  ) {
    const t = this.config.table;
    const [row] = await db
      .select({ image: this.column('image') })
      .from(t)
      .where(this.active(tenantId, eq(t.key, key)))
      .limit(1);
    if (!row) throw notFound(`${this.definition.label} not found`);

    const file = image ? imageFileName(image.type) : null;
    if (image) await storage.put(this.imagePath(tenantId, file!), image.data);
    await db
      .update(t)
      .set({ image: file, updatedBy: userId } as never)
      .where(eq(t.key, key));
    if (row.image) await storage.remove(this.imagePath(tenantId, row.image as string));
    return file;
  }

  /** A row's image bytes and type, or null. */
  async image(tenantId: string, key: string) {
    const t = this.config.table;
    const [row] = await db
      .select({ image: this.column('image') })
      .from(t)
      .where(this.active(tenantId, eq(t.key, key)))
      .limit(1);
    const file = row?.image as string | null | undefined;
    if (!file) return null;
    const data = await storage.get(this.imagePath(tenantId, file));
    return data && { data, type: imageTypeOf(file) };
  }

  private imagePath(tenantId: string, file: string) {
    return `${this.resource}/${tenantId}/${file}`;
  }

  // ─── Queries ───────────────────────────────────────────────────

  private get sortOrder() {
    return this.config.orderBy ?? asc(this.config.table.name!);
  }

  private column(property: string) {
    return this.columns[property]!;
  }

  /** Rows a farm can read: its own, plus the built-in ones when the catalog has them. */
  visibleTo(tenantId: string, extra?: SQL) {
    const t = this.config.table;
    const owner = this.config.systemRows ? or(eq(t.tenantId, tenantId), isNull(t.tenantId)) : eq(t.tenantId, tenantId);
    return and(owner, isNull(t.deletedAt), extra);
  }

  /** The error for rows a write didn't find: 403 when they are built-in rows, else 404. */
  private async missing(tenantId: string, keys: string[]) {
    const t = this.config.table;
    if (this.config.systemRows) {
      const [system] = await db
        .select({ id: t.id })
        .from(t)
        .where(and(isNull(t.tenantId), isNull(t.deletedAt), inArray(t.key, keys)))
        .limit(1);
      const label = this.definition.plural.toLowerCase();
      if (system) return forbidden(`Built-in ${label} can't be changed. Add your own instead.`, 'SYSTEM_ROW');
    }
    return notFound(`${this.definition.label} not found`);
  }

  private encode(values: Values) {
    return this.config.encode ? this.config.encode(values) : values;
  }

  /** A farm's own rows — what it may change. */
  private active(tenantId: string, extra?: SQL) {
    const t = this.config.table;
    return and(eq(t.tenantId, tenantId), isNull(t.deletedAt), extra);
  }

  private search(q?: string) {
    if (!q) return undefined;
    const term = `%${escapeLike(q)}%`;
    return or(...this.config.search.map((c) => ilike(c, term)));
  }

  /** Search plus the advanced filters of `CATALOG[resource].filters` and the created-date range. */
  private filtered(tenant: Tenant, filters: CatalogFilters, extra?: SQL) {
    const t = this.config.table;
    const createdOn = sql`(${t.createdAt} at time zone ${tenant.timezone})::date`;
    const conditions: (SQL | undefined)[] = [
      extra,
      this.search(filters.q as string | undefined),
      filters.from ? sql`${createdOn} >= ${filters.from}` : undefined,
      filters.to ? sql`${createdOn} <= ${filters.to}` : undefined,
    ];
    for (const c of filterColumns(this.resource)) {
      if (c.ref) {
        const value = filters[c.csv] as string | undefined;
        if (value) conditions.push(this.refFilter(tenant.id, c.csv, fieldOf(c), value));
      } else if (c.input === 'number') {
        const min = filters[`${c.csv}Min`];
        const max = filters[`${c.csv}Max`];
        if (min !== undefined) conditions.push(gte(this.column(fieldOf(c)), min));
        if (max !== undefined) conditions.push(lte(this.column(fieldOf(c)), max));
      } else if (c.input === 'date') {
        const from = filters[`${c.csv}From`];
        const to = filters[`${c.csv}To`];
        if (from !== undefined) conditions.push(gte(this.column(fieldOf(c)), from));
        if (to !== undefined) conditions.push(lte(this.column(fieldOf(c)), to));
      } else if (filters[c.csv] !== undefined) {
        conditions.push(eq(this.column(fieldOf(c)), filters[c.csv]));
      }
    }
    return this.visibleTo(tenant.id, and(...conditions));
  }

  /** Rows pointing at the referenced row with this key (of the same tenant). */
  private refFilter(tenantId: string, csv: string, field: string, key: string): SQL {
    const virtual = this.config.virtualFilters?.[csv];
    if (virtual) return virtual(tenantId, key);
    const [, ref] = this.references.find(([f]) => f === field)!;
    const target = targetOf(ref).config.table;
    return inArray(
      ref.column,
      db
        .select({ id: target.id })
        .from(target)
        .where(targetOf(ref).visibleTo(tenantId, eq(target.key, key))),
    );
  }

  private rows(where: SQL | undefined) {
    const t = this.config.table;
    let query: PgSelect = db.select(this.config.fields).from(t).$dynamic();
    for (const join of this.config.joins ?? []) {
      query = join.left
        ? query.leftJoin(join.table, join.on)
        : query.innerJoin(join.table, join.on);
    }
    return query.where(where).orderBy(this.sortOrder, asc(t.id));
  }

  /** Inserts rows and runs `onCreated` in one transaction. */
  private insert(tenantId: string, userId: string, values: Values[]) {
    const t = this.config.table;
    return this.guard(() =>
      db.transaction(async (tx) => {
        const inserted = await tx
          .insert(t)
          .values(
            values.map((v) => ({ ...v, tenantId, createdBy: userId, updatedBy: userId })) as never,
          )
          .returning({ id: t.id, key: t.key });
        await this.config.onCreated?.(
          tx,
          tenantId,
          userId,
          inserted.map((row, i) => ({ ...values[i], ...row })),
        );
        return inserted;
      }),
    );
  }

  // ─── References ────────────────────────────────────────────────

  /** Body keys (`categoryKey`) → foreign-key ids (`categoryId`); virtual fields are dropped. */
  private async resolveKeys(tenantId: string, input: Values): Promise<Values> {
    const values = { ...input };
    for (const c of this.definition.columns) if (c.virtual) delete values[fieldOf(c)];
    const errors: FieldErrors = {};
    await Promise.all(
      this.references.map(async ([field, ref, property]) => {
        const key = input[field] as string | null;
        delete values[field];
        const id = key ? await targetOf(ref).idOf(tenantId, key) : null;
        if (key && !id) errors[field] = [`Choose ${article(targetOf(ref).definition.label.toLowerCase())}`];
        values[property] = id;
      }),
    );
    if (Object.keys(errors).length) throw validationError(errors);
    return values;
  }

  /** Import rows hold references as text (a code or name) → foreign-key ids. */
  private async resolveNames(tenantId: string, rows: Values[]): Promise<Values[]> {
    const values = rows.map((r) => ({ ...r }));
    const errors: FieldErrors = {};
    for (const [field, ref, property] of this.references) {
      const texts = rows.map((r) => r[field] as string | null);
      const ids = await targetOf(ref).idsByName(
        tenantId,
        texts.filter((v): v is string => !!v),
        ref.matchBy,
      );
      texts.forEach((text, i) => {
        const row = values[i]!;
        delete row[field];
        row[property] = text ? (ids.get(text.toLowerCase()) ?? null) : null;
        if (text && !row[property]) {
          errors[`rows.${i}.${this.csvColumn(field)}`] = [
            `No ${targetOf(ref).definition.label.toLowerCase()} "${text}"`,
          ];
        }
      });
    }
    if (Object.keys(errors).length)
      throw validationError(errors, 'Some rows could not be imported');
    return values;
  }

  private async assertUnused(tenantId: string, ids: number[]) {
    for (const use of this.config.usedBy ?? []) {
      const [used] = await db
        .select({ value: count() })
        .from(use.table)
        .where(
          and(
            eq(use.table.tenantId, tenantId),
            isNull(use.table.deletedAt),
            inArray(use.column, ids),
          ),
        );
      const n = used?.value ?? 0;
      if (n > 0) {
        const what = n === 1 ? 'it' : 'them';
        throw conflict(
          `${n} ${n === 1 ? use.label : (use.plural ?? plural(n, use.label))} ${n === 1 ? 'uses' : 'use'} this ${this.definition.label.toLowerCase()}. Change or delete ${what} first.`,
          'IN_USE',
        );
      }
    }
  }

  // ─── Uniqueness ────────────────────────────────────────────────

  private label(field: string) {
    return this.definition.columns.find((c) => fieldOf(c) === field)?.label.toLowerCase() ?? field;
  }

  private csvColumn(field: string) {
    return this.definition.columns.find((c) => fieldOf(c) === field)?.csv ?? field;
  }

  /** Runs a write, turning a unique-index violation into a field error. */
  private async guard<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (err) {
      const index = violatedIndex(err);
      if (index === null) throw err;
      const rule = this.config.unique.find((u) => u.index === index);
      const label = this.definition.label.toLowerCase();
      if (!rule) throw conflict(`This ${label} already exists`);
      throw validationError({
        [rule.field]: [`Another ${label} already uses this ${this.label(rule.field)}`],
      });
    }
  }

  /** Reports duplicates inside the file and against existing rows, with row numbers. */
  private async assertUniqueRows(tenantId: string, rows: Values[]) {
    const errors: FieldErrors = {};
    for (const rule of this.config.unique) {
      // Only text columns are checked here. A unique reference (one mortality record
      // per animal) holds names in import rows, not ids: the unique index guards it.
      if (this.config.references?.[rule.field]) continue;
      const column = this.csvColumn(rule.field);
      const seen = new Map<string, number>();
      rows.forEach((row, i) => {
        const value = row[rule.field];
        if (typeof value !== 'string') return;
        const normalized = value.toLowerCase();
        if (seen.has(normalized)) {
          (errors[`rows.${i}.${column}`] ??= []).push(
            `Duplicate of row ${seen.get(normalized)! + 1}`,
          );
        } else seen.set(normalized, i);
      });
      if (!seen.size) continue;
      const existing = await db
        .select({ value: lower(rule.column) })
        .from(this.config.table)
        .where(this.active(tenantId, inArray(lower(rule.column), [...seen.keys()])));
      for (const { value } of existing)
        (errors[`rows.${seen.get(value)}.${column}`] ??= []).push('Already exists');
    }
    if (Object.keys(errors).length)
      throw validationError(errors, 'Some rows could not be imported');
  }
}
