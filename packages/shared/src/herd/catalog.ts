/**
 * Herd catalogs: animals and the pens they live in. Built on the
 * catalog engine (see ../catalog) — one definition drives the API, the list,
 * the create/edit modal, the filters and CSV import/export.
 *
 * Only types are imported from ../catalog: its registry imports this file.
 */

import type { CatalogChoice, CatalogColumn, CatalogDefinition } from '../catalog/engine';

// ─── Choices ─────────────────────────────────────────────────────

export const ANIMAL_SEXES = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
] as const satisfies readonly CatalogChoice[];

export const ANIMAL_TYPES = [
  { value: 'cow', label: 'Cow' },
  { value: 'heifer', label: 'Heifer' },
  { value: 'calf', label: 'Calf' },
  { value: 'bull', label: 'Bull' },
  { value: 'steer', label: 'Steer' },
] as const satisfies readonly CatalogChoice[];

export const ANIMAL_ORIGINS = [
  { value: 'born', label: 'Born on farm' },
  { value: 'purchased', label: 'Purchased' },
] as const satisfies readonly CatalogChoice[];

/** Where the animal is now. Only `in_herd` animals count toward the plan's animal limit. */
export const HERD_STATUSES = [
  { value: 'in_herd', label: 'In herd' },
  { value: 'sold', label: 'Sold' },
  { value: 'dead', label: 'Dead' },
] as const satisfies readonly CatalogChoice[];

export const BATCH_PURPOSES = [
  { value: 'calves', label: 'Calves' },
  { value: 'heifers', label: 'Heifers' },
  { value: 'milking', label: 'Milking' },
  { value: 'dry', label: 'Dry cows' },
  { value: 'breeding', label: 'Breeding' },
  { value: 'fattening', label: 'Fattening' },
  { value: 'other', label: 'Other' },
] as const satisfies readonly CatalogChoice[];

export const BATCH_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const satisfies readonly CatalogChoice[];

export const TARGET_WEIGHT_UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
] as const satisfies readonly CatalogChoice[];

export const WEIGH_METHODS = [
  { value: 'digital_scale', label: 'Digital scale' },
  { value: 'tape_measure', label: 'Tape measure' },
  { value: 'visual_estimate', label: 'Visual estimate' },
] as const satisfies readonly CatalogChoice[];

/** Why the animal was weighed. */
export const WEIGH_TYPES = [
  { value: 'arrival', label: 'Arrival' },
  { value: 'routine', label: 'Routine' },
  { value: 'pre_sale', label: 'Pre-sale' },
  { value: 'post_treatment', label: 'Post-treatment' },
  { value: 'program_check', label: 'Program check' },
] as const satisfies readonly CatalogChoice[];

/** Yes / no choices (stored as true / false). */
export const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
] as const satisfies readonly CatalogChoice[];

/** How a dead animal's carcass was disposed of. */
export const DISPOSAL_METHODS = [
  { value: 'burial', label: 'Burial' },
  { value: 'rendering', label: 'Rendering' },
  { value: 'incineration', label: 'Incineration' },
  { value: 'other', label: 'Other' },
] as const satisfies readonly CatalogChoice[];

/** Worked out from the latest weights: achieved at 100 %, missed when the date passes first. */
export const WEIGHT_TARGET_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'achieved', label: 'Achieved' },
  { value: 'missed', label: 'Missed' },
] as const satisfies readonly CatalogChoice[];

/** Why an animal was moved to another pen. */
export const MOVEMENT_REASONS = [
  { value: 'routine', label: 'Routine' },
  { value: 'treatment', label: 'Treatment' },
  { value: 'sorting', label: 'Sorting' },
  { value: 'sale_prep', label: 'Sale prep' },
  { value: 'other', label: 'Other' },
] as const satisfies readonly CatalogChoice[];

export const BREED_TYPES = [
  { value: 'beef', label: 'Beef' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'dual_purpose', label: 'Dual-purpose' },
] as const satisfies readonly CatalogChoice[];

type Values<T extends readonly CatalogChoice[]> = T[number]['value'];
export type BreedType = Values<typeof BREED_TYPES>;
export type BatchPurpose = Values<typeof BATCH_PURPOSES>;
export type BatchStatus = Values<typeof BATCH_STATUSES>;
export type TargetWeightUnit = Values<typeof TARGET_WEIGHT_UNITS>;
export type WeighMethod = Values<typeof WEIGH_METHODS>;
export type WeighType = Values<typeof WEIGH_TYPES>;
export type WeightTargetStatus = Values<typeof WEIGHT_TARGET_STATUSES>;
export type MovementReason = Values<typeof MOVEMENT_REASONS>;
export type AnimalSex = Values<typeof ANIMAL_SEXES>;
export type AnimalType = Values<typeof ANIMAL_TYPES>;
export type AnimalOrigin = Values<typeof ANIMAL_ORIGINS>;
export type HerdStatus = Values<typeof HERD_STATUSES>;

/** Label of a select value, e.g. `choiceLabel(ANIMAL_SEXES, 'female')` → "Female". */
export const choiceLabel = (options: readonly CatalogChoice[], value: unknown) => options.find((o) => o.value === value)?.label ?? String(value ?? '');

// ─── Definitions ─────────────────────────────────────────────────

/** A reference to another herd catalog: `pen` → row `penName`, body `penKey`. */
const ref = (csv: string, label: string, resource: 'animals' | 'pens' | 'pen-types' | 'batches' | 'suppliers', example: string, extra: Partial<CatalogColumn> = {}): CatalogColumn => ({
  key: `${csv}Name`,
  field: `${csv}Key`,
  label,
  csv,
  ref: resource,
  example,
  ...extra,
});

const select = (key: string, csv: string, label: string, options: readonly CatalogChoice[], example: string, extra: Partial<CatalogColumn> = {}): CatalogColumn => ({
  key,
  label,
  csv,
  input: 'select',
  options,
  example,
  ...extra,
});

export const HERD_CATALOG = {
  animals: {
    module: 'herd',
    path: 'herd',
    eyebrow: 'Herd',
    titleKey: 'tag',
    label: 'Animal',
    plural: 'Animals',
    description: 'Every animal on the farm — identity, pen, parents and where it is now.',
    columns: [
      { key: 'tag', label: 'Ear tag', csv: 'tag', required: true, example: 'BD-1024' },
      { key: 'name', label: 'Name', csv: 'name', example: 'Bella' },
      select('sex', 'sex', 'Sex', ANIMAL_SEXES, 'Female', { required: true, defaultValue: 'female' }),
      select('type', 'type', 'Type', ANIMAL_TYPES, 'Cow'),
      { key: 'breed', label: 'Breed', csv: 'breed', example: 'Holstein Friesian' },
      ref('pen', 'Pen', 'pens', 'Barn A'),
      ref('batch', 'Batch', 'batches', 'CALF-25'),
      { key: 'birthDate', label: 'Birth date', csv: 'birth_date', input: 'date', example: '2022-03-14' },
      select('origin', 'origin', 'Origin', ANIMAL_ORIGINS, 'Born on farm', { required: true, defaultValue: 'born' }),
      { key: 'purchaseDate', label: 'Purchase date', csv: 'purchase_date', input: 'date', example: '' },
      ref('mother', 'Mother (dam)', 'animals', 'BD-0890', { refFilters: { sex: 'female' } }),
      ref('father', 'Father (sire)', 'animals', '', { refFilters: { sex: 'male' } }),
      { key: 'weight', label: 'Weight (kg)', csv: 'weight', input: 'number', example: '540' },
      select('herdStatus', 'herd_status', 'Herd status', HERD_STATUSES, 'In herd', { required: true, defaultValue: 'in_herd' }),
      { key: 'notes', label: 'Notes', csv: 'notes', input: 'textarea', example: 'Calm, good milker' },
    ],
    filters: ['sex', 'type', 'pen', 'batch', 'origin', 'herd_status', 'weight'],
    image: true,
  },
  pens: {
    module: 'herd',
    path: 'herd/pens',
    eyebrow: 'Herd',
    label: 'Pen',
    plural: 'Pens',
    description: 'Barns, stalls and paddocks where animals are kept.',
    columns: [
      { key: 'name', label: 'Name', csv: 'name', required: true, example: 'Barn A' },
      { key: 'code', label: 'Code', csv: 'code', example: 'BA' },
      // Row `typeName`, body `typeKey`; imports match the pen type by name.
      ref('type', 'Pen type', 'pen-types', 'Barn'),
      { key: 'capacity', label: 'Capacity (animals)', csv: 'capacity', input: 'number', example: '60' },
      { key: 'status', label: 'Status', csv: 'status', input: 'status', example: 'Active' },
      { key: 'description', label: 'Description', csv: 'description', input: 'textarea', example: 'Milking herd, east side' },
    ],
    filters: ['type', 'status', 'capacity'],
  },
  'pen-types': {
    module: 'herd',
    path: 'herd/pen-types',
    eyebrow: 'Herd',
    label: 'Pen type',
    plural: 'Pen types',
    description: 'Kinds of pens on the farm, e.g. Feedlot, Quarantine, Hospital, Sorting.',
    columns: [
      { key: 'name', label: 'Type name', csv: 'type_name', required: true, example: 'Feedlot' },
      { key: 'description', label: 'Description', csv: 'description', input: 'textarea', example: 'Finishing cattle on a ration' },
    ],
    filters: [],
  },
  batches: {
    module: 'herd',
    path: 'herd/batches',
    eyebrow: 'Herd',
    label: 'Batch',
    plural: 'Batches',
    titleKey: 'number',
    description: 'Groups of animals bought, raised and sold together — arrival to exit, with costs and revenue.',
    columns: [
      { key: 'number', label: 'Batch number', csv: 'batch_number', required: true, example: 'B-2025-01' },
      { key: 'name', label: 'Batch name', csv: 'batch_name', example: 'Spring feeders' },
      { key: 'arrivalDate', label: 'Arrival date', csv: 'arrival_date', input: 'date', required: true, defaultValue: 'today', example: '2025-01-15' },
      { key: 'expectedExitDate', label: 'Expected exit', csv: 'expected_exit_date', input: 'date', example: '2025-07-15' },
      { key: 'actualExitDate', label: 'Actual exit', csv: 'actual_exit_date', input: 'date', example: '', list: false },
      { key: 'supplierName', field: 'supplierKey', label: 'Supplier', csv: 'supplier', ref: 'suppliers', example: 'SUP-001' },
      // Counted from the batch's animals, never typed in.
      { key: 'totalAnimals', label: 'Animals', csv: 'total_animals', input: 'number', readOnly: true, example: '' },
      { key: 'activeAnimals', label: 'In herd', csv: 'active_animals', input: 'number', readOnly: true, example: '' },
      select('status', 'status', 'Status', BATCH_STATUSES, 'Active', { required: true, defaultValue: 'active' }),
      { key: 'targetWeight', label: 'Target exit weight', csv: 'target_weight', input: 'number', example: '450', list: false },
      select('targetWeightUnit', 'target_weight_unit', 'Weight unit', TARGET_WEIGHT_UNITS, 'kg', { defaultValue: 'kg', list: false }),
      { key: 'totalPurchaseCost', label: 'Total purchase cost', csv: 'total_purchase_cost', input: 'number', example: '250000', list: false },
      { key: 'totalSaleRevenue', label: 'Total sale revenue', csv: 'total_sale_revenue', input: 'number', example: '0', list: false },
      select('purpose', 'purpose', 'Purpose', BATCH_PURPOSES, 'Fattening', { list: false }),
      ref('pen', 'Pen', 'pens', 'Barn A', { list: false }),
      { key: 'notes', label: 'Notes', csv: 'notes', input: 'textarea', example: 'Bought at the Hat market', list: false },
    ],
    filters: ['status', 'supplier', 'arrival_date', 'purpose', 'pen'],
  },
  weights: {
    module: 'herd',
    path: 'herd/weights',
    eyebrow: 'Herd',
    titleKey: 'animalName',
    label: 'Weight record',
    plural: 'Weight records',
    description: 'Weighings of each animal. Gain, days since the last weighing and ADG are worked out; the latest weighing becomes the animal’s current weight.',
    columns: [
      ref('animal', 'Animal', 'animals', 'BD-1024', { required: true }),
      { key: 'weighDate', label: 'Weigh date', csv: 'weigh_date', input: 'date', required: true, defaultValue: 'today', example: '2025-06-01' },
      { key: 'weight', label: 'Weight', csv: 'weight', input: 'number', required: true, example: '312.5' },
      select('weightUnit', 'weight_unit', 'Unit', TARGET_WEIGHT_UNITS, 'kg', { defaultValue: 'kg' }),
      // Worked out from the animal's previous weighing, never typed in.
      { key: 'previousWeight', label: 'Previous weight', csv: 'previous_weight', input: 'number', readOnly: true, example: '', list: false },
      { key: 'weightGain', label: 'Gain', csv: 'weight_gain', input: 'number', readOnly: true, example: '' },
      { key: 'daysSinceLast', label: 'Days since last', csv: 'days_since_last', input: 'number', readOnly: true, example: '' },
      { key: 'adg', label: 'ADG', csv: 'adg', input: 'number', readOnly: true, example: '' },
      select('weighType', 'weigh_type', 'Weigh type', WEIGH_TYPES, 'Routine', { required: true, defaultValue: 'routine' }),
      { key: 'bodyConditionScore', label: 'Body condition score', csv: 'body_condition_score', input: 'number', example: '3.5', list: false },
      { key: 'hipHeight', label: 'Hip height', csv: 'hip_height', input: 'number', example: '128', list: false },
      select('weighMethod', 'weigh_method', 'Weigh method', WEIGH_METHODS, 'Digital scale', { defaultValue: 'digital_scale' }),
      { key: 'scaleId', label: 'Scale ID', csv: 'scale_id', example: 'SC-01', list: false },
      ref('batch', 'Batch', 'batches', 'B-2025-01', { list: false, hint: 'Leave empty to use the animal’s batch.' }),
      // Who recorded it (the created_by audit column).
      { key: 'recordedByName', label: 'Recorded by', csv: 'recorded_by', readOnly: true, example: '', list: false },
      { key: 'notes', label: 'Notes', csv: 'notes', input: 'textarea', example: 'Before weaning', list: false },
    ],
    filters: ['animal', 'weigh_date', 'weight', 'weigh_type', 'weigh_method', 'batch'],
  },
  'weight-targets': {
    module: 'herd',
    path: 'herd/weight-targets',
    eyebrow: 'Herd',
    titleKey: 'targetDate',
    label: 'Weight target',
    plural: 'Weight targets',
    description: 'Target weights for an animal or a whole batch. Progress and status update from the latest weighings.',
    columns: [
      ref('animal', 'Animal', 'animals', 'BD-1024', { hint: 'Choose an animal or a batch.' }),
      ref('batch', 'Batch', 'batches', 'B-2025-01'),
      { key: 'targetWeight', label: 'Target weight', csv: 'target_weight', input: 'number', required: true, example: '450' },
      { key: 'targetDate', label: 'Target date', csv: 'target_date', input: 'date', required: true, example: '2025-09-01' },
      { key: 'targetAdg', label: 'Target ADG', csv: 'target_adg', input: 'number', example: '1.2' },
      // Worked out from the latest weights (a batch: the average of its animals in the herd).
      { key: 'currentProgress', label: 'Progress (%)', csv: 'current_progress', input: 'number', readOnly: true, example: '' },
      select('status', 'status', 'Status', WEIGHT_TARGET_STATUSES, 'Active', { readOnly: true }),
    ],
    filters: ['animal', 'batch', 'target_date', 'status'],
  },
  movements: {
    module: 'herd',
    path: 'herd/movements',
    eyebrow: 'Herd',
    titleKey: 'animalName',
    label: 'Movement',
    plural: 'Movements',
    description: 'Animals moved between pens. The latest movement sets the animal’s current pen.',
    columns: [
      ref('animal', 'Animal', 'animals', 'BD-1024', { required: true }),
      { key: 'movementDate', label: 'Date', csv: 'movement_date', input: 'date', required: true, defaultValue: 'today', example: '2025-06-01' },
      { key: 'fromPenName', field: 'fromPenKey', label: 'From pen', csv: 'from_pen', ref: 'pens', example: 'Barn A', hint: 'Leave empty to use the animal’s current pen.' },
      { key: 'toPenName', field: 'toPenKey', label: 'To pen', csv: 'to_pen', ref: 'pens', required: true, example: 'Barn B' },
      select('reason', 'reason', 'Reason', MOVEMENT_REASONS, 'Routine'),
      // Who recorded it (the created_by audit column), never typed in.
      { key: 'movedByName', label: 'Moved by', csv: 'moved_by', readOnly: true, example: '' },
      { key: 'notes', label: 'Notes', csv: 'notes', input: 'textarea', example: 'Moved for hoof treatment', list: false },
    ],
    filters: ['animal', 'movement_date', 'from_pen', 'to_pen', 'reason'],
  },
  'status-history': {
    module: 'herd',
    path: 'herd/status-history',
    eyebrow: 'Herd',
    titleKey: 'animalName',
    label: 'Status change',
    plural: 'Status history',
    description: 'Changes of an animal’s herd status (in herd, sold, dead). The latest one sets the animal’s current status.',
    columns: [
      ref('animal', 'Animal', 'animals', 'BD-1024', { required: true }),
      { key: 'changeDate', label: 'Date', csv: 'change_date', input: 'date', required: true, defaultValue: 'today', example: '2025-06-01' },
      select('previousStatus', 'previous_status', 'Previous status', HERD_STATUSES, 'In herd', { hint: 'Leave empty to use the animal’s current status.' }),
      select('newStatus', 'new_status', 'New status', HERD_STATUSES, 'Sold', { required: true }),
      { key: 'reason', label: 'Reason', csv: 'reason', input: 'textarea', example: 'Sold at the Hat market' },
      // Who recorded it (the created_by audit column), never typed in.
      { key: 'changedByName', label: 'Changed by', csv: 'changed_by', readOnly: true, example: '' },
    ],
    filters: ['animal', 'change_date', 'previous_status', 'new_status'],
  },
  mortality: {
    module: 'herd',
    path: 'herd/mortality',
    eyebrow: 'Herd',
    titleKey: 'animalName',
    label: 'Mortality record',
    plural: 'Mortality',
    description: 'Deaths in the herd — cause, autopsy, financial loss and disposal. Saving a record marks the animal as dead.',
    // A photo or scan of the record (e.g. the autopsy report).
    image: true,
    columns: [
      // Only animals still in the herd can be chosen.
      ref('animal', 'Animal', 'animals', 'BD-1024', { required: true, refFilters: { herd_status: 'in_herd' } }),
      { key: 'deathDate', label: 'Death date', csv: 'death_date', input: 'date', required: true, defaultValue: 'today', example: '2025-06-01' },
      ref('batch', 'Batch', 'batches', 'B-2025-01', { hint: 'Leave empty to use the animal’s batch.' }),
      { key: 'causeOfDeath', label: 'Cause of death', csv: 'cause_of_death', example: 'Bloat' },
      { key: 'description', label: 'Description', csv: 'description', input: 'textarea', list: false, example: 'Found dead in the pen in the morning' },
      select('autopsyPerformed', 'autopsy_performed', 'Autopsy performed', YES_NO, 'No', { defaultValue: 'no', list: false }),
      { key: 'autopsyFindings', label: 'Autopsy findings', csv: 'autopsy_findings', input: 'textarea', list: false, example: 'Rumen full of gas' },
      { key: 'bookValue', label: 'Book value', csv: 'book_value', input: 'number', hint: 'Estimated value of the animal at death.', example: '65000' },
      select('insuranceClaim', 'insurance_claim', 'Insurance claim', YES_NO, 'No', { defaultValue: 'no' }),
      { key: 'insuranceAmount', label: 'Insurance amount', csv: 'insurance_amount', input: 'number', example: '50000' },
      select('disposalMethod', 'disposal_method', 'Disposal method', DISPOSAL_METHODS, 'Burial'),
      { key: 'disposalDate', label: 'Disposal date', csv: 'disposal_date', input: 'date', list: false, example: '2025-06-02' },
      { key: 'disposalCost', label: 'Disposal cost', csv: 'disposal_cost', input: 'number', list: false, example: '1500' },
      { key: 'veterinarian', label: 'Veterinarian', csv: 'veterinarian', list: false, example: 'Dr. Karim' },
      // Who reported it (the created_by audit column), never typed in.
      { key: 'reportedByName', label: 'Reported by', csv: 'reported_by', readOnly: true, example: '' },
      { key: 'notes', label: 'Notes', csv: 'notes', input: 'textarea', list: false, example: '' },
    ],
    filters: ['animal', 'death_date', 'batch', 'disposal_method'],
  },
  breeds: {
    module: 'herd',
    path: 'herd/breeds',
    eyebrow: 'Herd',
    label: 'Breed',
    plural: 'Breeds',
    description: 'Cattle breeds. Built-in breeds are shared by every farm and read-only; add your own as needed.',
    columns: [
      { key: 'name', label: 'Breed name', csv: 'breed_name', required: true, example: 'Holstein Friesian' },
      { key: 'code', label: 'Breed code', csv: 'breed_code', example: 'HF' },
      select('type', 'breed_type', 'Breed type', BREED_TYPES, 'Dairy'),
      { key: 'originCountry', label: 'Origin country', csv: 'origin_country', example: 'Netherlands' },
      { key: 'avgMatureWeight', label: 'Avg. mature weight (kg)', csv: 'avg_mature_weight', input: 'number', example: '680' },
      { key: 'description', label: 'Description', csv: 'description', input: 'textarea', example: 'High-yielding black-and-white dairy breed' },
    ],
    filters: ['breed_type', 'avg_mature_weight'],
  },
  'color-markings': {
    module: 'herd',
    path: 'herd/color-markings',
    eyebrow: 'Herd',
    label: 'Color marking',
    plural: 'Color markings',
    description: 'Coat colors and markings used to describe animals, e.g. Black & white, Red, Brindle.',
    columns: [
      { key: 'name', label: 'Color name', csv: 'color_name', required: true, example: 'Black & white' },
      { key: 'description', label: 'Description', csv: 'description', input: 'textarea', example: 'Patched coat, typical of Holsteins' },
    ],
    filters: [],
  },
  warehouses: {
    module: 'herd',
    path: 'herd/warehouses',
    eyebrow: 'Herd',
    label: 'Warehouse',
    plural: 'Warehouses',
    description: 'Stores and warehouses of the farm, e.g. Feed store, Medicine store, Equipment shed.',
    columns: [
      { key: 'name', label: 'Name', csv: 'name', required: true, example: 'Feed store' },
      { key: 'description', label: 'Description', csv: 'description', input: 'textarea', example: 'Concentrates and silage, north yard' },
    ],
    filters: [],
  },
} satisfies Record<'animals' | 'pens' | 'pen-types' | 'batches' | 'weights' | 'weight-targets' | 'movements' | 'status-history' | 'mortality' | 'breeds' | 'color-markings' | 'warehouses', CatalogDefinition>;
