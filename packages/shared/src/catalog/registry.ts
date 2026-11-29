/**
 * Every module's catalogs in one list — the only place that knows all of them.
 *
 * Adding a catalog module: add its resources to CATALOG_RESOURCES, its
 * definitions to CATALOG, its body schemas to catalogSchemas and its row type
 * to CatalogRow. Removing a module = removing its lines here.
 */
import type { z } from 'zod';
import { DISTRIBUTION_CATALOG } from '../distribution/catalog';
import { customerSchema, customerTypeSchema, supplierSchema, supplierTypeSchema } from '../distribution/schemas';
import type { CustomerRow, CustomerTypeRow, SupplierRow, SupplierTypeRow } from '../distribution/types';
import { HERD_CATALOG } from '../herd/catalog';
import { animalSchema, batchSchema, breedSchema, colorMarkingSchema, mortalitySchema, movementSchema, penSchema, penTypeSchema, statusChangeSchema, warehouseSchema, weightSchema, weightTargetSchema } from '../herd/schemas';
import type { AnimalRow, BatchRow, BreedRow, ColorMarkingRow, MortalityRow, PenRow, PenTypeRow, WeightRow } from '../herd/types';
import { HR_CATALOG } from '../hr/catalog';
import { designationSchema, employeeSchema } from '../hr/schemas';
import type { DesignationRow, EmployeeRow } from '../hr/types';
import { PRODUCT_CATALOG } from '../products/catalog';
import { brandSchema, categorySchema, colorSchema, productSchema, productSizeSchema, sizeSchema, unitSchema } from '../products/schemas';
import type { CodedRow, ProductRow, ProductSizeRow, SizeRow, UnitRow } from '../products/types';
import type { CatalogColumn, CatalogDefinition } from './engine';

export const CATALOG_RESOURCES = [
  // Products module
  'products',
  'product-sizes',
  'categories',
  'brands',
  'units',
  'sizes',
  'colors',
  // Herd module
  'animals',
  'pens',
  'pen-types',
  'batches',
  'weights',
  'weight-targets',
  'movements',
  'status-history',
  'mortality',
  'breeds',
  'color-markings',
  'warehouses',
  // Distribution module
  'suppliers',
  'supplier-types',
  'customers',
  'customer-types',
  // HR module
  'designations',
  'employees',
] as const;
export type CatalogResource = (typeof CATALOG_RESOURCES)[number];

/** Every catalog, by resource. */
export const CATALOG: Record<CatalogResource, CatalogDefinition> = { ...PRODUCT_CATALOG, ...HERD_CATALOG, ...DISTRIBUTION_CATALOG, ...HR_CATALOG };

/** Create / update body of each catalog (the modal form, and each import row). */
export const catalogSchemas = {
  products: productSchema,
  'product-sizes': productSizeSchema,
  categories: categorySchema,
  brands: brandSchema,
  units: unitSchema,
  sizes: sizeSchema,
  colors: colorSchema,
  animals: animalSchema,
  pens: penSchema,
  'pen-types': penTypeSchema,
  batches: batchSchema,
  weights: weightSchema,
  'weight-targets': weightTargetSchema,
  movements: movementSchema,
  'status-history': statusChangeSchema,
  mortality: mortalitySchema,
  breeds: breedSchema,
  'color-markings': colorMarkingSchema,
  warehouses: warehouseSchema,
  suppliers: supplierSchema,
  'supplier-types': supplierTypeSchema,
  customers: customerSchema,
  'customer-types': customerTypeSchema,
  designations: designationSchema,
  employees: employeeSchema,
} satisfies Record<CatalogResource, z.ZodObject>;

/** A list row of any catalog. */
export type CatalogRow =
  | UnitRow
  | SizeRow
  | CodedRow
  | ProductRow
  | ProductSizeRow
  | AnimalRow
  | PenRow
  | PenTypeRow
  | BatchRow
  | WeightRow
  | MortalityRow
  | BreedRow
  | ColorMarkingRow
  | SupplierRow
  | SupplierTypeRow
  | CustomerRow
  | CustomerTypeRow
  | DesignationRow
  | EmployeeRow;

// ─── Helpers ─────────────────────────────────────────────────────

export const isCatalogResource = (v: unknown): v is CatalogResource => typeof v === 'string' && (CATALOG_RESOURCES as readonly string[]).includes(v);

/** Path under /farms/:farm — the same for the API and the web app (`products`, `products/units`…). */
export const catalogPath = (resource: CatalogResource) => CATALOG[resource].path;

/** Row property that names a row (`name`, or e.g. an animal's ear tag). */
export const titleKeyOf = (resource: CatalogResource) => CATALOG[resource].titleKey ?? 'name';

/** Body key of a column. */
export const fieldOf = (c: CatalogColumn) => c.field ?? c.key;

export const hasStatus = (resource: CatalogResource) => CATALOG[resource].columns.some((c) => c.input === 'status');

/** Columns of import files and the import template (virtual and read-only columns aren't stored). */
export const importColumns = (resource: CatalogResource) => CATALOG[resource].columns.filter((c) => !c.virtual && !c.readOnly);

/** Columns of the create/edit modal (read-only ones are worked out by the API). */
export const formColumns = (resource: CatalogResource) => CATALOG[resource].columns.filter((c) => !c.readOnly);

export const filterColumns = (resource: CatalogResource) => CATALOG[resource].filters.map((csv) => CATALOG[resource].columns.find((c) => c.csv === csv)!);
