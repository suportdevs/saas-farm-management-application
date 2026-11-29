import { sql } from 'drizzle-orm';
import { boolean, date, index, integer, numeric, pgTable, text, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { audit, base } from '../../catalog/models/columns';
import { animalStatusHistory } from './animal-status-history.model';
import { animals } from './animal.model';
import { batches } from './batch.model';

// NOTE: keep imports in model files relative — drizzle-kit loads them directly.

const money = (name: string) => numeric(name, { precision: 10, scale: 2, mode: 'number' });

/**
 * A death in the herd. Saving it adds a "dead" status change for the animal
 * (linked in `status_change_id`), which sets the animal's herd status.
 * Who reported it is `created_by` (audit column). One record per animal.
 */
export const mortalityRecords = pgTable(
  'mortality_records',
  {
    ...base(),
    animalId: integer('animal_id')
      .notNull()
      .references(() => animals.id),
    /** Empty = the animal's batch when the record was saved. */
    batchId: integer('batch_id').references(() => batches.id),
    deathDate: date('death_date', { mode: 'string' }).notNull(),
    causeOfDeath: varchar('cause_of_death', { length: 255 }),
    description: text('description'),
    autopsyPerformed: boolean('autopsy_performed').notNull().default(false),
    autopsyFindings: text('autopsy_findings'),
    /** Estimated value of the animal at death. */
    bookValue: money('book_value'),
    insuranceClaim: boolean('insurance_claim').notNull().default(false),
    insuranceAmount: money('insurance_amount'),
    /** burial · rendering · incineration · other (DISPOSAL_METHODS). */
    disposalMethod: varchar('disposal_method', { length: 50 }),
    disposalDate: date('disposal_date', { mode: 'string' }),
    disposalCost: money('disposal_cost'),
    /** Name of the vet who certified the death (there is no vet register yet). */
    veterinarian: varchar('veterinarian', { length: 150 }),
    /** A photo or scan of the record, stored under UPLOAD_DIR. */
    image: varchar('image', { length: 100 }),
    /** The "dead" status change this record added. */
    statusChangeId: integer('status_change_id').references(() => animalStatusHistory.id),
    notes: text('notes'),
    ...audit(),
  },
  (t) => [
    // One record per animal (deleted records don't count).
    uniqueIndex('mortality_records_animal_uq').on(t.tenantId, t.animalId).where(sql`deleted_at is null`),
    index('mortality_records_tenant_date_idx').on(t.tenantId, t.deathDate),
  ],
);
