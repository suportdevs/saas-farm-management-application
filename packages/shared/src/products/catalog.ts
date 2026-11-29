/**
 * Products module catalogs: products, product sizes and their master data
 * (categories, brands, units, sizes, colors). The engine is in ../catalog.
 */
import type { CatalogColumn, CatalogDefinition } from '../catalog/engine';
import type { CatalogResource } from '../catalog/registry';

// ─── Definitions ─────────────────────────────────────────────────

const name = (example: string): CatalogColumn => ({
  key: 'name',
  label: 'Name',
  csv: 'name',
  required: true,
  example,
});
const code = (example: string, required = false): CatalogColumn => ({
  key: 'code',
  label: 'Code',
  csv: 'code',
  required,
  example,
});
const description = (example: string): CatalogColumn => ({
  key: 'description',
  label: 'Description',
  csv: 'description',
  input: 'textarea',
  example,
});
const status: CatalogColumn = {
  key: 'status',
  label: 'Status',
  csv: 'status',
  input: 'status',
  example: 'Active',
};

/** A reference column: `category` → row `categoryName`, body `categoryKey`. */
const ref = (
  csv: string,
  label: string,
  resource: CatalogResource,
  required: boolean,
  example: string,
): CatalogColumn => ({
  key: `${csv}Name`,
  field: `${csv}Key`,
  label,
  csv,
  required,
  ref: resource,
  example,
});

export const PRODUCT_CATALOG = {
  products: {
    module: 'products',
    path: 'products',
    eyebrow: 'Product catalog',
    label: 'Product',
    plural: 'Products',
    description: 'Everything the farm buys, stores or sells — feed, medicine, milk, equipment.',
    columns: [
      name('Dairy concentrate 18%'),
      code('FD-001', true),
      ref('category', 'Category', 'categories', true, 'Feed'),
      ref('brand', 'Brand', 'brands', false, 'Cargill'),
      ref('unit', 'Unit', 'units', true, 'kg'),
      status,
      description('High-protein pellets for lactating cows'),
    ],
    filters: ['category', 'brand', 'unit', 'status'],
    image: true,
  },
  'product-sizes': {
    module: 'products',
    path: 'products/product-sizes',
    eyebrow: 'Product catalog',
    label: 'Product size',
    plural: 'Product sizes',
    description: 'The sizes each product comes in, e.g. Dairy concentrate · 25 kg bag.',
    columns: [
      // Narrows the product select; a product size stores only its product.
      { ...ref('category', 'Category', 'categories', false, 'Feed'), virtual: true },
      { ...ref('product', 'Product', 'products', true, 'FD-001'), dependsOn: 'category' },
      ref('size', 'Size', 'sizes', false, '25 kg bag'),
      ref('unit', 'Unit', 'units', false, 'kg'),
      name('Dairy concentrate 25 kg'),
      code('FD-001-25'),
      status,
    ],
    filters: ['category', 'product', 'size', 'unit', 'status'],
  },
  categories: {
    module: 'products',
    path: 'products/categories',
    eyebrow: 'Product catalog',
    label: 'Category',
    plural: 'Categories',
    description: 'Group products, e.g. Feed, Medicine, Equipment.',
    columns: [name('Feed'), code('FEED'), description('Concentrates, forage and minerals')],
    filters: [],
  },
  brands: {
    module: 'products',
    path: 'products/brands',
    eyebrow: 'Product catalog',
    label: 'Brand',
    plural: 'Brands',
    description: 'Manufacturers and brands of the products you use.',
    columns: [name('Cargill'), code('CRG'), description('Feed supplier')],
    filters: [],
  },
  units: {
    module: 'products',
    path: 'products/units',
    eyebrow: 'Product catalog',
    label: 'Unit',
    plural: 'Units',
    description: 'Units products are counted or measured in.',
    columns: [
      name('Kilogram'),
      { key: 'shortName', label: 'Short name', csv: 'short_name', required: true, example: 'kg' },
      description('Weight'),
    ],
    filters: [],
  },
  sizes: {
    module: 'products',
    path: 'products/sizes',
    eyebrow: 'Product catalog',
    label: 'Size',
    plural: 'Sizes',
    description: 'Pack or item sizes, e.g. 25 kg bag, 1 L bottle.',
    columns: [
      name('25 kg bag'),
      { key: 'shortName', label: 'Short name', csv: 'short_name', example: '25KG' },
      {
        key: 'weight',
        label: 'Weight',
        csv: 'weight',
        input: 'number',
        required: true,
        example: '25',
      },
      description('Standard feed bag'),
    ],
    filters: ['weight'],
  },
  colors: {
    module: 'products',
    path: 'products/colors',
    eyebrow: 'Product catalog',
    label: 'Color',
    plural: 'Colors',
    description: 'Colors used for tags, equipment and packaging.',
    columns: [name('Red'), { ...code('#DC2626'), input: 'color' }, description('Ear tag colour')],
    filters: [],
  },
} satisfies Record<string, CatalogDefinition>;
