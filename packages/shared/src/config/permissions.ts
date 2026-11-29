/**
 * Farm permissions — the one place to add, rename or remove a permission.
 *
 * Every module lists its permissions as `key: label`. The full key a role
 * holds is `<module>.<key>`, e.g. `products.category_create`.
 *
 * Keys are written `<operation>_<action>` (category_create, unit_list,
 * purchase_confirm…). An operation only gets the actions listed here: leave
 * `unit_delete` out and units simply can't be deleted by anyone but the owner.
 *
 * `operations` names each operation for the permission screen: keys are
 * grouped under the operation whose prefix they start with. Modules without
 * operations yet keep short keys (e.g. `members.invite`) shown as one group.
 *
 * Adding a module: add it here, then (if the plan or a farm switch can turn it
 * off) to MODULE_CAPABILITIES / TOGGLEABLE_MODULES in farms/access.ts.
 */

import type { CatalogResource } from '../catalog/registry';

export interface PermissionModuleConfig {
  label: string;
  /** Operation prefix → its name, e.g. `category: 'Category'`. */
  operations?: Record<string, string>;
  /** Permission key (without the module) → its label. */
  permissions: Record<string, string>;
}

/** The usual actions of a catalog operation: list, create, edit, delete, import and export. */
const catalogActions = <P extends string>(prefix: P, label: string) =>
  ({
    [`${prefix}_list`]: `${label} List`,
    [`${prefix}_create`]: `${label} Create`,
    [`${prefix}_edit`]: `${label} Edit`,
    [`${prefix}_delete`]: `${label} Delete`,
    [`${prefix}_import`]: `${label} Import`,
    [`${prefix}_export`]: `${label} Export`,
  }) as Record<`${P}_${'list' | 'create' | 'edit' | 'delete' | 'import' | 'export'}`, string>;

const CRUD = { view: 'View', create: 'Create', update: 'Edit', delete: 'Delete' } as const;

export const PERMISSION_CONFIG = {
  farm: { label: 'Farm settings', permissions: { update: 'Edit', delete: 'Delete' } },
  members: { label: 'Team', permissions: { view: 'View', invite: 'Invite', update: 'Edit', remove: 'Remove' } },
  roles: { label: 'Roles & permissions', permissions: { view: 'View', manage: 'Manage' } },
  billing: { label: 'Plan & billing', permissions: { view: 'View', manage: 'Manage' } },
  activity: { label: 'Activity log', permissions: { view: 'View' } },

  herd: {
    label: 'Herd',
    operations: { animal: 'Animal', pen: 'Pen', pen_type: 'Pen type', batch: 'Batch', weight: 'Weight', weight_target: 'Weight target', movement: 'Movement', status_change: 'Status change', mortality: 'Mortality', breed: 'Breed', color_marking: 'Color marking', warehouse: 'Warehouse' },
    permissions: {
      ...catalogActions('animal', 'Animal'),
      ...catalogActions('pen', 'Pen'),
      ...catalogActions('pen_type', 'Pen Type'),
      ...catalogActions('batch', 'Batch'),
      ...catalogActions('weight', 'Weight'),
      ...catalogActions('weight_target', 'Weight Target'),
      ...catalogActions('movement', 'Movement'),
      ...catalogActions('status_change', 'Status Change'),
      ...catalogActions('mortality', 'Mortality'),
      ...catalogActions('breed', 'Breed'),
      ...catalogActions('color_marking', 'Color Marking'),
      ...catalogActions('warehouse', 'Warehouse'),
    },
  },

  // Operation modules not built yet: they get operation keys when their screens are added.
  milk: { label: 'Milk', permissions: CRUD },
  health: { label: 'Health', permissions: CRUD },
  breeding: { label: 'Breeding', permissions: CRUD },
  feed: {
    label: 'Feed',
    operations: { finish_receive: 'Finish receive' },
    permissions: {
      finish_receive_list: 'Finish Receive List',
      finish_receive_create: 'Finish Receive Create',
      finish_receive_edit: 'Finish Receive Edit',
      finish_receive_delete: 'Finish Receive Delete',
      finish_receive_process: 'Finish Receive Process',
      finish_receive_reset: 'Finish Receive Reset',
      finish_receive_export: 'Finish Receive Export',
    },
  },

  products: {
    label: 'Products',
    operations: {
      product: 'Product',
      product_size: 'Product size',
      category: 'Category',
      brand: 'Brand',
      unit: 'Unit',
      size: 'Size',
      color: 'Color',
    },
    permissions: {
      ...catalogActions('product', 'Product'),
      ...catalogActions('product_size', 'Product Size'),
      ...catalogActions('category', 'Category'),
      ...catalogActions('brand', 'Brand'),
      ...catalogActions('unit', 'Unit'),
      ...catalogActions('size', 'Size'),
      ...catalogActions('color', 'Color'),
    },
  },

  distribution: {
    label: 'Distribution',
    operations: { supplier: 'Supplier', supplier_type: 'Supplier type', customer: 'Customer', customer_type: 'Customer type' },
    permissions: {
      ...catalogActions('supplier', 'Supplier'),
      ...catalogActions('supplier_type', 'Supplier Type'),
      ...catalogActions('customer', 'Customer'),
      ...catalogActions('customer_type', 'Customer Type'),
    },
  },

  purchase: {
    label: 'Purchase',
    operations: { purchase: 'Purchase' },
    permissions: {
      purchase_list: 'Purchase List',
      purchase_create: 'Purchase Create',
      purchase_edit: 'Purchase Edit',
      purchase_delete: 'Purchase Delete',
      purchase_export: 'Purchase Export',
    },
  },

  hr: {
    label: 'HR',
    operations: { designation: 'Designation', employee: 'Employee' },
    permissions: {
      ...catalogActions('designation', 'Designation'),
      ...catalogActions('employee', 'Employee'),
    },
  },

  finance: { label: 'Finance', permissions: { ...CRUD, export: 'Export' } },
  reports: { label: 'Reports', permissions: { view: 'View', export: 'Export' } },

  // Example for a future module — an operation with its own actions:
  // purchase: {
  //   label: 'Purchase',
  //   operations: { purchase: 'Purchase' },
  //   permissions: {
  //     purchase_list: 'Purchase List', purchase_create: 'Purchase Create', purchase_edit: 'Purchase Edit',
  //     purchase_delete: 'Purchase Delete', purchase_confirm: 'Purchase Confirm', purchase_reset: 'Purchase Reset',
  //     purchase_items: 'Purchase Items', purchase_invoice: 'Purchase Invoice',
  //   },
  // },
} as const satisfies Record<string, PermissionModuleConfig>;

/**
 * Screens outside the catalog engine that pick from a catalog: these keys may
 * also load its select choices (a purchase's supplier, broker and batch; the
 * purchase lists' filters).
 */
export const CATALOG_OPTION_READERS: Partial<Record<CatalogResource, readonly string[]>> = {
  suppliers: ['purchase.purchase_list', 'purchase.purchase_create', 'purchase.purchase_edit'],
  batches: ['purchase.purchase_list', 'purchase.purchase_create', 'purchase.purchase_edit'],
  animals: ['purchase.purchase_list'],
  warehouses: ['feed.finish_receive_create', 'feed.finish_receive_edit'],
  employees: ['feed.finish_receive_create', 'feed.finish_receive_edit'],
  'product-sizes': ['feed.finish_receive_create', 'feed.finish_receive_edit'],
  categories: ['feed.finish_receive_create', 'feed.finish_receive_edit'],
};

/** The catalog screens and the `<module>.<operation>` prefix of their permission keys. */
export const CATALOG_OPERATIONS: Record<CatalogResource, string> = {
  products: 'products.product',
  'product-sizes': 'products.product_size',
  categories: 'products.category',
  brands: 'products.brand',
  units: 'products.unit',
  sizes: 'products.size',
  colors: 'products.color',
  animals: 'herd.animal',
  pens: 'herd.pen',
  'pen-types': 'herd.pen_type',
  batches: 'herd.batch',
  weights: 'herd.weight',
  'weight-targets': 'herd.weight_target',
  movements: 'herd.movement',
  'status-history': 'herd.status_change',
  mortality: 'herd.mortality',
  breeds: 'herd.breed',
  'color-markings': 'herd.color_marking',
  warehouses: 'herd.warehouse',
  suppliers: 'distribution.supplier',
  'supplier-types': 'distribution.supplier_type',
  customers: 'distribution.customer',
  'customer-types': 'distribution.customer_type',
  designations: 'hr.designation',
  employees: 'hr.employee',
};
