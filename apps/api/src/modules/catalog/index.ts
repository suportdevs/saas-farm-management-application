/**
 * Catalog engine — not a business module, no routes of its own. Business
 * modules (products, herd, distribution, hr) describe each table as a
 * `Catalog` and mount it with `catalogRouter`; the shared definitions and
 * request schemas are in @kit/shared (catalog/).
 *
 * Model files import the base / audit columns straight from
 * catalog/models/columns.ts (drizzle-kit loads model files directly).
 */
export { Catalog } from './services/catalog.service';
export type { CatalogConfig, CatalogTable, Dependent, Reference, Tenant, UniqueRule, Values } from './services/catalog.service';
export { catalogRouter } from './routes/catalog.routes';
