import { z } from 'zod';
import { decimal, optional, optionalRef, ref, required, status } from '../catalog/fields';

const name = required('Name', 100);
const description = optional(500);
const code = optional(30);

// ─── Create / update bodies (the modal form) ─────────────────────

export const unitSchema = z.object({ name, shortName: required('Short name', 20), description });
export const sizeSchema = z.object({
  name,
  shortName: optional(20),
  weight: decimal(1_000_000, 'Weight'),
  description,
});
export const colorSchema = z.object({ name, code, description });
export const brandSchema = z.object({ name, code, description });
export const categorySchema = z.object({ name, code, description });
export const productSchema = z.object({
  name: required('Name', 150),
  code: required('Code', 50),
  categoryKey: ref('Choose a category'),
  brandKey: optionalRef,
  unitKey: ref('Choose a unit'),
  status,
  description,
});
export const productSizeSchema = z.object({
  /** Only narrows the product select in the form; not stored. */
  categoryKey: optionalRef,
  productKey: ref('Choose a product'),
  sizeKey: optionalRef,
  unitKey: optionalRef,
  name: required('Name', 150),
  code: optional(50),
  status,
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;
export type ProductSizeData = z.output<typeof productSizeSchema>;
